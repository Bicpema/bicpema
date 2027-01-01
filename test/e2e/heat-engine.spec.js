import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("サイクルの一時停止・再開・リセットを操作できる", async ({ page }) => {
  const sim = await openSimulation(page, "heat-engine");

  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("一時停止");
  await sim.expectMoving();
  await button.click();
  await expect(button).toHaveText("再開");
  await sim.stable();
  await button.click();
  await expect(button).toHaveText("一時停止");
  await sim.expectMoving();
  await button.click();
  await page.locator("#resetButton").click();
  await expect(button).toHaveText("一時停止");
  await sim.expectMoving();
});
