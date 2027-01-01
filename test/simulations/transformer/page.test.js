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
  page = await openSimulation("transformer");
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

it("開始で動き、一時停止で止まり、リセットで戻る", () => {
  expectPlayback(page, {
    labels: ["開始", "一時停止", "再開", "開始"]
  });
});

it.each(["#coil1MinusBtn", "#coil2PlusBtn", "#phaseOpposite"])(
  "%sを押すと描画が変わる",
  (selector) => {
    expectDrawingToChange(page, () => page.click(selector));
  }
);

it("巻数は、上限・下限を超えて変化しない", () => {
  for (const id of [
    "#coil1MinusBtn",
    "#coil1PlusBtn",
    "#coil2PlusBtn",
    "#coil2MinusBtn"
  ]) {
    for (let i = 0; i < 30; i++) page.click(id);
    const limit = page.settle();
    page.click(id);
    expect(page.settle() === limit).toBe(true);
  }
});

it("リセットで、設定と描画が初期状態に戻る", () => {
  const initial = page.settle();
  page.click("#phaseOpposite");
  page.click("#speedFast");
  page.click("#coil2PlusBtn");
  page.click("#playPauseButton");
  page.run(5);
  page.click("#resetButton");
  expect(page.get("#phaseSame").checked).toBe(true);
  expect(page.get("#speedSlow").checked).toBe(true);
  expect(page.settle() === initial).toBe(true);
});

it("再生速度を切り替えても再生が続く", () => {
  page.click("#playPauseButton");
  page.click("#speedFast");
  const before = page.run(5);
  expect(page.run(5) === before).toBe(false);
});
