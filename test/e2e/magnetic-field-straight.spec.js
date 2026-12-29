import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/magnetic-field-straight/";
const CANVAS = "#defaultCanvas0";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style:
      "button, bicpema-settings-button, .info-panel { visibility: hidden !important; }"
  });
}

/**
 * 設定パネルを開いて電流の値を変更し、パネルを閉じる。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {string} current - 電流の値（A）
 */
async function setCurrent(page, current) {
  await page.locator("#toggleModal").click();
  await page.locator("#currentSlider").fill(current);
  await page.locator("#settingsModal .js-modal-close").click();
  await expect(page.locator("#settingsModal")).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("再生中は矢印が動き、一時停止で止まる", async ({ page }) => {
  const playPauseButton = page.locator("#playPauseButton");

  await playPauseButton.click();
  await expect(playPauseButton).toHaveText("⏸ 一時停止");
  const running = await captureCanvas(page);
  await expect
    .poll(async () => (await captureCanvas(page)).equals(running))
    .toBe(false);

  await playPauseButton.click();
  await expect(playPauseButton).toHaveText("▶ 再開");
  const paused = await captureCanvas(page);
  await page.waitForTimeout(300);
  expect((await captureCanvas(page)).equals(paused)).toBe(true);
});

test("電流の向きと大きさに応じて表示が変わる", async ({ page }) => {
  const direction = page.locator("#fieldDirectionValue");
  const strength = page.locator("#bValueDisplay");
  // 相対磁場強度は |I|/r（r=50）
  await expect(direction).toHaveText("反時計回り");
  await expect(strength).toHaveText("0.0200");
  const before = await captureCanvas(page);

  await setCurrent(page, "-4");
  await expect(page.locator("#currentLabel")).toHaveText("電流の強さ: -4.0 A");
  await expect(direction).toHaveText("時計回り");
  await expect(strength).toHaveText("0.0800");
  expect((await captureCanvas(page)).equals(before)).toBe(false);

  await setCurrent(page, "0");
  await expect(direction).toHaveText("なし（I=0）");
  await expect(strength).toHaveText("0.0000");
});

test("リセットで電流と表示が初期状態に戻る", async ({ page }) => {
  await setCurrent(page, "3");
  await page.locator("#playPauseButton").click();

  await page.locator("#resetButton").click();

  await expect(page.locator("#playPauseButton")).toHaveText("▶ 開始");
  await expect(page.locator("#currentSlider")).toHaveValue("1");
  await expect(page.locator("#bValueDisplay")).toHaveText("0.0200");
});

test("電流スライダーの最小値と最大値で、表示が変わる", async ({ page }) => {
  const readCanvas = () =>
    page
      .locator("#defaultCanvas0")
      .evaluate((element) =>
        /** @type {HTMLCanvasElement} */ (element).toDataURL()
      );
  const slider = page.locator('input[type="range"]').first();
  const min = (await slider.getAttribute("min")) ?? "";
  const max = (await slider.getAttribute("max")) ?? "";
  const initial = await readCanvas();
  await page.locator("#toggleModal").click();

  await slider.fill(min);
  await expect.poll(readCanvas).not.toBe(initial);
  const atMin = await readCanvas();
  await slider.fill(max);

  await expect.poll(readCanvas).not.toBe(atMin);
});
