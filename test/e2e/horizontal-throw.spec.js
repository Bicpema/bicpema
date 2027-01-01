import { openSimulation, test } from "./helpers/flow.js";

test("高さと初速度の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "horizontal-throw");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#heightInput").fill("80"));
  await sim.expectChange(() => page.locator("#velocityInput").fill("30"));
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
