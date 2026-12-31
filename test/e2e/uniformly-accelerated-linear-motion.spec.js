import { openSimulation, test } from "./helpers/flow.js";

test("初速度と加速度の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "uniformly-accelerated-linear-motion");

  await sim.expectChange(async () => {
    await sim.openPanel();
    await page.locator("#initialVelocityInput").fill("10");
    await page.locator("#accelerationInput").fill("1");
    await sim.closePanel();
    await page.locator("#resetButton").click();
  });

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
