import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("本の追加と削除、力の表示の切り替え、リセットを操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "action-reaction");

  await page.waitForLoadState("networkidle");
  const initial = await sim.stable();
  await sim.expectChange(() => sim.drag([912, 185], [395, 250]));
  await sim.stable();
  await page.locator("#resetButton").click();
  await sim.expectImage(initial);

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#showGravityCheckBox").uncheck());
  await sim.expectChange(() => page.locator("#gravityInput").fill("15"));
  await expect(page.locator("#gravityDisplay")).toHaveText("15.0");
  await sim.closePanel();
  await sim.expectChange(() => sim.drag([295, 373], [912, 385]));

  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("一時停止");
  await button.click();
  await expect(button).toHaveText("再開");
  await button.click();
  await expect(button).toHaveText("一時停止");

  // p5.js v1では、一度タッチするとmousePressedが呼ばれなくなるため、最後に操作する
  await page.locator("#resetButton").click();
  await sim.expectChange(() => sim.touchDrag([912, 185], [395, 250]));
});
