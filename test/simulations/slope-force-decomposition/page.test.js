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
  page = await openSimulation("slope-force-decomposition");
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

it.each([
  ["質量", "#massInput", "20"],
  ["斜面の角度", "#slopeAngleInput", "45"]
])("%sを変えると描画が変わる", (_name, selector, value) => {
  expectDrawingToChange(page, () => page.fill(selector, value));
});

it("スライダーの値を表示する", () => {
  page.fill("#massInput", "20");
  page.fill("#slopeAngleInput", "45");
  expect(page.text("#massValue")).toBe("20 kg");
  expect(page.text("#slopeAngleValue")).toBe("45°");
});

it.each([
  ["10", "30", ["98.0", "49.0", "84.9"]],
  ["1", "0", ["9.8", "0.0"]],
  ["30", "80", ["294.0", "289.5", "51.1"]]
])("質量%skg・角度%s°の分力を表示する", (mass, angle, values) => {
  page.fill("#massInput", mass);
  page.fill("#slopeAngleInput", angle);
  page.settle();
  const text = page.texts().join("\n");
  for (const value of values) expect(text).toContain(value);
});
