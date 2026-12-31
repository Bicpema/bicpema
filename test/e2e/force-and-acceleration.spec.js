import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/force-and-acceleration/";

/**
 * キャンバスの描画内容を取得する。
 * 操作部品がキャンバスに重なる場合があるため、スクリーンショットではなく描画内容を直接読み取る。
 * @param {import("@playwright/test").Page} page
 */
function canvasImage(page) {
  return page
    .locator(CANVAS)
    .evaluate((/** @type {HTMLCanvasElement} */ canvas) => canvas.toDataURL());
}

/**
 * 描画が変化しなくなるまで待ち、その時点の描画内容を返す。
 * @param {import("@playwright/test").Page} page
 */
async function stableCanvasImage(page) {
  let previous = await canvasImage(page);
  await expect(async () => {
    await page.waitForTimeout(300);
    const current = await canvasImage(page);
    const isStable = current === previous;
    previous = current;
    expect(isStable).toBe(true);
  }).toPass();
  return previous;
}

/**
 * 描画内容が指定した内容から変化することを確認する。
 * @param {import("@playwright/test").Page} page
 * @param {string} before
 */
async function expectCanvasToChange(page, before) {
  await expect
    .poll(async () => (await canvasImage(page)) !== before)
    .toBe(true);
}

/**
 * 描画内容が指定した内容に戻ることを確認する。
 * @param {import("@playwright/test").Page} page
 * @param {string} expected
 */
async function expectCanvasToBe(page, expected) {
  await expect
    .poll(async () => (await canvasImage(page)) === expected)
    .toBe(true);
}

/**
 * 仮想座標（幅1000）をページ上の座標に変換する。
 * @param {import("@playwright/test").Page} page
 * @param {number} x
 * @param {number} y
 */
async function toPagePoint(page, x, y) {
  const box = await page.locator(CANVAS).boundingBox();
  if (!box) throw new Error("キャンバスが表示されていません");
  const scale = box.width / 1000;
  return { x: box.x + x * scale, y: box.y + y * scale };
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  // 外部の画像の読み込みを待つため、タイムアウトを延ばす
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
  await page.waitForLoadState("networkidle");
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await modal.locator(".js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

test("台車をドラッグすると動き、リセットと最大値クリアで初期表示に戻る", async ({
  page
}) => {
  const before = await stableCanvasImage(page);

  // 台車の上でマウスを押し、右へ引っ張り続ける
  const start = await toPagePoint(page, 250, 450);
  const end = await toPagePoint(page, 450, 450);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 5 });
  await expectCanvasToChange(page, before);
  await page.mouse.up();

  // ポインターが台車に重なるとドラッグの案内が表示されるため、離れた位置へ移動する
  await page.mouse.move(0, 0);
  await page.locator("#resetButton").click();
  // 最大値は、リセットしても保持される
  const reset = await stableCanvasImage(page);
  expect(reset).not.toBe(before);

  await page.locator("#clearMaxButton").click();
  await expectCanvasToBe(page, before);
});

test("質量を変更すると表示が変わる", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await page.locator("#toggleModal").click();
  await page.locator("#massInput").fill("3");

  await expectCanvasToChange(page, before);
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
  await typeValue(page.locator("#massInput"), "2.5");
  await expect(page.locator("#massInput")).toHaveValue("2.5");
});
