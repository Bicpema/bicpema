import { openSimulation, test } from "./helpers/flow.js";

test("条件の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "projectile-motion");

  await sim.expectChange(() => page.locator("#heightInput1").fill("200"));
  await page.locator("#speedInput1").fill("60");
  await page.locator("#angleInput1").fill("80");
  await page.locator("#dragInput1").fill("1");

  await sim.expectPlayback({ start: "#startButton", stop: "#stopButton" });

  await sim.expectResizable();
});
