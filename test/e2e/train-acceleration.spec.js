import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("電車の開始・加速度の変更・一時停止・再開・リセットを操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "train-acceleration");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#accelerationInput").fill("-3"));
  await expect(page.locator("#accelerationValue")).toHaveText("-3.0");
  await page.locator("#accelerationInput").fill("2");
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
