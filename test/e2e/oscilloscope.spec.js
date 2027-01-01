import { openSimulation, test } from "./helpers/flow.js";

test("音の入力の開始・一時停止・再開と、表示モードの切り替えができる", async ({
  page
}) => {
  // マイクの代わりに、一定の高さの音を入力する
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const destination = context.createMediaStreamDestination();
      oscillator.connect(destination);
      oscillator.start();
      await context.resume();
      return destination.stream;
    };
  });
  const sim = await openSimulation(page, "oscilloscope", {
    panel: "#simulationSettingModal",
    open: ".js-settings-modal-open"
  });

  await sim.expectChange(() => page.locator("#startButton").click());
  await sim.expectMoving();
  await page.locator("#stopButton").click();

  await sim.openPanel();
  await sim.expectChange(() =>
    page.locator("#modeSelect").selectOption("spectrum")
  );
  await sim.closePanel();
  await sim.expectChange(() => page.locator("#restartButton").click());
});
