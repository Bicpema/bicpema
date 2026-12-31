import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/wave-machine/";

/**
 * キャンバスの描画内容を取得する。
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

/**
 * キャンバスの画面上の位置と大きさを取得する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function getCanvasBox(page) {
  const box = await page.locator(CANVAS).boundingBox();
  if (!box) throw new Error("キャンバスが表示されていません");
  return box;
}

/**
 * キャンバス左側の赤いボタンを短時間押して、波を発生させる。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function pressRedButton(page) {
  const box = await getCanvasBox(page);
  // ボタンの中心は、左端から100px・上下中央から50px下
  await page.mouse.move(box.x + 100, box.y + box.height / 2 + 50);
  await page.mouse.down();
  await page.waitForTimeout(100);
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("赤いボタンを押すと波が発生する", async ({ page }) => {
  const initial = await readCanvas(page);

  await pressRedButton(page);

  await expect.poll(() => readCanvas(page)).not.toBe(initial);
});

test("速さを0にすると波が進まず、速くすると進み出す", async ({ page }) => {
  const initial = await readCanvas(page);

  await page.locator("#decelerationButton").click();
  await pressRedButton(page);
  await page.waitForTimeout(300);
  expect(await readCanvas(page)).toBe(initial);

  await page.locator("#accelerationButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);
});

test("ストッパーをドラッグして移動できる", async ({ page }) => {
  const initial = await readCanvas(page);
  const box = await getCanvasBox(page);
  // ストッパー（幅100px）は右端付近の上下中央にある
  const x = box.x + box.width - 55 - (box.width - 200) / 100;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.waitForTimeout(100);
  await page.mouse.move(x - 200, y - 100, { steps: 20 });
  await page.waitForTimeout(100);
  await page.mouse.up();

  await expect.poll(() => readCanvas(page)).not.toBe(initial);
});

test("減速を繰り返した後でも、1回の加速で波が進み出す", async ({ page }) => {
  const initial = await readCanvas(page);
  await page.locator("#decelerationButton").click();
  await page.locator("#decelerationButton").click();
  await page.locator("#decelerationButton").click();
  await pressRedButton(page);

  await page.locator("#accelerationButton").click();

  await expect.poll(() => readCanvas(page)).not.toBe(initial);
});
