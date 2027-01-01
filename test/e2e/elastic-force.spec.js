import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("ばねを伸ばし、ばね定数の変更とリセットを操作できる", async ({ page }) => {
  const sim = await openSimulation(page, "elastic-force");

  await page.waitForLoadState("networkidle");
  const defaultConstant = await page
    .locator("#springConstantInput")
    .inputValue();
  const initial = await sim.stable();
  await sim.expectChange(() => sim.drag([280, 281], [400, 281]));
  await sim.openPanel();
  await sim.expectChange(() => page.locator("#springConstantInput").fill("50"));
  await expect(page.locator("#springConstantDisplay")).toHaveText("50 N/m");
  await expect(page.locator("#hookeGraph")).toBeVisible();
  await page.locator("#resetButton").click();
  await page.locator("#springConstantInput").fill(defaultConstant);
  await sim.closePanel();
  await sim.expectImage(initial);
});
