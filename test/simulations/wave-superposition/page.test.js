import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectModalToggles,
  expectPlayback,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

/** 1フレームの時間 (s)。フレーム数を減らすため、1フレームで進められる上限にする */
const FRAME_TIME = 0.05;

/**
 * 画素の違いをフレームの比較に含める画像のモックを作る。
 * @param {number} width - 幅
 * @param {number} height - 高さ
 */
const createImage = (width, height) => {
  const pixels = new Uint8ClampedArray(width * height * 4);
  return {
    width,
    height,
    pixels,
    loadPixels: () => undefined,
    updatePixels: () => undefined,
    toJSON: () =>
      pixels.reduce((sum, value) => (sum * 31 + value) % 1_000_000_007, 7)
  };
};

beforeEach(async () => {
  page = await openSimulation("wave-superposition", {
    p5: { createImage, deltaTime: FRAME_TIME * 1000 }
  });
  page.settle();
});

afterEach(closeSimulation);

/** 再生して、指定した時間だけ進めてから一時停止する。 */
const playFor = (/** @type {number} */ seconds) => {
  page.click("#playPauseButton");
  page.run(Math.round(seconds / FRAME_TIME));
  page.click("#playPauseButton");
};

/** 観測点の変位の表示 */
const values = () =>
  ["#wave1Value", "#wave2Value", "#sumValue"].map((id) =>
    Number(page.text(id))
  );

/** 仮想座標を押して、観測点を移す。水面の中央は (300, 281.25) */
const moveObserver = (/** @type {number} */ x, /** @type {number} */ y) =>
  page.drag([x - 5, y], [x, y]);

it("読み込みが終わると、読み込み表示を消して波源と観測点を描く", () => {
  expect(page.isVisible("#loadingSpinner")).toBe(false);
  expect(page.texts()).toEqual(
    expect.arrayContaining(["波源1", "波源2", "観測点"])
  );
  expect(values()).toEqual([0, 0, 0]);
});

it("画面サイズを変えても描画できる", () => {
  expectResizable(page);
});

it("設定パネルを開閉できる", () => {
  expectModalToggles(page, { open: "#toggleModal", modal: "#settingsModal" });
});

it("開始、一時停止、リセットができる", () => {
  expectPlayback(page, { labels: ["開始", "一時停止", "再開", "開始"] });
});

it("合成波の変位は、波1と波2の変位の和になる", () => {
  playFor(9.3);
  const [wave1, wave2, sum] = values();
  expect(wave1).not.toBe(0);
  expect(wave2).not.toBe(0);
  expect(sum).toBeCloseTo(wave1 + wave2);
});

it("観測点を、強め合う点と弱め合う点に動かせる", () => {
  playFor(9.3);
  moveObserver(300, 150);
  expect(page.text("#pathDifferenceValue")).toBe("0.00");
  const [wave1, wave2, strong] = values();
  expect(wave1).toBe(wave2);
  expect(strong).toBeCloseTo(wave1 * 2);

  // 波源からの距離は12 cmと8 cmで、差は半波長
  moveObserver(320, 281.25);
  expect(page.text("#pathDifferenceValue")).toBe("0.50");
  expect(values()[2]).toBeCloseTo(0);
});

it("観測点は水面の外に出ない", () => {
  page.drag([300, 200], [2000, 3000]);
  expect(page.argsOf("circle")).toContainEqual([
    expect.closeTo(580),
    expect.closeTo(542.5),
    expect.any(Number)
  ]);
});

it("グラフの上を押しても、観測点は動かない", () => {
  const before = page.drawing();
  page.drag([800, 300], [300, 300]);
  expect(page.drawing()).toBe(before);
});

it("表示する波を切り替えると、選んだ波の波源だけを描く", () => {
  playFor(5);
  expectDrawingToChange(page, () => page.get("#viewWave1").click());
  expect(page.texts()).toContain("波源1");
  expect(page.texts()).not.toContain("波源2");
  expectDrawingToChange(page, () => page.get("#viewWave2").click());
  expect(page.texts()).not.toContain("波源1");
  expect(page.texts()).toContain("波源2");
});

it.each([
  ["amplitude1", "0.5", "0.5 cm"],
  ["amplitude2", "0", "0.0 cm"],
  ["wavelength", "5", "5 cm"],
  ["frequency", "0.9", "0.9 Hz"],
  ["separation", "31", "31 cm"]
])(
  "停止中でも、%sの変更を水面と数値とグラフに反映する",
  async (key, value, text) => {
    playFor(9.3);
    const chart = await page.chart("displacementGraph");
    const before = values();
    const graphBefore = JSON.stringify(chart.data);
    expectDrawingToChange(page, () => page.type(`#${key}Input`, value));
    expect(page.text(`#${key}Display`)).toBe(text);
    expect(values()).not.toEqual(before);
    expect(JSON.stringify(chart.data)).not.toBe(graphBefore);
  }
);

it("グラフは、右端まで描くと次の時間に進む", async () => {
  const chart = await page.chart("displacementGraph");
  const { callback } = chart.options.scales.x.ticks;
  playFor(9.5);
  expect(callback(0)).toBe("0");
  playFor(1);
  expect(callback(0)).toBe("10");
  const { data } = chart.data.datasets[2];
  expect(data[0].x).toBe(0);
  expect(data[data.length - 1].x).toBeCloseTo(0.5, 1);
});

it("リセットしても、設定と観測点は変わらない", () => {
  page.type("#wavelengthInput", "5");
  moveObserver(200, 100);
  const before = page.settle();
  playFor(3);
  page.click("#resetButton");
  expect(page.settle()).toBe(before);
  expect(page.text("#wavelengthDisplay")).toBe("5 cm");
  expect(values()).toEqual([0, 0, 0]);
});
