import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/slope-cart-motion/";
const CANVAS = "#defaultCanvas0";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style: "button, bicpema-settings-button { visibility: hidden !important; }"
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

test("再生中は台車が動き、一時停止で止まる", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("▶ 開始");
  const initial = await captureCanvas(page);

  await button.click();
  await expect(button).toHaveText("⏸ 一時停止");
  await expectCanvasChanged(page, initial);

  await button.click();
  await expect(button).toHaveText("▶ 再開");
  await expectCanvasStill(page);
});

test("リセットで描画が初期状態に戻る", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  const initial = await captureCanvas(page);
  await button.click();
  await expectCanvasChanged(page, initial);

  await page.locator("#resetButton").click();

  await expect(button).toHaveText("▶ 開始");
  await expectCanvasRestored(page, initial);
});

test("台車が斜面の下端に着くと停止する", async ({ page }) => {
  const button = page.locator("#playPauseButton");

  await button.click();
  await expect(button).toHaveText("⏸ 一時停止");

  // 20°の斜面（長さ1.1m）を下る時間は1秒未満
  await expect(button).toHaveText("▶ 開始");
  await expectCanvasStill(page);
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("斜面の角度を変更すると描画が変わる", async ({ page }) => {
  const before = await captureCanvas(page);

  await fillSetting(page, "#angleInput", "5");

  await expectCanvasChanged(page, before);
});

test("記録間隔を変更すると描画が変わる", async ({ page }) => {
  const before = await captureCanvas(page);

  await page.locator("#toggleModal").click();
  await page.locator("#intervalInput").selectOption("0.2");
  await page.locator("#settingsModal .js-modal-close").click();

  await expectCanvasChanged(page, before);
});

/**
 * 経過時間と記録テープを除いた、台車が描かれる範囲の描画内容を取得する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @returns {Promise<string>} data URL
 */
function readCartArea(page) {
  return page.locator(CANVAS).evaluate((element) => {
    const canvas = /** @type {HTMLCanvasElement} */ (element);
    const cropped = document.createElement("canvas");
    cropped.width = canvas.width;
    cropped.height = Math.round(canvas.height * 0.14);
    cropped
      .getContext("2d")
      ?.drawImage(canvas, 0, -Math.round(canvas.height * 0.56));
    return cropped.toDataURL();
  });
}

test("角度0°では再生しても台車が動かない", async ({ page }) => {
  await fillSetting(page, "#angleInput", "0");
  await page.locator("#playPauseButton").click();
  await page.waitForTimeout(500);
  const initial = await readCartArea(page);
  await page.waitForTimeout(1000);

  expect(await readCartArea(page)).toBe(initial);
});

for (const [input, expected] of [
  ["31", "30"],
  ["-5", "0"],
  ["", "0"],
  ["12.7", "12"]
]) {
  test(`角度の入力「${input}」は確定時に${expected}へ補正する`, async ({
    page
  }) => {
    await page.locator("#toggleModal").click();
    const angle = page.locator("#angleInput");
    await angle.fill(input);
    await angle.blur();

    await expect(angle).toHaveValue(expected);
  });
}
