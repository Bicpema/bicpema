import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/force-composition/";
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
  const modal = page.locator("#forceSettingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#forceSettingsButton").click();
  await expect(modal).toBeVisible();

  await modal.locator(".js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

// 矢印の先端は、原点(500, 281)からの相対位置がF1は(150, -100)、F2は(-50, -100)
for (const [name, from, to] of /** @type {const} */ ([
  ["F1", [650, 181], [700, 331]],
  ["F2", [450, 181], [300, 331]]
])) {
  test(`${name}の先端をドラッグすると合力の描画が変化する`, async ({
    page
  }) => {
    const before = await stableCanvasImage(page);

    await drag(page, [...from], [...to]);
    expect(await stableCanvasImage(page)).not.toBe(before);

    await drag(page, [...to], [...from]);
    await expectCanvasToBe(page, before);
  });
}
