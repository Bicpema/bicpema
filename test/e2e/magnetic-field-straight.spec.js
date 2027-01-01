import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("電流の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "magnetic-field-straight");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#currentSlider").fill("-4"));
  await expect(page.locator("#fieldDirectionValue")).toHaveText("時計回り");
  await sim.closePanel();

  await page.locator("#resetButton").click();
  await expect(page.locator("#currentSlider")).toHaveValue("1");

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
