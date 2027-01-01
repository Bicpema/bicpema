import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("おもりの重さの変更、リングと固定点のドラッグ、リセットを操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "three-force-equilibrium");

  const initial = await sim.stable();
  await sim.expectChange(() => sim.drag([265, 310], [325, 280]));
  await sim.expectChange(() => sim.drag([115, 90], [60, 120]));
  await sim.expectChange(() => sim.touchDrag([325, 280], [265, 310]));
  await sim.openPanel();
  await sim.expectChange(() => page.locator("#weightInput").fill("40"));
  await expect(page.locator("#weightDisplay")).toHaveText("40");
  await page.locator("#resetButton").click();
  await expect(page.locator("#weightDisplay")).toHaveText("20");
  await sim.closePanel();
  await sim.expectImage(initial);
});
