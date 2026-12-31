import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectModalToggles,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("elastic-force");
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
  expectModalToggles(page, { open: "#toggleModal", modal: "#settingsModal" });
});

it("ばねの先端をドラッグすると伸び、リセットで自然長に戻る", () => {
  const before = page.settle();
  page.drag([280, 281], [400, 281]);
  expect(page.settle() === before).toBe(false);
  page.click("#resetButton");
  expect(page.settle() === before).toBe(true);
});

it("ばね定数を変えると表示が変わる", () => {
  page.drag([280, 281], [400, 281]);
  expectDrawingToChange(page, () => page.fill("#springConstantInput", "50"));
  expect(page.text("#springConstantDisplay")).toBe("50 N/m");
});

it("ばねを縮めると、変位と弾性力F = kxをグラフに表示する", async () => {
  const chart = await page.chart("hookeGraph");
  page.fill("#springConstantInput", "50");
  page.drag([280, 281], [200, 281]);
  const points = chart.data.datasets.flatMap(
    (/** @type {any} */ dataset) => dataset.data
  );
  const point = points.find(
    (/** @type {any} */ { x }) => Math.abs(x + 20) < 0.5
  );
  // 変位はcm、力はNで表示する
  expect(Math.abs(point.y)).toBeCloseTo(50 * 0.2, 0);
});
