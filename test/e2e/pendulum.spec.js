import { openSimulation, test } from "./helpers/flow.js";

test("振り子の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "pendulum", {
    panel: "#simulationSettingModal",
    open: ".js-settings-modal-open"
  });

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#leftAngleInput").fill("40"));
  await sim.expectChange(() => page.locator("#rightLengthInput").fill("5"));
  await sim.closePanel();
  await sim.expectChange(() => page.locator("#gridButton").click());

  // リセットすると設定も初期値に戻るため、戻してから再生する
  await page.locator("#resetButton").click();
  await sim.expectPlayback({ start: "#startButton", stop: "#stopButton" });

  await sim.expectResizable();
});
