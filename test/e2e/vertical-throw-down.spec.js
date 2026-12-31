import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/vertical-throw-down/";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style:
      "button, bicpema-settings-button, #graphPanel { visibility: hidden !important; }"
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

test("再生中はボールが動き、一時停止で止まる", async ({ page }) => {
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

test("再生するとv-tグラフとy-tグラフが描画され、リセットで消える", async ({
  page
}) => {
  const vt = page.locator("#vtCanvas");
  const yt = page.locator("#ytCanvas");
  const vtInitial = await vt.screenshot();
  const ytInitial = await yt.screenshot();

  await page.locator("#playPauseButton").click();
  await expect
    .poll(async () => (await vt.screenshot()).equals(vtInitial))
    .toBe(false);
  await expect
    .poll(async () => (await yt.screenshot()).equals(ytInitial))
    .toBe(false);

  await page.locator("#resetButton").click();
  await expect
    .poll(async () => (await vt.screenshot()).equals(vtInitial))
    .toBe(true);
  await expect
    .poll(async () => (await yt.screenshot()).equals(ytInitial))
    .toBe(true);
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("ボールの高さを変更すると描画が変わる", async ({ page }) => {
  const before = await captureCanvas(page);

  await fillSetting(page, "#heightInput", "80");

  await expectCanvasChanged(page, before);
});

test("初速度を変更すると描画が変わる", async ({ page }) => {
  const before = await captureCanvas(page);

  await fillSetting(page, "#initialVelocityInput", "30");

  await expectCanvasChanged(page, before);
});

test("範囲外の高さは下限・上限に補正される", async ({ page }) => {
  await page.locator("#toggleModal").click();
  const input = page.locator("#heightInput");

  await input.fill("999");
  await input.blur();
  await expect(input).toHaveValue("100");

  await input.fill("0");
  await input.blur();
  await expect(input).toHaveValue("10");
});

test("範囲外の初速度は下限・上限に補正される", async ({ page }) => {
  await page.locator("#toggleModal").click();
  const input = page.locator("#initialVelocityInput");

  await input.fill("999");
  await input.blur();
  await expect(input).toHaveValue("30");

  await input.fill("0");
  await input.blur();
  await expect(input).toHaveValue("1");
});

/**
 * 入力欄の値を全選択して、1文字ずつ入力する。
 * @param {import("@playwright/test").Locator} input - 入力欄
 * @param {string} text - 入力する文字列
 */
async function typeValue(input, text) {
  await input.press("ControlOrMeta+a");
  await input.press("Backspace");
  await input.pressSequentially(text);
  await input.blur();
}

test("数値を1文字ずつ入力できる", async ({ page }) => {
  await page.locator("#toggleModal").click();
  await typeValue(page.locator("#heightInput"), "25");
  await expect(page.locator("#heightInput")).toHaveValue("25");
  await typeValue(page.locator("#initialVelocityInput"), "12");
  await expect(page.locator("#initialVelocityInput")).toHaveValue("12");
});
