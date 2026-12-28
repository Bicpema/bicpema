import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/first-law-of-thermodynamics/";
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
  // 分子を静止させ、設定による変化だけが描画に現れるようにする
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("加えた熱量を変更すると表示が変わり、リセットで初期状態に戻る", async ({
  page
}) => {
  const initial = await canvasImage(page);

  await page.locator("#toggleModal").click();
  await page.locator("#q3").check();
  await page.locator("#settingsModal .js-modal-close").click();
  await expect.poll(() => canvasImage(page)).not.toBe(initial);

  await page.locator("#resetButton").click();
  await expect(page.locator("#q0")).toBeChecked();
  // ピストンは徐々に初期位置へ戻るため、描画が一致するまで待つ
  await expect.poll(() => canvasImage(page), { timeout: 15_000 }).toBe(initial);
});
