import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/standing-wave/";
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
  await expect(moveButton).toHaveText("一時停止");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await moveButton.click();
  await expect(moveButton).toHaveText("開始");
  await page.waitForTimeout(100);
  const stopped = await readCanvas(page);
  await page.waitForTimeout(300);
  expect(await readCanvas(page)).toBe(stopped);

  await page.locator("#resetButton").click();
  await expect(moveButton).toHaveText("開始");
  await expect.poll(() => readCanvas(page)).toBe(initial);
});

test("停止中に画面サイズを変えて戻しても、同じ波形になる", async ({
  page
}, testInfo) => {
  test.fixme(
    testInfo.project.name === "mobile",
    "画面サイズを戻すとcanvasが画面より大きくなる（#1239）"
  );
  const moveButton = page.locator("#playPauseButton");
  const initial = await readCanvas(page);
  await moveButton.click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);
  await moveButton.click();
  await page.waitForTimeout(300);
  const stopped = await readCanvas(page);
  const size = page.viewportSize() ?? { width: 1280, height: 720 };

  await page.setViewportSize({ width: 800, height: 600 });
  await expect.poll(() => readCanvas(page)).not.toBe(stopped);
  await page.setViewportSize(size);

  await expect.poll(() => readCanvas(page)).toBe(stopped);
});
