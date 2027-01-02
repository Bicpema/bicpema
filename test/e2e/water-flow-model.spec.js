import { expect } from "@playwright/test";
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

  await page.locator("#resetButton").click();
  await expect(page.locator("#circuitSingle")).toBeChecked();
  await expect(page.locator("#voltageInput")).toHaveValue("6");

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  // グラフは、水流モデルの横か下に表示され、画面からはみ出さない
  const graph = await page.locator("#ivGraph").boundingBox();
  const size = page.viewportSize();
  expect(graph && size && graph.x + graph.width <= size.width).toBe(true);
  expect(graph && size && graph.y + graph.height <= size.height).toBe(true);

  await sim.expectResizable();
});
