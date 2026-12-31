import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectModalToggles,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("force-composition");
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
    open: "#forceSettingsButton",
    modal: "#forceSettingsModal"
  });
});

/** 描いた文字列をつなげたもの */
const allText = () => page.texts().join("\n");

it.each([
  ["F1", [650, 181], [700, 331]],
  ["F2", [450, 181], [300, 331]]
])("%sの先端をドラッグすると、合力の描画が変わる", (_name, from, to) => {
  const before = page.settle();
  page.drag(from, to);
  expect(page.settle() === before).toBe(false);
  page.drag(to, from);
  expect(page.settle() === before).toBe(true);
});

it("直交する3Nと4Nの合力は5Nになる", () => {
  page.drag([650, 181], [650, 281]);
  page.drag([450, 181], [500, 81]);
  for (const value of ["3.0", "4.0", "5.0", "53.1"]) {
    expect(allText()).toContain(value);
  }
});

it("逆向きで同じ大きさの2力の合力は0になる", () => {
  page.drag([450, 181], [350, 381]);
  expect(allText()).toContain("0.0");
});
