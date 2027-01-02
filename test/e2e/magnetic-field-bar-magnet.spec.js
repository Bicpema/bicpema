import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("棒磁石の配置と設定、方位磁針の移動、リセットを操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "magnetic-field-bar-magnet");
  const initial = await sim.stable();

  await sim.expectChange(() => page.locator("#addMagnetButton").click());
  await sim.expectChange(() => sim.drag([500, 280], [520, 400]));
  await sim.expectChange(() => sim.drag([634, 400], [520, 250]));
  await expect(page.locator("#angleDisplay")).toHaveText("90");
  await sim.expectChange(() => sim.drag([620, 120], [700, 300]));
  await sim.expectChange(() => page.locator("#flipMagnetButton").click());
  await expect(page.locator("#angleDisplay")).toHaveText("270");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#strengthInput").fill("5"));
  await sim.expectChange(() => page.locator("#angleInput").fill("45"));
  await sim.expectChange(() =>
    page.locator("#showFieldLinesCheckBox").uncheck()
  );
  await sim.expectChange(() => page.locator("#showFieldLinesCheckBox").check());
  await sim.closePanel();

  await sim.expectChange(() => page.locator("#removeMagnetButton").click());
  await expect(page.locator("#removeMagnetButton")).toBeDisabled();
  await page.locator("#resetButton").click();
  await sim.expectImage(initial);

  await sim.expectChange(() => sim.touchDrag([500, 280], [350, 350]));
  await sim.expectResizable();
});
