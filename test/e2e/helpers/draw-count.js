import { expect } from "@playwright/test";
import { MAIN_CANVAS_SELECTOR } from "./canvas.js";

/**
 * メインキャンバスの描画回数を数えられるようにする。ページを開く前に呼ぶ。
 * p5.jsのbackground()はfillRect()で塗るため、その呼び出し回数をdraw()の回数とみなす。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
export async function countDraws(page) {
  await page.addInitScript((selector) => {
    const target = /** @type {Window & { drawCount?: number }} */ (window);
    const fillRect = CanvasRenderingContext2D.prototype.fillRect;
    target.drawCount = 0;
    /** @param {Parameters<typeof fillRect>} args - 塗る範囲 */
    CanvasRenderingContext2D.prototype.fillRect = function countFillRect(
      ...args
    ) {
      if (this.canvas.matches(selector)) {
        target.drawCount = (target.drawCount ?? 0) + 1;
      }
      fillRect.apply(this, args);
    };
  }, MAIN_CANVAS_SELECTOR);
}

/**
 * これまでの描画回数を返す。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function readDrawCount(page) {
  return page.evaluate(
    () => /** @type {Window & { drawCount?: number }} */ (window).drawCount ?? 0
  );
}

/**
 * 描画ループが止まっていること（時間が経っても描画回数が増えないこと）を確認する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
export async function expectDrawStopped(page) {
  // 停止の直後に残る1フレームを待ってから数える
  await page.waitForTimeout(200);
  const count = await readDrawCount(page);
  expect(count).toBeGreaterThan(0);
  await page.waitForTimeout(500);
  expect(await readDrawCount(page)).toBe(count);
}

/**
 * 描画ループが動いていることを確認する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
export async function expectDrawRunning(page) {
  const count = await readDrawCount(page);
  await expect.poll(() => readDrawCount(page)).toBeGreaterThan(count + 10);
}
