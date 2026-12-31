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

beforeEach(async () => {
  page = await openSimulation("half-life");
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
    open: "#settingsButton",
    modal: "#simulationSettingModal"
  });
});

it("開始で動き、一時停止で止まり、リセットで戻る", () => {
  expectPlayback(page, {
    labels: ["開始", "一時停止", "開始", "開始"],
    // 崩壊は確率で起こるため、描画が変わるまで長めに進める
    frames: 60
  });
});

it.each(["#mat8", "#mat30", "#atomPlusBtn", "#atomMinusBtn"])(
  "%sを押すと描画が変わる",
  (selector) => {
    expectDrawingToChange(page, () => page.click(selector));
  }
);

it("原子の数は、下限・上限を超えて変化しない", () => {
  /** @param {string} selector - セレクター */
  const clickMany = (selector) => {
    for (let i = 0; i < 40; i++) page.click(selector);
    return page.settle();
  };
  const min = clickMany("#atomMinusBtn");
  expect(clickMany("#atomMinusBtn") === min).toBe(true);
  const max = clickMany("#atomPlusBtn");
  expect(max === min).toBe(false);
  expect(clickMany("#atomPlusBtn") === max).toBe(true);
});
