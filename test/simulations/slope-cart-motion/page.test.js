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
  page = await openSimulation("slope-cart-motion");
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

it.each([
  ["#angleInput", "31", "30"],
  ["#angleInput", "-5", "0"],
  ["#angleInput", "", "0"],
  ["#angleInput", "12.7", "12"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it.each([
  ["斜面の角度", "#angleInput", "5"],
  ["記録間隔", "#intervalInput", "0.2"]
])(
  "%sを変えて設定パネルを閉じると、再生した結果が変わる",
  (_name, selector, value) => {
    // 角度と記録間隔は、設定パネルを閉じたときに反映する
    const play = () => {
      page.click("#playPauseButton");
      return page.run(40);
    };
    const before = play();
    page.click("#toggleModal");
    page.fill(selector, value);
    page.click("#settingsModal .js-modal-close");
    expect(play() === before).toBe(false);
  }
);

it("台車が斜面の下端に着くと停止する", () => {
  page.click("#playPauseButton");
  const end = page.run(2000);
  expect(page.text("#playPauseButton")).toBe("開始");
  expect(page.run(10) === end).toBe(true);
});

it("角度0°では、再生しても台車が動かない", () => {
  page.click("#toggleModal");
  page.fill("#angleInput", "0");
  page.click("#settingsModal .js-modal-close");
  page.settle();
  const cart = () => JSON.stringify(page.argsOf("image"));
  const before = cart();
  page.click("#playPauseButton");
  page.run(30);
  expect(cart()).toBe(before);
});
