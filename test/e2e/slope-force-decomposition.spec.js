import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("質量と斜面の角度を変えられる", async ({ page }) => {
  const sim = await openSimulation(page, "slope-force-decomposition");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#massInput").fill("20"));
  await sim.expectChange(() => page.locator("#slopeAngleInput").fill("45"));
  await expect(page.locator("#massValue")).toHaveText("20 kg");
  await expect(page.locator("#slopeAngleValue")).toHaveText("45°");
  await sim.closePanel();

  await sim.expectResizable();
});
