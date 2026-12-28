import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/specific-heat-and-heat-capacity/";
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

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

const settings = [
  { label: "物質Aの種類", id: "#materialSelectA", value: "2" },
  { label: "物質Aの質量", id: "#massSelectA", value: "0" },
  { label: "物質Bの種類", id: "#materialSelectB", value: "4" },
  { label: "物質Bの質量", id: "#massSelectB", value: "1" }
];

for (const { label, id, value } of settings) {
  test(`${label}を変更すると表示が変わる`, async ({ page }) => {
    const initial = await canvasImage(page);

    await page.locator("#toggleModal").click();
    await page.locator(id).selectOption(value);

    await expect.poll(() => canvasImage(page)).not.toBe(initial);
  });
}
