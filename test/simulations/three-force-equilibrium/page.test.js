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
  page = await openSimulation("three-force-equilibrium");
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

it("おもりの重さを変えると表示が変わり、リセットで戻る", () => {
  const before = page.settle();
  expectDrawingToChange(page, () => page.fill("#weightInput", "40"));
  expect(page.text("#weightDisplay")).toBe("40");
  page.click("#resetButton");
  expect(page.text("#weightDisplay")).toBe("20");
  expect(page.settle() === before).toBe(true);
});

it("リングをドラッグすると描画が変わり、リセットで戻る", () => {
  const before = page.settle();
  page.drag([265, 310], [325, 280]);
  expect(page.settle() === before).toBe(false);
  page.click("#resetButton");
  expect(page.settle() === before).toBe(true);
});

it("左右の固定点をドラッグすると描画が変わる", () => {
  expectDrawingToChange(page, () => page.drag([115, 90], [60, 120]));
  expectDrawingToChange(page, () => page.drag([420, 90], [470, 120]));
});

it("糸がどちらも下向きになる配置では、つり合わないと表示する", () => {
  page.drag([115, 90], [115, 240]);
  page.drag([420, 90], [420, 240]);
  page.drag([265, 310], [265, 180]);
  expect(page.texts().join("\n")).toContain(
    "この配置ではつり合いが成立しません"
  );
});
