import { expect } from "@playwright/test";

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
