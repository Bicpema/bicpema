import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("高さの設定から、落下の開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "free-fall");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#heightInput").fill("100"));
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await page.locator("#graphToggleButton").click();
  await expect(page.locator("#graph")).toBeVisible();
  await page.locator("#graphToggleButton").click();
  await expect(page.locator("#graph")).toBeHidden();

  await sim.expectResizable();
});
