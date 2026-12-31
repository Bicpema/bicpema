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
  page = await openSimulation("first-law-of-thermodynamics");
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

/** 分子の動きを除いた、ピストンなどの矩形の描画 */
const piston = () => {
  page.run(400);
  return page
    .argsOf("rect")
    .map((args) => args.map((value) => Number(value).toFixed(3)).join())
    .join("\n");
};

it("加えた熱量を変えると表示が変わり、リセットで戻る", () => {
  const initial = piston();
  page.click("#q3");
  expect(piston()).not.toBe(initial);
  page.click("#resetButton");
  expect(page.get("#q0").checked).toBe(true);
  expect(piston()).toBe(initial);
});

it("大きい熱量から小さい熱量に変えても、直接選んだ場合と同じになる", () => {
  page.click("#q1");
  const direct = piston();
  page.click("#q5");
  expect(piston()).not.toBe(direct);
  page.click("#q1");
  expect(piston()).toBe(direct);
});
