import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("川と船の速さの設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "velocity-composition");

  await page.waitForLoadState("networkidle");
  await sim.openPanel();
  // 川の流れは停止中も動くため、流れを止めて船の動きだけを比べる
  await page.locator("#riverSpeedInput").fill("0");
  await page.locator("#boatSpeedInput").fill("2.5");
  await expect(page.locator("#boatSpeedValue")).toHaveText("2.5 m/s ← 下流");
  await sim.closePanel();
  await page.locator("#resetButton").click();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });
});
