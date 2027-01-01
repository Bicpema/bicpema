import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("速さの設定から、車の一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "uniform-linear-motion", {
    panel: "#simulationSettingModal",
    open: ".js-settings-modal-open"
  });

  await page.waitForLoadState("networkidle");
  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("一時停止");
  await sim.expectMoving();
  await button.click();
  await expect(button).toHaveText("再開");
  await sim.openPanel();
  await page.locator("#yellowCarSpeedInput").fill("10");
  await sim.expectChange(() => page.locator("#scaleCheckBox").click());
  await sim.closePanel();
  await button.click();
  await sim.expectMoving();
  await page.locator("#resetButton").click();
  await expect(button).toHaveText("一時停止");
  await sim.expectMoving();
});
