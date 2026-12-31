import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectModalToggles,
  expectResizable,
  MockTable,
  openSimulation
} from "../../helpers/simulation.js";

const ROWS = 80;
const COLUMNS = Array.from({ length: 11 }, (_, i) => i);

/**
 * 値を計算で作った表を返す。
 * @param {(row: number, column: number) => number} value - セルの値
 */
const createTable = (value) =>
  new MockTable(
    Object.fromEntries(
      COLUMNS.map((column) => [
        column,
        Array.from({ length: ROWS }, (_, row) => value(row, column))
      ])
    )
  );

/**
 * 外部から読み込む表の代わりの表。枚数（列・行）ごとに値が変わる。
 * @param {string} url - 表のURL
 */
function loadTable(url) {
  if (url.includes("rgbSheet")) return createTable((row, i) => row * 20 + i);
  if (url.includes("cmfSheet")) {
    return createTable((row, i) => (i === 0 ? 380 + row * 5 : row / ROWS));
  }
  return createTable((row, i) => (row + 1) * (i + 1) * 10);
}

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("cellophane", { p5: { loadTable } });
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
    open: ".js-settings-modal-open",
    modal: "#simulationSettingModal"
  });
});

it("一時停止と開始で、光線の停止と再開が切り替わる", () => {
  expect(page.text("#playPauseButton")).toBe("一時停止");
  const running = page.run(5);
  expect(page.run(5) === running).toBe(false);
  page.click("#playPauseButton");
  expect(page.text("#playPauseButton")).toBe("開始");
  const paused = page.settle();
  expect(page.run(5) === paused).toBe(true);
  page.click("#playPauseButton");
  expect(page.run(5) === paused).toBe(false);
});

it.each(["#waveRepresentationButton", "#rButton", "#gButton", "#bButton"])(
  "%sで描画が変わり、もう一度押すと元に戻る",
  (selector) => {
    page.run(90);
    page.click("#playPauseButton");
    const before = page.settle();
    expectDrawingToChange(page, () => page.click(selector));
    page.click(selector);
    expect(page.settle() === before).toBe(true);
  }
);

it("枚数を変えると出射光の色が変わり、戻すと色も戻る", () => {
  const color = () => page.get("#transmittedColor").style.background;
  page.fill("#cellophaneCountSlider", "1");
  const before = color();
  page.fill("#cellophaneCountSlider", "5");
  expect(page.text("#cellophaneCountValue")).toBe("5");
  expect(color()).not.toBe(before);
  page.run(200);
  page.fill("#cellophaneCountSlider", "1");
  expect(color()).toBe(before);
});
