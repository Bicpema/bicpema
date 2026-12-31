import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("force-decomposition");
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

/** 描いた文字列をつなげたもの */
const allText = () => page.texts().join("\n");

it("力の先端をドラッグすると、分力の描画が変わる", () => {
  const before = page.settle();
  page.drag([650, 281], [600, 131]);
  expect(page.settle() === before).toBe(false);
  page.drag([600, 131], [650, 281]);
  expect(page.settle() === before).toBe(true);
});

it("力の向きが0°と90°のときの分力を表示する", () => {
  expect(allText()).toContain("3.0");
  page.drag([650, 281], [500, 81]);
  for (const value of ["4.0", "90.0", "0.0"]) {
    expect(allText()).toContain(value);
  }
});

it("力の大きさは10Nで止まる", () => {
  page.drag([650, 281], [950, 20]);
  expect(allText()).toContain("10.0");
});
