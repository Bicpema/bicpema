import { expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";
import { openSimulation, test } from "./helpers/flow.js";

test("回路・電圧・抵抗の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "water-flow-model");

  await sim.openPanel();
  await expect(page.locator("#resistance2Input")).toBeHidden();
  await sim.expectChange(() => page.locator("#circuitSeries").click());
  await sim.expectChange(() => page.locator("#resistance2Input").fill("50"));
  await sim.expectChange(() => page.locator("#circuitParallel").click());
  await sim.expectChange(() => page.locator("#voltageInput").fill("12"));
  await sim.expectChange(() => page.locator("#resistance1Input").fill("10"));
  await expect(page.locator("#voltageDisplay")).toHaveText("12");
  await sim.closePanel();

  // 水流モデルの中央をドラッグして、見る向きを変える
  const canvas = await page.locator(CANVAS).boundingBox();
  if (!canvas) throw new Error("キャンバスが表示されていません");
  const isPortrait = canvas.width < canvas.height;
  /** @type {[number, number]} */
  const from = isPortrait ? [500, 500] : [300, 250];
  /** @type {[number, number]} */
  const to = [from[0] + 100, from[1] + 50];
  await sim.expectChange(() => sim.drag(from, to));
  await sim.expectChange(() => sim.touchDrag(to, from));

  await page.locator("#resetButton").click();
  await expect(page.locator("#circuitSingle")).toBeChecked();
  await expect(page.locator("#voltageInput")).toHaveValue("6");

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  // グラフは、水流モデルの横か下に表示され、画面からはみ出さない
  const graph = await page.locator("#ivGraph").boundingBox();
  const size = page.viewportSize();
  expect(graph && size && graph.x + graph.width <= size.width).toBe(true);
  expect(graph && size && graph.y + graph.height <= size.height).toBe(true);

  // 文字と回路図のレイヤーは、画面サイズを変えても水流モデルのcanvasにぴったり重なる
  const expectLabelsAligned = async () => {
    const labels = await page.locator("#labelCanvas").boundingBox();
    const main = await page.locator(CANVAS).boundingBox();
    if (!labels || !main) throw new Error("キャンバスが表示されていません");
    // canvasの枠線の分だけずれることがある
    expect(Math.abs(labels.x - main.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(labels.y - main.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(labels.width - main.width)).toBeLessThanOrEqual(2);
  };
  await expectLabelsAligned();
  await sim.expectResizable();
  await expectLabelsAligned();
});
