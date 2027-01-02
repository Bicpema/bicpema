import { afterEach, beforeEach, expect, it, vi } from "vitest";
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

/**
 * 断面図の中の位置を、canvasの幅を1000とした座標に変換する。
 * @param {number} x - 水平方向の距離 (km)
 * @param {number} depth - 深さ (km)
 * @returns {[number, number]}
 */
const at = (x, depth) => [30 + x * 3, 78 + depth * 3];

/** 開いた直後の、各観測点の位置 */
const INITIAL = { A: at(60, 0), B: at(115.4, 0), C: at(167, 0) };

/** 波形の横に表示している震源距離 */
const shownDistances = () =>
  page.texts().filter((text) => /^[\d.]+ km$/.test(text) && text !== "50 km");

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
  ["#pSpeedInput", "3", "5"],
  ["#pSpeedInput", "20", "8"],
  ["#sSpeedInput", "7", "4.5"],
  ["#sSpeedInput", "0", "2"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(String(page.fill(selector, value))).toBe(expected);
});

it("入力途中の範囲外の値は、入力欄を書き換えず反映もしない", () => {
  const before = page.settle();
  page.type("#pSpeedInput", "1");
  expect(page.get("#pSpeedInput").value).toBe("1");
  expect(page.settle() === before).toBe(true);
});

it.each([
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
  // 震源（x=20、深さ30）の真横で、震源距離を70・140・35 kmにする
  page.drag(INITIAL.A, at(90, 30));
  page.drag(INITIAL.B, at(160, 30));
  page.drag(INITIAL.C, at(55, 30));
  expect(shownDistances()).toEqual(["70.0 km", "140.0 km", "35.0 km"]);
  expect(page.texts().filter((text) => text === "−")).toHaveLength(9);
  playToEnd();
  const texts = page.texts();
  expect(texts).not.toContain("−");
  // P波7 km/s・S波3.5 km/sなので、140 kmでは20秒と40秒に到着する
  expect(texts).toContain("40.0");
  expect(texts.filter((text) => text === "20.0").length).toBeGreaterThan(1);
});

it("P波、S波の順に、震源に近い観測点から到着を表示する", () => {
  /** 観測点に表示している到着の文字。最後の2つは表の見出しのため除く */
  const arrivals = () =>
    page
      .texts()
      .filter((text) => /^[PS]波到着$/.test(text))
      .slice(0, -2);
  page.fill("#playbackRateSelect", "1");
  page.click("#playPauseButton");
  page.run(60 * 5);
  expect(arrivals()[0]).toBeUndefined();
  // 50 kmの観測点Aには、P波が約7.1秒、S波が約14.3秒で到着する
  page.run(60 * 5);
  expect(arrivals()[0]).toBe("P波到着");
  page.run(60 * 5);
  expect(arrivals().slice(0, 2)).toEqual(["S波到着", "P波到着"]);
});

it("縦波と横波を並べ、P波は横だけ、S波は縦だけに粒子が動く", () => {
  /** 拡大図の粒子の位置。前半がP波、後半がS波 */
  const particles = () => {
    const all = page
      .argsOf("circle")
      .filter(([x, y]) => x > 650 && y > 133 && y < 262);
    return [all.slice(0, all.length / 2), all.slice(all.length / 2)];
  };
  const texts = page.texts();
  expect(texts).toContain("P波（縦波）");
  expect(texts).toContain("S波（横波）");
  expect(texts).not.toContain("密");
  const [restP, restS] = particles();
  page.fill("#playbackRateSelect", "1");
  page.click("#playPauseButton");
  page.run(60 * 16);
  const [movedP, movedS] = particles();
  expect(movedP.map(([, y]) => y)).toEqual(restP.map(([, y]) => y));
  expect(movedP.map(([x]) => x)).not.toEqual(restP.map(([x]) => x));
  expect(movedS.map(([x]) => x)).toEqual(restS.map(([x]) => x));
  expect(movedS.map(([, y]) => y)).not.toEqual(restS.map(([, y]) => y));
  expect(page.texts()).toContain("密");
  expect(page.texts()).toContain("疎");
});

it("波面が、波の速さに応じた半径の円で広がる", () => {
  page.fill("#playbackRateSelect", "1");
  page.click("#playPauseButton");
  page.run(600);
  const [p, s] = page.argsOf("circle");
  const time = 10;
  expect(p[2]).toBeCloseTo(7 * time * 3 * 2, 0);
  expect(s[2]).toBeCloseTo(3.5 * time * 3 * 2, 0);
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

it("ドラッグした観測点を選択し、付近の粒子を拡大する", () => {
  expect(page.texts()).toContain("観測点A付近の粒子");
  page.drag(INITIAL.B, at(100, 20));
  expect(page.texts()).toContain("観測点B付近の粒子");
});

it("再生中も観測点を動かせる", () => {
  page.click("#playPauseButton");
  page.run(30);
  page.drag(INITIAL.A, at(90, 30));
  expect(shownDistances()[0]).toBe("70.0 km");
  expect(page.looping).toBe(true);
});

it("断面図の外へ動かすと、範囲の端で止まる", () => {
  page.drag(INITIAL.A, [999, 550]);
  // 右端・深さ60 km: √(180² + 30²)
  expect(shownDistances()[0]).toBe("182.5 km");
});

it("観測点のない場所をドラッグしても、何も変わらない", () => {
  const before = page.settle();
  page.drag(at(90, 40), at(150, 20));
  expect(page.settle() === before).toBe(true);
});

it("震源と同じ位置に置いても描画できる", () => {
  page.drag(INITIAL.A, at(20, 30));
  expect(shownDistances()[0]).toBe("0.0 km");
  playToEnd();
  expect(page.looping).toBe(false);
});

it("観測点の上では、カーソルが手の形になる", () => {
  const scale = page.p.width / 1000;
  const cursor = vi.fn();
  page.p.cursor = cursor;
  page.moveMouse(INITIAL.A[0] * scale, INITIAL.A[1] * scale);
  page.moveMouse(5, 5);
  expect(cursor).toHaveBeenCalledTimes(2);
  expect(cursor.mock.calls[0][0]).not.toEqual(cursor.mock.calls[1][0]);
});

it("グラフに、設定した震源距離とP-S時間を表示する", async () => {
  page.click("#graphToggleButton");
  expect(page.isVisible("#graph")).toBe(true);
  expect(page.text("#graphToggleButton")).toBe("グラフを非表示");
  const chart = await page.chart("graphCanvas");
  page.drag(INITIAL.A, at(90, 30));
  const [stations, line] = chart.data.datasets;
  expect(stations.data[0].x).toBeCloseTo(70);
  expect(stations.data[0].y).toBeCloseTo(10);
  // 直線は原点を通り、観測点と同じ傾きになる
  expect(line.data[0]).toEqual({ x: 0, y: 0 });
  expect(line.data[1].y / line.data[1].x).toBeCloseTo(10 / 70);

  page.click("#graphToggleButton");
  expect(page.isVisible("#graph")).toBe(false);
  expect(page.text("#graphToggleButton")).toBe("グラフを表示");
});
