import { openSimulation, test } from "./helpers/flow.js";

test("物質と原子の数の設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "half-life", {
    panel: "#simulationSettingModal",
    open: "#settingsButton"
  });

  await sim.openPanel();
  await page.locator("#mat8").check();
  await sim.expectChange(() => page.locator("#atomPlusBtn").click());
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "開始"] });
});
