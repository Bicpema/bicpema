import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("波の設定と表示、観測点の移動、開始・一時停止・再開・リセットを操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "wave-superposition");

  // 数値とグラフは、設定ボタンや再生操作ボタンと重ならない
  /** 要素の表示領域 */
  const boxOf = async (/** @type {string} */ selector) => {
    const box = await page.locator(selector).boundingBox();
    if (!box) throw new Error(`要素が表示されていません: ${selector}`);
    return box;
  };
  const contents = await Promise.all(
    ["#observerPanel dl", "#displacementGraph"].map(boxOf)
  );
  const buttons = await Promise.all(
    ["#toggleModal", "#resetButton", "#playPauseButton"].map(boxOf)
  );
  for (const a of contents) {
    for (const b of buttons) {
      const isApart =
        a.x + a.width <= b.x ||
        b.x + b.width <= a.x ||
        a.y + a.height <= b.y ||
        b.y + b.height <= a.y;
      expect(isApart).toBe(true);
    }
  }

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await page.locator("#playPauseButton").click();
  await expect(page.locator("#wave1Value")).not.toHaveText("0.00", {
    timeout: 15_000
  });
  await page.locator("#playPauseButton").click();

  await sim.expectChange(() => page.locator("#viewWave1").check());
  await sim.expectChange(() => page.locator("#viewWave2").check());
  await sim.expectChange(() => page.locator("#viewSum").check());

  const pathDifference = page.locator("#pathDifferenceValue");
  const before = await pathDifference.textContent();
  await sim.expectChange(() => sim.drag([360, 141], [300, 200]));
  await expect(pathDifference).not.toHaveText(before ?? "");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#amplitude1Input").fill("0.5"));
  await sim.expectChange(() => page.locator("#amplitude2Input").fill("2"));
  await sim.expectChange(() => page.locator("#wavelengthInput").fill("5"));
  await sim.expectChange(() => page.locator("#frequencyInput").fill("0.8"));
  await sim.expectChange(() => page.locator("#separationInput").fill("30"));
  await expect(page.locator("#separationDisplay")).toHaveText("30 cm");
  await sim.closePanel();

  await sim.expectChange(() => sim.touchDrag([300, 200], [400, 400]));
  await sim.expectResizable();
});
