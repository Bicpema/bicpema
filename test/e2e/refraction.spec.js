import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/refraction/";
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
    .poll(async () => (await canvasImage(page)) !== before, { timeout: 30_000 })
    .toBe(true);
}

// リモコンの画像の大きさ（px）。当たり判定の位置の計算に使う
const REMOCON_IMAGE = { width: 301, height: 101 };

/**
 * キャンバス上の表示モードタブ・リモコンの位置を、キャンバスの大きさから求める。
 * このシミュレーションはDOMの操作部品を持たず、キャンバス上のクリック位置で操作する。
 * @param {import("@playwright/test").Page} page
 */
async function hotspots(page) {
  const box = await page.locator(CANVAS).boundingBox();
  if (!box) throw new Error("キャンバスが表示されていません");
  const { width, height } = box;
  const remoconWidth = width / 6;
  const remoconHeight =
    (remoconWidth * REMOCON_IMAGE.height) / REMOCON_IMAGE.width;
  const tab = (/** @type {number} */ index) => ({
    x: width - ((4 - index) * width) / 8 + width / 16,
    y: height / 40
  });
  return {
    animationTab: tab(0),
    lineTab: tab(2),
    rotateUp: {
      // スマートフォン幅では当たり判定が数pxのため（#1243）、座標が丸められても外れないように中心の少し内側を押す
      x: width - remoconWidth / 10 - 2,
      y: height - remoconHeight * 0.7
    },
    n2Up: {
      x: remoconWidth * 0.9,
      y: height / 2 - remoconHeight * 0.7
    },
    n1Up: {
      x: remoconWidth * 0.9,
      y: height / 2 + remoconHeight * 0.3
    }
  };
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  // 外部の画像の読み込みを待つため、タイムアウトを延ばす
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

for (const [name, key] of /** @type {const} */ ([
  ["光源の回転", "rotateUp"],
  ["屈折側の屈折率", "n2Up"],
  ["入射側の屈折率", "n1Up"]
])) {
  test(`${name}のリモコンを操作すると描画が変化する`, async ({ page }) => {
    const position = (await hotspots(page))[key];
    const before = await stableCanvasImage(page);

    // リモコンは長押しで値が変わるため、押してから離すまで時間を空ける
    await page.locator(CANVAS).click({ position, delay: 1000 });

    await expectCanvasToChange(page, before);
  });
}

test("表示モードをlineに切り替えると描画が変化する", async ({ page }) => {
  const { lineTab } = await hotspots(page);
  const before = await stableCanvasImage(page);

  await page.locator(CANVAS).click({ position: lineTab });

  await expectCanvasToChange(page, before);
});

test("表示モードをanimationに切り替えると光線が動く", async ({ page }) => {
  const { animationTab } = await hotspots(page);
  await stableCanvasImage(page);

  await page.locator(CANVAS).click({ position: animationTab });

  // 切り替え直後の描画の変化ではなく、動き続けることを確認する
  await page.waitForTimeout(300);
  await expectCanvasToChange(page, await canvasImage(page));
});
