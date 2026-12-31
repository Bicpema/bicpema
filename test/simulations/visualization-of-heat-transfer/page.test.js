import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("visualization-of-heat-transfer");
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

beforeEach(() => {
  // 分子の振動を止めて、温度による違いだけを比べる
  page.p.random = (/** @type {number} */ a, b = a) => (a + b) / 2;
});

it("接触させると温度が変化し、接触前に戻すと初期状態になる", () => {
  const initial = page.settle();
  page.click("#contactYes");
  const contacted = page.run(10);
  expect(contacted === initial).toBe(false);
  expect(page.run(10) === contacted).toBe(false);
  page.click("#contactNo");
  expect(page.run(2) === initial).toBe(true);
});

it("接触中に画面サイズを変えても、温度は初期値に戻らない", () => {
  const initial = page.settle();
  page.click("#contactYes");
  page.run(20);
  page.resize(800, 600);
  page.resize(1280, 720);
  expect(page.get("#contactYes").checked).toBe(true);
  expect(page.settle() === initial).toBe(false);
});
