import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectModalToggles,
  expectPlayback,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("cart-work-ruler");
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

it("台車が静止すると、仕事が初期運動エネルギーと等しくなる", () => {
  page.click("#playPauseButton");
  page.run(2000);
  expect(page.text("#playPauseButton")).toBe("終了");
  expect(page.get("#playPauseButton").disabled).toBe(true);
  expect(page.text("#info-ke0")).toBe("1.000");
  expect(page.text("#info-W")).toBe("1.000");
  expect(page.text("#info-d")).toBe("0.200");
  expect(page.isVisible("#status-stopped")).toBe(true);

  page.click("#resetButton");
  expect(page.text("#playPauseButton")).toBe("開始");
  expect(page.get("#playPauseButton").disabled).toBe(false);
  expect(page.text("#info-d")).toBe("0.000");
});

it("めり込み距離がものさしの長さに達すると、臨界の表示になる", () => {
  page.fill("#massInput", "2");
  page.fill("#velocityInput", "3");
  page.fill("#forceInput", "1");
  page.click("#resetButton");
  page.click("#playPauseButton");
  page.run(2000);
  expect(page.isVisible("#status-critical")).toBe(true);
  expect(page.text("#info-d")).toBe("0.550");
});

it.each([
  [
    ["1.5", "3", "10"],
    ["1.5", "3.0", "10", "6.750"]
  ],
  [
    ["", "99", "0"],
    ["0.1", "3.0", "1", "0.450"]
  ]
])("設定%jは、リセットすると情報パネルに反映される", (input, expected) => {
  page.fill("#massInput", input[0]);
  page.fill("#velocityInput", input[1]);
  page.fill("#forceInput", input[2]);
  page.click("#resetButton");
  expect(
    ["#info-mass", "#info-v0", "#info-F", "#info-ke0"].map((s) => page.text(s))
  ).toEqual(expected);
});
