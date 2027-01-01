import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("conservation-of-heat-and-specific-heat");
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

it("接触させると温度が変化し、接触前に戻すと初期状態になる", async () => {
  const initial = page.settle();
  const chart = await page.chart("temperatureGraph");
  page.click("#contactYes");
  expect(page.run(10) === initial).toBe(false);
  const time = () => chart.data.datasets[0].data[0].x;
  const before = time();
  page.run(10);
  expect(time()).toBeGreaterThan(before);

  page.click("#contactNo");
  expect(page.settle() === initial).toBe(true);
});

it.each(["#matCu", "#matFe", "#matAg", "#massHeavy"])(
  "%sを選ぶと表示が変わる",
  (selector) => {
    expectDrawingToChange(page, () => page.click(selector));
  }
);
