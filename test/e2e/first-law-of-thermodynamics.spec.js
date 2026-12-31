import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("加える熱量の選択とリセットを操作できる", async ({ page }) => {
  // 分子を静止させ、設定による変化だけが描画に現れるようにする
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  const sim = await openSimulation(page, "first-law-of-thermodynamics");

  const initial = await sim.stable();
  await sim.openPanel();
  await sim.expectChange(() => page.locator("#q3").check());
  await sim.closePanel();

  await page.locator("#resetButton").click();
  await expect(page.locator("#q0")).toBeChecked();
  // ピストンは、徐々に初期位置へ戻る
  await sim.expectImage(initial);
});
