import { test, expect } from "@playwright/test";
import { touchDrag } from "./helpers/touch.js";

const PATH = "/vite/simulations/three-force-equilibrium/";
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

test("おもりの重さの変更とリセットができる", async ({ page }) => {
  const display = page.locator("#weightDisplay");
  const before = await stableCanvasImage(page);

  await page.locator("#toggleModal").click();
  await page.locator("#weightInput").fill("40");
  await expect(display).toHaveText("40");
  await expectCanvasToChange(page, before);

  await page.locator("#resetButton").click();
  await expect(display).toHaveText("20");
  await expectCanvasToBe(page, before);
});

test("リングをドラッグすると描画が変化し、リセットで戻る", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await drag(page, [265, 310], [325, 280]);
  expect(await stableCanvasImage(page)).not.toBe(before);

  await page.locator("#toggleModal").click();
  await page.locator("#resetButton").click();
  await expectCanvasToBe(page, before);
});

test("リングをタッチでドラッグすると描画が変化し、リセットで戻る", async ({
  page
}) => {
  const before = await stableCanvasImage(page);

  await touchDrag(
    page,
    await toPagePoint(page, 265, 310),
    await toPagePoint(page, 325, 280)
  );
  expect(await stableCanvasImage(page)).not.toBe(before);

  await page.locator("#toggleModal").click();
  await page.locator("#resetButton").click();
  await expectCanvasToBe(page, before);
});

/**
 * canvasに描いた文字を記録するようにして、ページを開き直す。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function recordCanvasText(page) {
  await page.addInitScript(() => {
    const texts = new Set();
    Reflect.set(window, "canvasTexts", texts);
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function record(...args) {
      texts.add(String(args[0]));
      return fillText.apply(this, args);
    };
  });
  await page.reload();
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
}

/**
 * これから描かれる文字の中に、指定した文字がすべて現れることを確認する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {string[]} expected - 期待する文字
 */
async function expectCanvasText(page, expected) {
  await page.evaluate(() => Reflect.get(window, "canvasTexts").clear());
  await expect
    .poll(async () => {
      const texts = await page.evaluate(() =>
        [...Reflect.get(window, "canvasTexts")].join("\n").split("\n")
      );
      return expected.filter(
        (value) => !texts.some((text) => text.includes(value))
      );
    })
    .toEqual([]);
}

test("左右の固定点をドラッグすると描画が変化する", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await drag(page, [115, 90], [60, 120]);
  const left = await stableCanvasImage(page);
  expect(left).not.toBe(before);

  await drag(page, [420, 90], [470, 120]);
  expect(await stableCanvasImage(page)).not.toBe(left);
});

test("糸がどちらも下向きになる配置では、つり合わないと表示する", async ({
  page
}) => {
  await recordCanvasText(page);

  await drag(page, [115, 90], [115, 240]);
  await drag(page, [420, 90], [420, 240]);
  await drag(page, [265, 310], [265, 180]);

  await expectCanvasText(page, ["この配置ではつり合いが成立しません"]);
});
