import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("レンズと物体の種類、位置、焦点距離を変えられる", async ({ page }) => {
  const sim = await openSimulation(page, "lens");

  const sliders = page.locator('input[type="range"]');
  const selects = page.locator("select");
  await expect(sliders).toHaveCount(3);
  for (const [index, ratio] of [
    [0, 0.5],
    [1, 0.5],
    [2, 0.8]
  ]) {
    const slider = sliders.nth(index);
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に操作する
    const max = Number(await slider.getAttribute("max"));
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に操作する
    await sim.expectChange(() => slider.fill(String(Math.round(max * ratio))));
  }

  const convex = await sim.stable();
  for (const lens of [
    "凹レンズ",
    "半分の凸レンズ",
    "縞々のスリットの凸レンズ"
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に操作する
    await sim.expectChange(() => selects.nth(0).selectOption(lens));
  }
  await selects.nth(0).selectOption("凸レンズ");
  await sim.expectImage(convex);
  await sim.expectChange(() => selects.nth(1).selectOption("LED"));
  await sim.expectChange(() => selects.nth(1).selectOption("ろうそく"));
});
