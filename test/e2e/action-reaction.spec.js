import { test, expect } from "@playwright/test";
import { touchDrag } from "./helpers/touch.js";

const PATH = "/vite/simulations/action-reaction/";
const CANVAS = "#defaultCanvas0";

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

/**
 * 仮想座標の始点から終点までドラッグする。
 * ドラッグ位置を描画ループで反映するシミュレーションがあるため、離す前に時間を置く。
 * @param {import("@playwright/test").Page} page
 * @param {[number, number]} from
 * @param {[number, number]} to
 */
async function drag(page, from, to) {
  const start = await toPagePoint(page, ...from);
  const end = await toPagePoint(page, ...to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 5 });
  await page.waitForTimeout(200);
  await page.mouse.up();
  // ポインターが重なると強調表示される部品があるため、図形のない位置へ移動する
  await page.mouse.move(0, 0);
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

test("再生・一時停止ボタンの表示が切り替わる", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("一時停止");

  await button.click();
  await expect(button).toHaveText("再開");

  await button.click();
  await expect(button).toHaveText("一時停止");
});

test("本を机へドラッグして追加し、リセットで戻せる", async ({ page }) => {
  const before = await stableCanvasImage(page);

  // 「本を追加」の領域から机の上へドラッグする
  await drag(page, [912, 185], [395, 250]);
  expect(await stableCanvasImage(page)).not.toBe(before);

  await page.locator("#resetButton").click();
  await expectCanvasToBe(page, before);
});

test("本をタッチでドラッグして追加できる", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await touchDrag(
    page,
    await toPagePoint(page, 912, 185),
    await toPagePoint(page, 395, 250)
  );
  expect(await stableCanvasImage(page)).not.toBe(before);

  await page.locator("#resetButton").click();
  await expectCanvasToBe(page, before);
});

test("本をゴミ箱へドラッグして削除できる", async ({ page }) => {
  const before = await stableCanvasImage(page);

  // 矢印に重ならない本の左端をつかむ
  await drag(page, [295, 373], [912, 385]);

  expect(await stableCanvasImage(page)).not.toBe(before);
});

for (const [name, selector] of [
  ["重力", "#showGravityCheckBox"],
  ["垂直抗力", "#showNormalCheckBox"],
  ["作用反作用の力", "#showReactionCheckBox"],
  ["力の大きさ", "#showNumbersCheckBox"]
]) {
  test(`${name}の表示を切り替えると描画が変化する`, async ({ page }) => {
    const before = await stableCanvasImage(page);

    await page.locator("#toggleModal").click();
    await page.locator(selector).uncheck();
    await expectCanvasToChange(page, before);

    await page.locator(selector).check();
    await expectCanvasToBe(page, before);
  });
}

test("重力加速度を変更すると表示が変わる", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await page.locator("#toggleModal").click();
  await page.locator("#gravityInput").fill("15");

  await expect(page.locator("#gravityDisplay")).toHaveText("15.0");
  await expectCanvasToChange(page, before);
});

test("本は5冊を超えて追加できない", async ({ page }) => {
  // 初期の1冊に4冊を足して上限にする
  await drag(page, [912, 185], [395, 150]);
  await drag(page, [912, 185], [395, 150]);
  await drag(page, [912, 185], [395, 150]);
  await drag(page, [912, 185], [395, 150]);
  const full = await stableCanvasImage(page);

  await drag(page, [912, 185], [395, 150]);

  await expectCanvasToBe(page, full);
});
