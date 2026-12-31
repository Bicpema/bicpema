import { openSimulation, test } from "./helpers/flow.js";

test("高さと初速度の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "vertical-throw-down");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#heightInput").fill("100"));
  await sim.expectChange(() => page.locator("#initialVelocityInput").fill("1"));
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
