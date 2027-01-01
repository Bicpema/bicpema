import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("条件の設定から、台車が静止してリセットするまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "cart-work-ruler");

  await page.waitForLoadState("networkidle");
  await sim.openPanel();
  await page.locator("#massInput").fill("1.5");
  await page.locator("#velocityInput").fill("3");
  await sim.closePanel();
  await page.locator("#resetButton").click();
  await expect(page.locator("#info-ke0")).toHaveText("6.750");

  const button = page.locator("#playPauseButton");
  const initial = await sim.stable();
  await button.click();
  await sim.expectMoving();
  await expect(button).toHaveText("終了");
  await expect(button).toBeDisabled();
  await page.locator("#resetButton").click();
  await expect(button).toHaveText("開始");
  await sim.expectImage(initial);
});
