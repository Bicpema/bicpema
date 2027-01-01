import { openSimulation, test } from "./helpers/flow.js";

test("斜面の角度と記録間隔の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "slope-cart-motion");

  await sim.expectChange(async () => {
    await sim.openPanel();
    await page.locator("#angleInput").fill("10");
    await page.locator("#intervalInput").selectOption("0.2");
    await sim.closePanel();
  });

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
