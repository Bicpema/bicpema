import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("条件と表示パターンの変更から、開始・一時停止・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "normal-force");

  const inputs = page.locator('input[type="number"]');
  await sim.expectChange(() => inputs.nth(0).fill("15"));
  await sim.expectChange(() => inputs.nth(1).fill("5"));
  await sim.expectChange(() => inputs.nth(2).fill("5"));
  await sim.expectChange(() =>
    page.getByRole("button", { name: "2", exact: true }).click()
  );
  await sim.expectChange(() =>
    page.getByRole("button", { name: "3", exact: true }).click()
  );

  // リセットすると、表示パターンは1に戻る
  await page.getByRole("button", { name: "1", exact: true }).click();
  const initial = await sim.stable();
  await sim.expectChange(() => page.locator("#startButton").click());
  await expect(page.locator("#startButton")).toBeHidden();
  await page.locator("#stopButton").click();
  await expect(page.locator("#startButton")).toBeVisible();
  await sim.stable();
  await page.locator("#resetButton").click();
  await sim.expectImage(initial);
});
