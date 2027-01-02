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
  page = await openSimulation("magnetic-field-bar-magnet");
  page.settle();
});

afterEach(closeSimulation);

/** 描かれている棒磁石の本数 */
const countMagnets = () => page.texts().filter((text) => text === "N").length;

it("読み込みが終わると、読み込み表示を消して描画する", () => {
  expect(page.isVisible("#loadingSpinner")).toBe(false);
  expect(countMagnets()).toBe(1);
});

it("画面サイズを変えても描画できる", () => {
  expectResizable(page);
});

it("設定パネルを開閉できる", () => {
  expectModalToggles(page, { open: "#toggleModal", modal: "#settingsModal" });
});

it("棒磁石を1本から5本の範囲で追加・削除できる", () => {
  expect(page.get("#removeMagnetButton").disabled).toBe(true);
  for (let i = 0; i < 6; i++) page.click("#addMagnetButton");
  page.settle();
  expect(countMagnets()).toBe(5);
  expect(page.get("#addMagnetButton").disabled).toBe(true);

  for (let i = 0; i < 6; i++) page.click("#removeMagnetButton");
  page.settle();
  expect(countMagnets()).toBe(1);
  expect(page.get("#addMagnetButton").disabled).toBe(false);
});

it("棒磁石をドラッグで動かせる。画面の外には出ない", () => {
  expectDrawingToChange(page, () => page.drag([500, 280], [300, 200]));
  expect(page.argsOf("translate")).toContainEqual([
    expect.closeTo(300),
    expect.closeTo(200)
  ]);
  page.drag([300, 200], [-500, 2000]);
  expect(page.argsOf("translate")).toContainEqual([40, expect.closeTo(522.5)]);
});

it("回転ハンドルのドラッグで、棒磁石の向きが変わる", () => {
  page.drag([614, 280], [500, 100]);
  expect(page.text("#angleDisplay")).toBe("90");
  expect(page.get("#angleInput").value).toBe("90");
});

it("方位磁針を動かすと、その場所の磁場の向きを指す", () => {
  // 右向きの棒磁石の真上では、左を指す
  page.drag([620, 120], [500, 120]);
  const angles = page.argsOf("rotate").map(([angle]) => Math.abs(angle));
  expect(angles[angles.length - 1]).toBeCloseTo(Math.PI);
});

it("極を反転すると、向きが180度変わる", () => {
  expectDrawingToChange(page, () => page.click("#flipMagnetButton"));
  expect(page.text("#angleDisplay")).toBe("180");
  page.click("#flipMagnetButton");
  expect(page.text("#angleDisplay")).toBe("0");
});

it("磁力の強さは、選択した棒磁石だけに設定する", () => {
  page.click("#addMagnetButton");
  expectDrawingToChange(page, () => page.type("#strengthInput", "5"));
  expect(page.text("#strengthDisplay")).toBe("5");
  // 最初の棒磁石を選択する
  page.drag([500, 280], [500, 281]);
  expect(page.text("#strengthDisplay")).toBe("3");
});

it("磁力線の表示を切り替えられる", () => {
  const before = page.drawing();
  const checkBox = page.get("#showFieldLinesCheckBox");
  checkBox.click();
  page.settle();
  expect(page.argsOf("context.lineTo")).toHaveLength(0);
  expect(countMagnets()).toBe(1);

  // 非表示の間に動かした結果も、再び表示したときに反映する
  page.click("#flipMagnetButton");
  page.settle();
  page.click("#flipMagnetButton");
  checkBox.click();
  expect(page.settle()).toBe(before);
});

it("リセットで初期状態に戻る", () => {
  const initial = page.drawing();
  page.click("#addMagnetButton");
  page.type("#angleInput", "30");
  page.type("#strengthInput", "1");
  page.drag([620, 120], [800, 300]);
  page.click("#resetButton");
  expect(page.settle()).toBe(initial);
  expect(page.text("#angleDisplay")).toBe("0");
  expect(page.text("#strengthDisplay")).toBe("3");
});

it("操作していない間は描き直さない", () => {
  const { calls } = page;
  page.run(5);
  expect(page.calls).toBe(calls);
});
