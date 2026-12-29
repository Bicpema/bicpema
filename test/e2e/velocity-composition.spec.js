import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/velocity-composition/";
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
 * 設定パネルを開いてスライダーに値を設定し、パネルを閉じる。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {string} selector - スライダーのセレクター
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
  await expect(button).toHaveText("▶ 開始");

  await button.click();
  await expect(button).toHaveText("⏸ 一時停止");

  await button.click();
  await expect(button).toHaveText("▶ 再開");

  await page.locator("#resetButton").click();
  await expect(button).toHaveText("▶ 開始");
});

test("再生中は船が動き、一時停止で止まり、リセットで戻る", async ({ page }) => {
  // 水の波紋は常に流れるため、川の速度を0にして船の動きだけを確認する
  await fillSetting(page, "#riverSpeedInput", "0");
  await expectCanvasStill(page);
  const initial = await captureCanvas(page);
  const button = page.locator("#playPauseButton");

  await button.click();
  await expectCanvasChanged(page, initial);

  await button.click();
  await expectCanvasStill(page);

  await page.locator("#resetButton").click();
  await expectCanvasRestored(page, initial);
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("川の速度のスライダーが表示に反映される", async ({ page }) => {
  await fillSetting(page, "#riverSpeedInput", "7.5");

  await expect(page.locator("#riverSpeedValue")).toHaveText("7.5");
});

test("船の速度のスライダーが向きとともに表示に反映される", async ({ page }) => {
  const value = page.locator("#boatSpeedValue");

  await fillSetting(page, "#boatSpeedInput", "-4");
  await expect(value).toHaveText("4.0 m/s → 上流");

  await fillSetting(page, "#boatSpeedInput", "0");
  await expect(value).toHaveText("0.0 m/s（停止）");

  await fillSetting(page, "#boatSpeedInput", "2.5");
  await expect(value).toHaveText("2.5 m/s ← 下流");
});

/**
 * 船体の色の画素を調べ、船の左端の位置を返す。川の流れは動き続けるため、船の位置だけを比べる。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @returns {Promise<number>} 船の左端のx座標（画素）
 */
function readBoatX(page) {
  return page.locator("#defaultCanvas0").evaluate((element) => {
    const canvas = /** @type {HTMLCanvasElement} */ (element);
    const context = canvas.getContext("2d");
    if (!context) return -1;
    // 船体の中ほど（高さの約29%）の1行を調べる
    const row = context.getImageData(
      0,
      Math.round(canvas.height * 0.29),
      canvas.width,
      1
    ).data;
    for (let x = 0; x < canvas.width; x++) {
      const [r, g, b] = row.slice(x * 4, x * 4 + 3);
      if (r < 100 && g < 110 && b < 130) return x;
    }
    return -1;
  });
}

test("船の速度が川の流れと逆向きで同じ大きさのとき、再生中でも船は動かない", async ({
  page
}) => {
  await fillSetting(page, "#riverSpeedInput", "3");
  await fillSetting(page, "#boatSpeedInput", "-3");
  await page.locator("#resetButton").click();
  const initial = await readBoatX(page);
  expect(initial).toBeGreaterThan(0);

  await page.locator("#playPauseButton").click();
  await page.waitForTimeout(1000);

  expect(await readBoatX(page)).toBe(initial);
});
