import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("端の種類の変更から、波の開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "wave-reflection");

  await sim.expectChange(() => page.locator("#modeBtn").click());
  await expect(page.locator("#modeBtn")).toHaveText("固定端");

  await sim.expectPlayback({ labels: ["開始", "一時停止", "開始"] });

  // 停止中に画面サイズを変えて戻しても、同じ波形になる
  await page.locator("#playPauseButton").click();
  await sim.expectMoving();
  await page.locator("#playPauseButton").click();
  const stopped = await sim.stable();
  await sim.expectResizable();
  await sim.expectImage(stopped);
});
