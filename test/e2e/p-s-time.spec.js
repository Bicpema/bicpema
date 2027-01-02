import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("震源距離と波の速さの設定から、再生・リセットとグラフの表示まで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "p-s-time");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#distanceAInput").fill("80"));
  await page.locator("#pSpeedInput").fill("6");
  await page.locator("#sSpeedInput").fill("4");
  await page.locator("#playbackRateSelect").selectOption("10");
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await page.locator("#graphToggleButton").click();
  await expect(page.locator("#graph")).toBeVisible();
  await page.locator("#graphToggleButton").click();
  await expect(page.locator("#graph")).toBeHidden();

  await sim.expectResizable();
});
