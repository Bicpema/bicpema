import { expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";
import { openSimulation, test } from "./helpers/flow.js";

test("波とブロックの設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "wave-dissipating-block");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#amplitudeInput").fill("1"));
  await sim.expectChange(() => page.locator("#wavelengthInput").fill("30"));
  await expect(page.locator("#wavelengthDisplay")).toHaveText("30 m");
  const loss = await page.locator("#blockLoss").innerText();
  await sim.expectChange(() => page.locator("#blockWidthInput").fill("5"));
  await expect(page.locator("#blockLoss")).not.toHaveText(loss);
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  // 断面図・グラフ・注記は、再生操作ボタンと重ならない
  const [reset, play, ...contents] = await Promise.all(
    [
      "#resetButton",
      "#playPauseButton",
      CANVAS,
      "#energyGraph",
      "#modelNote"
    ].map((selector) => page.locator(selector).boundingBox())
  );
  for (const content of contents) {
    if (!reset || !play || !content) {
      throw new Error("要素が表示されていません");
    }
    expect(content.height).toBeGreaterThan(0);
    const isAbove = content.y + content.height <= reset.y + 1;
    const isRight = content.x >= play.x + play.width;
    expect(isAbove || isRight).toBe(true);
  }

  await sim.expectResizable();
});
