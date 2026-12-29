import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/visualization-of-heat-transfer/";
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
  // 分子の揺れを止め、温度の変化だけが描画に現れるようにする
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("接触させると温度が変化し、接触前に戻すと初期状態になる", async ({
  page
}) => {
  const initial = await canvasImage(page);

  await page.locator("#contactYes").check();
  await expect.poll(() => canvasImage(page)).not.toBe(initial);
  const contacted = await canvasImage(page);
  await expect.poll(() => canvasImage(page)).not.toBe(contacted);

  await page.locator("#contactNo").check();
  await expect.poll(() => canvasImage(page)).toBe(initial);
});

test("接触中に画面サイズを変更しても、温度は初期値に戻らない", async ({
  page
}) => {
  const initial = await canvasImage(page);
  await page.locator("#contactYes").check();
  await expect.poll(() => canvasImage(page)).not.toBe(initial);
  const size = page.viewportSize() ?? { width: 1280, height: 720 };

  await page.setViewportSize({ width: 800, height: 600 });
  await page.setViewportSize(size);

  await expect(page.locator("#contactYes")).toBeChecked();
  await expect.poll(() => canvasImage(page)).not.toBe(initial);
});
