import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/uniformly-accelerated-linear-motion/";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style:
      "button, bicpema-settings-button, #graph { visibility: hidden !important; }"
  });
}

/**
 * キャンバスの描画が指定の画像から変化するまで待つ。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {Buffer} image - 比較元の画像
 */
async function expectCanvasChanged(page, image) {
  await expect
    .poll(async () => (await captureCanvas(page)).equals(image))
    .toBe(false);
}

/**
 * キャンバスの描画が指定の画像に戻るまで待つ。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {Buffer} image - 比較元の画像
 */
async function expectCanvasRestored(page, image) {
  await expect
    .poll(async () => (await captureCanvas(page)).equals(image))
    .toBe(true);
}

/**
 * 時間を空けて撮影し、キャンバスの描画が止まっていることを確認する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function expectCanvasStill(page) {
  // 一時停止の直後は描画が1フレーム残るため、少し待ってから撮影する
  await page.waitForTimeout(200);
  const image = await captureCanvas(page);
  await page.waitForTimeout(300);
  expect((await captureCanvas(page)).equals(image)).toBe(true);
}

/**
 * 設定パネルを開いて入力欄に値を設定し、パネルを閉じる。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {string} selector - 入力欄のセレクター
 * @param {string} value - 設定する値
 */
async function fillSetting(page, selector, value) {
  await page.locator("#toggleModal").click();
  await page.locator(selector).fill(value);
  await page.locator("#settingsModal .js-modal-close").click();
  await expect(page.locator("#settingsModal")).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
  await page.waitForLoadState("networkidle");
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("再生中は車が動き、一時停止で止まる", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("開始");
  const initial = await captureCanvas(page);

  await button.click();
  await expect(button).toHaveText("一時停止");
  await expectCanvasChanged(page, initial);

  await button.click();
  await expect(button).toHaveText("再開");
  await expectCanvasStill(page);
});

test("リセットで描画が初期状態に戻る", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  const initial = await captureCanvas(page);
  await button.click();
  await expectCanvasChanged(page, initial);

  await page.locator("#resetButton").click();

  await expect(button).toHaveText("開始");
  await expectCanvasRestored(page, initial);
});

test("再生するとグラフが描画される", async ({ page }) => {
  const graph = page.locator("#graphCanvas");
  const initial = await graph.screenshot();

  await page.locator("#playPauseButton").click();

  await expect
    .poll(async () => (await graph.screenshot()).equals(initial))
    .toBe(false);
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("初速度を変更してリセットすると描画に反映される", async ({ page }) => {
  const before = await captureCanvas(page);

  await fillSetting(page, "#initialVelocityInput", "10");
  await page.locator("#resetButton").click();

  await expectCanvasChanged(page, before);
});

test("加速度を変更してリセットすると描画に反映される", async ({ page }) => {
  const before = await captureCanvas(page);

  await fillSetting(page, "#accelerationInput", "8");
  await page.locator("#resetButton").click();

  await expectCanvasChanged(page, before);
});

test("等時間マーカーの表示を切り替えられる", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  await button.click();
  // 最初のマーカーが記録される時間（1秒）より長く走らせる
  await page.waitForTimeout(1500);
  await button.click();
  await expectCanvasStill(page);
  const shown = await captureCanvas(page);

  await page.locator("#toggleModal").click();
  await page.locator("#showMarkersCheckBox").uncheck();
  await page.locator("#settingsModal .js-modal-close").click();

  await expectCanvasChanged(page, shown);
});

test("範囲外や空欄の入力は、リセット時に範囲内へ補正される", async ({
  page
}) => {
  await page.locator("#toggleModal").click();
  await page.locator("#initialVelocityInput").fill("");
  await page.locator("#accelerationInput").fill("99");
  await page.locator("#settingsModal .js-modal-close").click();
  await page.locator("#resetButton").click();

  await expect(page.locator("#initialVelocityInput")).toHaveValue("0");
  await expect(page.locator("#accelerationInput")).toHaveValue("10");
});
