import { openSimulation, test } from "./helpers/flow.js";

test("音源の速さの設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "doppler", {
    open: "#settingsButton"
  });

  await sim.openPanel();
  await page.locator("#speedInput").fill("500");
  await sim.closePanel();

  await sim.expectPlayback({ start: "#startButton", stop: "#stopButton" });

  await sim.expectResizable();
});
