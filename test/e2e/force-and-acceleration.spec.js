import { openSimulation, test } from "./helpers/flow.js";

test("質量の設定、台車のドラッグ、リセットを操作できる", async ({ page }) => {
  const sim = await openSimulation(page, "force-and-acceleration");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#massInput").fill("3"));
  await sim.closePanel();

  const initial = await sim.stable();
  await sim.expectChange(() => sim.drag([250, 450], [450, 450]));
  await page.locator("#resetButton").click();
  await page.locator("#clearMaxButton").click();
  await sim.expectImage(initial);
});
