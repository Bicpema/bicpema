import { openSimulation, test } from "./helpers/flow.js";

test("ばねの設定から、振動の開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "spring", {
    panel: "#simulationSettingModal",
    open: ".js-settings-modal-open"
  });

  await sim.openPanel();
  await page.locator("#weightButton1").fill("3");
  await page.locator("#combiButton1").selectOption("2");
  await sim.closePanel();
  // 設定は、リセットしたときに反映される
  await page.locator("#resetButton").click();

  await sim.expectPlayback({ start: "#startButton", stop: "#stopButton" });

  await sim.expectResizable();
});
