import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("巻数・位相・速さの設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "transformer");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#coil1MinusBtn").click());
  await sim.expectChange(() => page.locator("#coil2PlusBtn").click());
  await sim.expectChange(() => page.locator("#phaseOpposite").click());
  await page.locator("#speedFast").click();
  await sim.closePanel();

  await page.locator("#resetButton").click();
  await expect(page.locator("#phaseSame")).toBeChecked();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
