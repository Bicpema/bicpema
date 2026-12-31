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
  page = await openSimulation("wave-machine");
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

/** 左側の赤いボタンを短時間押して、波を発生させる。 */
function pressRedButton() {
  page.pressMouse(100, page.p.height / 2 + 50);
  page.run(5);
  page.releaseMouse();
  page.run(5);
}

it("赤いボタンを押すと波が発生する", () => {
  expectDrawingToChange(page, pressRedButton);
});

it("速さを0にすると波が進まず、1回の加速で進み出す", () => {
  const initial = page.settle();
  for (let i = 0; i < 3; i++) page.click("#decelerationButton");
  pressRedButton();
  expect(page.run(20) === initial).toBe(true);

  page.click("#accelerationButton");
  expect(page.run(20) === initial).toBe(false);
});

it("ストッパーをドラッグして移動できる", () => {
  const { width, height } = page.p;
  const x = width - 55 - (width - 200) / 100;
  expectDrawingToChange(page, () => {
    page.pressMouse(x, height / 2);
    page.run(5);
    for (let i = 0; i < 20; i++) {
      page.moveMouse(x - i * 10, height / 2 - i * 5);
      page.run(1);
    }
    page.releaseMouse();
  });
});
