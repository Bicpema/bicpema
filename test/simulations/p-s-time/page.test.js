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

/** 画面に表示している、地震発生からの時間 (秒) */
const shownTime = () =>
  Number(
    page
      .texts()
      .find((text) => text.startsWith("地震発生から"))
      ?.match(/[\d.]+/)?.[0]
  );

/** 最後まで再生する。 */
const playToEnd = () => {
  page.click("#playPauseButton");
  page.run(2000);
};

beforeEach(async () => {
  page = await openSimulation("p-s-time");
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
  expectPlayback(page, { labels: ["開始", "一時停止", "再開", "開始"] });
});

it.each([
  ["#distanceAInput", "300", "200"],
  ["#distanceBInput", "0", "10"],
  ["#distanceCInput", "", "10"],
  ["#distanceCInput", "120", "120"],
  ["#pSpeedInput", "3", "5"],
  ["#pSpeedInput", "20", "8"],
  ["#sSpeedInput", "7", "4.5"],
  ["#sSpeedInput", "0", "2"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(String(page.fill(selector, value))).toBe(expected);
});

it("入力途中の範囲外の値は、入力欄を書き換えず反映もしない", () => {
  const before = page.settle();
  page.type("#distanceAInput", "1");
  expect(page.get("#distanceAInput").value).toBe("1");
  expect(page.settle() === before).toBe(true);
});

it.each([
  ["#distanceAInput", "80"],
  ["#pSpeedInput", "5"],
  ["#sSpeedInput", "2"]
])("一時停止中に%sを変えると描画が変わる", (selector, value) => {
  page.click("#playPauseButton");
  page.run(200);
  page.click("#playPauseButton");
  expectDrawingToChange(page, () => page.fill(selector, value));
});

it("再生速度を変えると、時間の進み方が変わる", () => {
  page.fill("#playbackRateSelect", "1");
  page.click("#playPauseButton");
  page.run(60);
  expect(shownTime()).toBeCloseTo(1, 1);
  page.fill("#playbackRateSelect", "10");
  page.run(60);
  expect(shownTime()).toBeCloseTo(11, 1);
});

it("到着するまで時刻を表示せず、到着後に到着時刻とP-S時間を表示する", () => {
  page.fill("#distanceAInput", "70");
  page.fill("#distanceBInput", "140");
  page.fill("#distanceCInput", "35");
  expect(page.texts().filter((text) => text === "−")).toHaveLength(9);
  playToEnd();
  const texts = page.texts();
  expect(texts).not.toContain("−");
  // P波7 km/s・S波3.5 km/sなので、140 kmでは20秒と40秒に到着する
  expect(texts).toContain("40.0");
  expect(texts.filter((text) => text === "20.0").length).toBeGreaterThan(1);
});

it("最後まで再生すると止まり、開始を押すと最初から再生する", () => {
  playToEnd();
  expect(page.looping).toBe(false);
  expect(page.text("#playPauseButton")).toBe("開始");
  expect(shownTime()).toBe(60);
  page.click("#playPauseButton");
  page.run(1);
  expect(page.looping).toBe(true);
  expect(shownTime()).toBeLessThan(1);
});

it("同じ震源距離の観測点は、名前の位置をずらして表示する", () => {
  for (const name of ["A", "B", "C"]) {
    page.fill(`#distance${name}Input`, "100");
  }
  const labels = page
    .argsOf("text")
    .filter(([text]) => ["A", "B", "C"].includes(text));
  expect(labels).toHaveLength(3);
  expect(new Set(labels.map(([, , y]) => y)).size).toBe(3);
});

it("グラフに、設定した震源距離とP-S時間を表示する", async () => {
  page.click("#graphToggleButton");
  expect(page.isVisible("#graph")).toBe(true);
  expect(page.text("#graphToggleButton")).toBe("グラフを非表示");
  const chart = await page.chart("graphCanvas");
  page.fill("#distanceAInput", "70");
  const [stations, line] = chart.data.datasets;
  expect(stations.data[0].x).toBe(70);
  expect(stations.data[0].y).toBeCloseTo(10);
  // 直線は原点を通り、観測点と同じ傾きになる
  expect(line.data[0]).toEqual({ x: 0, y: 0 });
  expect(line.data[1].y / line.data[1].x).toBeCloseTo(10 / 70);

  page.click("#graphToggleButton");
  expect(page.isVisible("#graph")).toBe(false);
  expect(page.text("#graphToggleButton")).toBe("グラフを表示");
});
