/**
 * 始点から終点まで1本の指でドラッグする。
 * Playwrightのタッチ操作はタップだけのため、CDPでブラウザーにタッチ入力を送る。
 * スクリプトから発火したイベントと違い、ブラウザーがタッチ後に発生させるマウスイベントなども再現される。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {{ x: number, y: number }} start - 始点（ページ上の座標）
 * @param {{ x: number, y: number }} end - 終点（ページ上の座標）
 */
export async function touchDrag(page, start, end) {
  const steps = 5;
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [start]
  });
  for (let i = 1; i <= steps; i++) {
    // oxlint-disable-next-line no-await-in-loop -- 指の移動は順番に送る必要があるため
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        {
          x: start.x + ((end.x - start.x) * i) / steps,
          y: start.y + ((end.y - start.y) * i) / steps
        }
      ]
    });
  }
  // ドラッグ位置を描画ループで反映するシミュレーションがあるため、離す前に時間を置く
  await page.waitForTimeout(200);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: []
  });
  await session.detach();
}
