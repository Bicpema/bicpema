import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("密度の設定、円柱のドラッグ、リセットを操作できる", async ({ page }) => {
  const sim = await openSimulation(page, "archimedes-principle", {
    panel: "#simulationSettingModal",
    open: "#settingsButton"
  });

  await page.waitForLoadState("networkidle");
  const initial = await sim.stable();
  await sim.expectChange(() => sim.drag([500, 225], [500, 345]));
  await page.locator("#resetButton").click();
  await sim.expectImage(initial);

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#densitySlider").fill("0.5"));
  await expect(page.locator("#submergedRatioLabel")).toHaveText(
    "水中体積比: 50%"
  );
  await sim.closePanel();

  await page.locator("#resetButton").click();
  await expect(page.locator("#densitySlider")).toHaveValue("0.5");
});
