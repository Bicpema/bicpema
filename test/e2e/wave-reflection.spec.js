import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/wave-reflection/";
const CANVAS = "#defaultCanvas0";

/**
 * キャンバスの描画内容を取得する。重なっているボタンの表示変化を含めないため、
 * スクリーンショットではなくcanvasの画素データを使う。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @returns {Promise<string>} data URL
 */
function readCanvas(page) {
  return page
    .locator(CANVAS)
    .evaluate((element) =>
      /** @type {HTMLCanvasElement} */ (element).toDataURL()
    );
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("開始で波が進み、一時停止で止まり、リセットで初期状態に戻る", async ({
  page
}) => {
  const moveButton = page.locator("#playPauseButton");
  const initial = await readCanvas(page);

  await moveButton.click();
  await expect(moveButton).toHaveText("⏸ 一時停止");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await moveButton.click();
  await expect(moveButton).toHaveText("▶ 開始");
  await page.waitForTimeout(100);
  const stopped = await readCanvas(page);
  await page.waitForTimeout(300);
  expect(await readCanvas(page)).toBe(stopped);

  await page.locator("#resetButton").click();
  await expect(moveButton).toHaveText("▶ 開始");
  await expect.poll(() => readCanvas(page)).toBe(initial);
});

test("自由端と固定端を切り替えられる", async ({ page }) => {
  const modeButton = page.locator("#modeBtn");
  const initial = await readCanvas(page);
  await expect(modeButton).toHaveText("自由端");

  await modeButton.click();
  await expect(modeButton).toHaveText("固定端");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await modeButton.click();
  await expect(modeButton).toHaveText("自由端");
  await expect.poll(() => readCanvas(page)).toBe(initial);
});
