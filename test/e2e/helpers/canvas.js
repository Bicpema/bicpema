import { expect } from "@playwright/test";

/**
 * メインキャンバスのCSSセレクター。ブラウザー内のDOM APIでも使える。
 * p5.jsが付ける連番のidは、p5.js v2の読み込み表示用のcanvasでずれることがあるため使わない。
 * #p5Canvasの中にグラフ用のcanvasを置くシミュレーションがあるため、直下のcanvasに限る。
 */
export const MAIN_CANVAS_SELECTOR = "#p5Canvas > canvas";

/** 表示中のメインキャンバスを指すPlaywrightのセレクター */
export const CANVAS = `${MAIN_CANVAS_SELECTOR}:visible`;

/** p5.jsのdescribe()がメインキャンバスの中に作る説明文を指すセレクター */
export const CANVAS_DESCRIPTION = `${MAIN_CANVAS_SELECTOR} [id$="_Description"]`;

/**
 * Webフォントの読み込みを待ち、描画が変化しなくなった時点の描画内容を返す。
 * フォントは文字を描画するときに読み込まれるため、待たずに取得すると
 * 代替フォントで描いた内容になり、後の描画内容と一致しないことがある。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {() => Promise<string>} readCanvas - 描画内容を取得する関数
 * @returns {Promise<string>} 描画内容
 */
export async function stableCanvasImage(page, readCanvas) {
  let previous = await readCanvas();
  await expect(async () => {
    // p5の描画が数回進む時間を空ける
    await page.waitForTimeout(300);
    const fontStatus = await page.evaluate(() => document.fonts.status);
    const current = await readCanvas();
    const isStable = current === previous;
    previous = current;
    expect(fontStatus).toBe("loaded");
    expect(isStable).toBe(true);
  }).toPass();
  return previous;
}
