import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("接触させて温度を変化させ、接触前に戻せる", async ({ page }) => {
  const sim = await openSimulation(page, "visualization-of-heat-transfer");

  await sim.expectMoving();
  await page.locator("#contactYes").check();
  await sim.expectMoving();
  await page.setViewportSize({ width: 800, height: 600 });
  await expect(page.locator("#contactYes")).toBeChecked();
  await sim.expectMoving();
  await page.locator("#contactNo").check();
  await sim.expectMoving();
});
