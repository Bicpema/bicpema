import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectModalToggles,
  expectPlayback,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";
import { calculateSection } from "../../../vite/simulations/wave-dissipating-block/ts/draw.js";
import { createBars } from "../../../vite/simulations/wave-dissipating-block/ts/graph.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("wave-dissipating-block");
  page.settle();
});

afterEach(closeSimulation);

it("読み込みが終わると、ブロックなし・ありの断面図を描く", () => {
  expect(page.isVisible("#loadingSpinner")).toBe(false);
  expect(page.texts()).toEqual(
    expect.arrayContaining(["ブロックなし", "ブロックあり", "消波ブロック"])
  );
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
  ["#amplitudeInput", "1", "#amplitudeDisplay", "1.0 m"],
  ["#wavelengthInput", "20", "#wavelengthDisplay", "20 m"],
  ["#blockWidthInput", "20", "#blockWidthDisplay", "20 m"]
])("停止中に%sを変えると描画が変わる", (input, value, display, expected) => {
  expectDrawingToChange(page, () => page.fill(input, value));
  expect(page.text(display)).toBe(expected);
});

it("ブロックなしでは、エネルギーが失われずに反射する", () => {
  expect(page.text("#openAmplitude")).toBe("0.60");
  expect(page.text("#openRatio")).toBe("1.00");
  expect(page.text("#openLoss")).toBe("0 %");
});

it("ブロックの区間を広げると、反射波が小さくなり、失われる割合が増える", () => {
  const read = () =>
    ["#blockAmplitude", "#blockRatio", "#blockLoss"].map((id) =>
      parseFloat(page.text(id))
    );
  page.fill("#blockWidthInput", "4");
  const narrow = read();
  page.fill("#blockWidthInput", "20");
  const wide = read();
  expect(wide[0]).toBeLessThan(narrow[0]);
  expect(wide[1]).toBeLessThan(narrow[1]);
  expect(wide[2]).toBeGreaterThan(narrow[2]);
  expect(page.text("#openRatio")).toBe("1.00");
});

it("振幅を2倍にすると、グラフのエネルギーが4倍になる", async () => {
  const chart = await page.chart("energyGraph");
  const [reflected, total] = chart.data.datasets;
  /** ブロックなし・ありの棒の高さ */
  const heights = (/** @type {{ data: { y: number }[] }} */ { data }) => [
    data[1].y,
    data[5].y
  ];
  page.fill("#amplitudeInput", "0.5");
  const [open, block] = heights(total);
  expect(block).toBe(open);
  expect(heights(reflected)[0]).toBe(open);
  expect(heights(reflected)[1]).toBeLessThan(open);
  page.fill("#amplitudeInput", "1");
  expect(heights(total)[0]).toBeCloseTo(open * 4);
});

it("グラフの棒は、値の高さの長方形になる", () => {
  const [a, b, c, d] = createBars([3, 1]);
  expect([a.y, b.y, c.y, d.y]).toEqual([0, 3, 3, 0]);
  expect(b.x).toBe(a.x);
  expect(c.x).toBe(d.x);
});

describe("calculateSection", () => {
  it("断面図を上下に隙間なく並べ、同じ縮尺にする", () => {
    const [upper, lower] = [0, 1].map((i) => calculateSection(800, 600, i));
    expect(lower.top).toBe(upper.top + upper.height);
    expect(lower.top + lower.height).toBe(600);
    expect(lower.scaleX).toBe(upper.scaleX);
    expect(lower.scaleY).toBe(upper.scaleY);
  });
});
