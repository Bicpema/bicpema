import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/oscilloscope/";

/**
 * キャンバスの描画内容を取得する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @returns {Promise<string>} data URL
 */
function readCanvas(page) {
  return page
    .locator(CANVAS)
    .evaluate((element) =>
      /** @type {HTMLCanvasElement} */ (element).toDataURL()
    );
}

/**
 * マイク入力を連続する正弦波に差し替えてページを開き、読み込みの完了を待つ。
 * 実機のマイクや無音区間のある音に依存せず、毎フレーム波形が変化するようにする。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function openPageWithTone(page) {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const destination = context.createMediaStreamDestination();
      oscillator.connect(destination);
      oscillator.start();
      await context.resume();
      // 切断を再現できるように、取得したトラックを保持する
      const tracks = Reflect.get(window, "micTracks") ?? [];
      tracks.push(...destination.stream.getAudioTracks());
      Reflect.set(window, "micTracks", tracks);
      return destination.stream;
    };
  });
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
}

/**
 * 開始ボタンをクリックし、マイク取得の失敗がコンソールに出力されるまで待つ。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function clickStartAndWaitForFailure(page) {
  const logged = page.waitForEvent(
    "console",
    (message) => message.type() === "error"
  );
  await page.locator("#startButton").click();
  await logged;
}

test("マイクの取得に失敗した場合は、開始ボタンで再試行できる", async ({
  page
}) => {
  // 許可を拒否された状態を再現し、マイクの取得を試みた回数を記録する
  let requestCount = 0;
  await page.exposeFunction("countMicRequest", () => {
    requestCount += 1;
  });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      await Reflect.get(window, "countMicRequest")();
      throw new DOMException("Permission denied", "NotAllowedError");
    };
  });
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();

  await clickStartAndWaitForFailure(page);
  expect(requestCount).toBe(1);

  await clickStartAndWaitForFailure(page);
  expect(requestCount).toBe(2);
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await openPageWithTone(page);
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("音の入力開始で波形が動き、一時停止で止まり、再開で動き出す", async ({
  page
}) => {
  await openPageWithTone(page);
  const initial = await readCanvas(page);

  await page.locator("#startButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await page.locator("#stopButton").click();
  await page.waitForTimeout(200);
  const stopped = await readCanvas(page);
  await page.waitForTimeout(500);
  expect(await readCanvas(page)).toBe(stopped);

  await page.locator("#restartButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(stopped);
});

test("設定パネルで表示モードを切り替えると描画が変わる", async ({ page }) => {
  await openPageWithTone(page);
  const initial = await readCanvas(page);
  await page.locator("#startButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);
  await page.locator("#stopButton").click();
  await page.waitForTimeout(200);
  const waveform = await readCanvas(page);

  const modal = page.locator("#simulationSettingModal");
  await expect(modal).toBeHidden();
  await page.locator(".js-settings-modal-open").click();
  await expect(modal).toBeVisible();

  await page.locator("#modeSelect").selectOption("spectrum");
  await expect.poll(() => readCanvas(page)).not.toBe(waveform);

  await modal.locator(".js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

test("スペクトル表示のまま再開すると描画が更新される", async ({ page }) => {
  await openPageWithTone(page);
  await page.locator(".js-settings-modal-open").click();
  await page.locator("#modeSelect").selectOption("spectrum");
  await page.locator("#simulationSettingModal .js-modal-close").first().click();
  const initial = await readCanvas(page);
  await page.locator("#startButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);
  await page.locator("#stopButton").click();
  await page.waitForTimeout(200);
  const stopped = await readCanvas(page);

  await page.locator("#restartButton").click();

  await expect.poll(() => readCanvas(page)).not.toBe(stopped);
});

test("無音の入力でも例外を出さない", async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      await context.resume();
      return context.createMediaStreamDestination().stream;
    };
  });
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();

  await page.locator("#startButton").click();
  await page.waitForTimeout(500);

  expect(errors).toEqual([]);
});

test("マイクが切断された場合は、開始ボタンで再取得できる", async ({ page }) => {
  await openPageWithTone(page);
  const initial = await readCanvas(page);
  await page.locator("#startButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  // 一時停止中に切断されても、再取得後は波形が動くことを確認する
  await page.locator("#stopButton").click();
  // デバイスが失われた場合と同じく、トラックにendedを通知する
  await page.evaluate(() =>
    Reflect.get(window, "micTracks")[0].dispatchEvent(new Event("ended"))
  );
  // 切断の案内だけが表示され、描画が止まる
  await expect.poll(() => readCanvas(page)).not.toBe(initial);
  await page.waitForTimeout(200);
  const disconnected = await readCanvas(page);
  await page.waitForTimeout(500);
  expect(await readCanvas(page)).toBe(disconnected);

  await page.locator("#startButton").click();

  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "micTracks").length))
    .toBe(2);
  await expect.poll(() => readCanvas(page)).not.toBe(disconnected);
  const resumed = await readCanvas(page);
  await expect.poll(() => readCanvas(page)).not.toBe(resumed);
});
