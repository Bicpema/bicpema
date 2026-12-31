import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/cart-work-ruler/";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style:
      "button, bicpema-settings-button, #infoPanel { visibility: hidden !important; }"
  });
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

test("開始/一時停止/再開ボタンの表示が切り替わる", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("開始");

  await button.click();
  await expect(button).toHaveText("一時停止");

  await button.click();
  await expect(button).toHaveText("再開");
  await expectCanvasStill(page);
});

test("台車が静止すると仕事が初期運動エネルギーと等しくなり、リセットで戻る", async ({
  page
}) => {
  const button = page.locator("#playPauseButton");
  const initial = await captureCanvas(page);
  await button.click();

  // 初期値は m=0.5kg、v0=2.0m/s、F=5N。W = mv0²/2 = 1J、d = W/F = 0.2m
  await expect(button).toHaveText("終了");
  await expect(button).toBeDisabled();
  await expect(page.locator("#info-ke0")).toHaveText("1.000");
  await expect(page.locator("#info-W")).toHaveText("1.000");
  await expect(page.locator("#info-d")).toHaveText("0.200");
  await expect(page.locator("#status-stopped")).toBeVisible();

  await page.locator("#resetButton").click();

  await expect(button).toHaveText("開始");
  await expect(button).toBeEnabled();
  await expect(page.locator("#info-d")).toHaveText("0.000");
  await expectCanvasRestored(page, initial);
});

test("めり込み距離がものさしの長さに達すると臨界の表示になる", async ({
  page
}) => {
  await fillSetting(page, "#massInput", "2");
  await fillSetting(page, "#velocityInput", "3");
  await fillSetting(page, "#forceInput", "1");
  await page.locator("#resetButton").click();

  await page.locator("#playPauseButton").click();

  // d = mv0²/(2F) = 9m となり、ものさしの外側の長さ0.55mを超える
  await expect(page.locator("#status-critical")).toBeVisible();
  await expect(page.locator("#info-d")).toHaveText("0.550");
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("設定の変更はリセット後に情報パネルへ反映される", async ({ page }) => {
  await fillSetting(page, "#massInput", "1.5");
  await fillSetting(page, "#velocityInput", "3");
  await fillSetting(page, "#forceInput", "10");

  await page.locator("#resetButton").click();

  await expect(page.locator("#info-mass")).toHaveText("1.5");
  await expect(page.locator("#info-v0")).toHaveText("3.0");
  await expect(page.locator("#info-F")).toHaveText("10");
  await expect(page.locator("#info-ke0")).toHaveText("6.750");
});

test("空欄や範囲外の入力は、リセット時に範囲内へ補正される", async ({
  page
}) => {
  await fillSetting(page, "#massInput", "");
  await fillSetting(page, "#velocityInput", "99");
  await fillSetting(page, "#forceInput", "0");
  await page.locator("#resetButton").click();

  await expect(page.locator("#info-mass")).toHaveText("0.1");
  await expect(page.locator("#info-v0")).toHaveText("3.0");
  await expect(page.locator("#info-F")).toHaveText("1");
});
