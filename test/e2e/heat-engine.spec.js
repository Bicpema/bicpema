import { test, expect } from "@playwright/test";
import { stableCanvasImage } from "./helpers/canvas.js";

const PATH = "/vite/simulations/heat-engine/";
// p5.jsが生成するメインキャンバスのid
const CANVAS = "#defaultCanvas0";

/**
 * キャンバスの描画内容を取得する。重なっているDOM要素の影響を受けないようにする。
 * @param {import("@playwright/test").Page} page
 */
const canvasImage = (page) =>
  page
    .locator(CANVAS)
    .evaluate((canvas) =>
      /** @type {HTMLCanvasElement} */ (canvas).toDataURL()
    );

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("一時停止/再開ボタンの操作でサイクルの停止と再開が切り替わる", async ({
  page
}) => {
  const playButton = page.locator("#playPauseButton");
  await expect(playButton).toHaveText("一時停止");

  await playButton.click();
  await expect(playButton).toHaveText("再開");
  const paused = await stableCanvasImage(page, () => canvasImage(page));
  await page.waitForTimeout(500);
  expect(await canvasImage(page)).toBe(paused);

  await playButton.click();
  await expect(playButton).toHaveText("一時停止");
  await expect.poll(() => canvasImage(page)).not.toBe(paused);
});

test("一時停止中のリセット操作で初期状態から再生される", async ({ page }) => {
  const playButton = page.locator("#playPauseButton");
  // サイクルを進めてから一時停止する
  await page.waitForTimeout(1000);
  await playButton.click();
  const paused = await stableCanvasImage(page, () => canvasImage(page));

  await page.locator("#resetButton").click();

  await expect(playButton).toHaveText("一時停止");
  await expect.poll(() => canvasImage(page)).not.toBe(paused);
});
