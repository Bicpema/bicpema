import { openSimulation, test } from "./helpers/flow.js";

test("初速度の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "vertical-throw-up");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#velocityInput").fill("50"));
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
