import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  closeSimulation,
  expectModalToggles,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

/** 取得したマイクの音声トラック @type {EventTarget[]} */
let tracks;
/** マイクを取得する関数 @type {import("vitest").Mock<() => Promise<any>>} */
let getUserMedia;

/** 呼び出すたびに違う値を返す解析ノード */
function createAnalyser() {
  let count = 0;
  const fill = (/** @type {Float32Array | Uint8Array} */ values) => {
    count++;
    values.fill(count % 2);
  };
  return { getFloatTimeDomainData: fill, getByteFrequencyData: fill };
}

/** 音声の入力元と解析ノードを作るだけのAudioContext（newで呼ばれる） */
function MockAudioContext() {
  return {
    resume: vi.fn(async () => undefined),
    createAnalyser,
    createMediaStreamSource: (/** @type {any} */ mediaStream) => ({
      mediaStream,
      connect: vi.fn(),
      disconnect: vi.fn()
    })
  };
}

beforeEach(async () => {
  tracks = [];
  getUserMedia = vi.fn(async () => {
    const track = new EventTarget();
    tracks.push(track);
    return { getAudioTracks: () => [track], getTracks: () => [track] };
  });
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  vi.stubGlobal("AudioContext", MockAudioContext);
  page = await openSimulation("oscilloscope");
  page.settle();
});

afterEach(closeSimulation);

it("読み込みが終わると、読み込み表示を消して描画する", () => {
  expect(page.isVisible("#loadingSpinner")).toBe(false);
  expect(page.calls.length).toBeGreaterThan(0);
});

it("画面サイズを変えても描画できる", () => {
  expectResizable(page);
});

it("設定パネルを開閉できる", () => {
  expectModalToggles(page, {
    open: ".js-settings-modal-open",
    modal: "#simulationSettingModal"
  });
});

/** 画面に表示しているメッセージ */
const message = () => page.texts().join("\n");

/** 音の入力を開始し、波形が表示されるまで待つ。 */
async function startInput() {
  page.click("#startButton");
  await vi.waitFor(() => {
    page.settle();
    expect(message()).toBe("マイク入力を可視化しています");
  });
}

it.each(["waveform", "spectrum"])(
  "%sの表示で、入力開始で動き、一時停止で止まり、再開で動き出す",
  async (mode) => {
    page.fill("#modeSelect", mode);
    expect(message()).toContain("「音の入力開始」をクリックしてください");
    expect(page.argsOf("vertex")).toHaveLength(0);

    await startInput();
    const running = page.settle();
    expect(page.argsOf("vertex").length).toBeGreaterThan(0);
    expect(page.settle() === running).toBe(false);

    page.click("#stopButton");
    const stopped = page.settle();
    expect(page.run(3) === stopped).toBe(true);

    page.click("#restartButton");
    expect(page.settle() === stopped).toBe(false);
  }
);

it("開始ボタンを続けて押しても、マイクは1回だけ取得する", async () => {
  page.click("#startButton");
  await startInput();
  page.click("#startButton");
  expect(getUserMedia).toHaveBeenCalledOnce();
});

it("マイクの取得に失敗した場合は理由を表示し、開始ボタンで再試行できる", async () => {
  const logged = vi.spyOn(console, "error").mockReturnValue(undefined);
  getUserMedia.mockRejectedValueOnce(new Error("Permission denied"));
  page.click("#startButton");
  await vi.waitFor(() => {
    page.settle();
    expect(message()).toContain("マイクを使用できません");
  });
  expect(logged).toHaveBeenCalledOnce();
  logged.mockRestore();

  await startInput();
  expect(getUserMedia).toHaveBeenCalledTimes(2);
});

it("マイクが切断された場合は波形を消し、開始ボタンで再取得できる", async () => {
  await startInput();
  // Eventはシミュレーションのモックに置き換えているため、Node.jsの実体を使う
  tracks[0].dispatchEvent(new CustomEvent("ended"));
  page.settle();
  expect(message()).toContain("マイクが切断されました");
  expect(page.argsOf("vertex")).toHaveLength(0);

  await startInput();
  expect(tracks).toHaveLength(2);
});
