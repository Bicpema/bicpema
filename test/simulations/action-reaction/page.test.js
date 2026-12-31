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
  page = await openSimulation("action-reaction");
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

/** 本の動きが収まるまで進めた描画 */
const rest = () => page.run(200);

it("再生・一時停止ボタンの文言が切り替わる", () => {
  expect(page.text("#playPauseButton")).toBe("一時停止");
  page.click("#playPauseButton");
  expect(page.text("#playPauseButton")).toBe("再開");
  page.click("#playPauseButton");
  expect(page.text("#playPauseButton")).toBe("一時停止");
});

it("本を机へドラッグして追加し、リセットで戻せる", () => {
  rest();
  const before = page.argsOf("image").length;
  page.drag([912, 185], [395, 250]);
  rest();
  expect(page.argsOf("image").length).toBe(before + 1);

  page.click("#resetButton");
  rest();
  expect(page.argsOf("image").length).toBe(before);
});

it("本をゴミ箱へドラッグして削除できる", () => {
  rest();
  const before = page.argsOf("image").length;
  page.drag([295, 373], [912, 385]);
  rest();
  expect(page.argsOf("image").length).toBe(before - 1);
});

it("本は5冊を超えて追加できない", () => {
  for (let i = 0; i < 4; i++) {
    page.drag([912, 185], [395, 150]);
    rest();
  }
  const full = page.argsOf("image").length;
  page.drag([912, 185], [395, 150]);
  rest();
  expect(page.argsOf("image").length).toBe(full);
});

it.each([
  "#showGravityCheckBox",
  "#showNormalCheckBox",
  "#showReactionCheckBox"
])("%sで力の表示を切り替えられる", (selector) => {
  rest();
  const count = page.calls.length;
  page.click(selector);
  page.settle();
  expect(page.calls.length).toBeLessThan(count);
  page.click(selector);
  page.settle();
  expect(page.calls.length).toBe(count);
});

it("重力加速度を変えると表示が変わる", () => {
  rest();
  expectDrawingToChange(page, () => page.fill("#gravityInput", "15"));
  expect(page.text("#gravityDisplay")).toBe("15.0");
});

it("力の大きさの表示を切り替えられる", () => {
  rest();
  const hasNumbers = () => page.texts().some((text) => /\d N/.test(text));
  expect(hasNumbers()).toBe(true);
  page.click("#showNumbersCheckBox");
  page.settle();
  expect(hasNumbers()).toBe(false);
});
