import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/lens/";

/**
 * キャンバスの描画内容を取得する。
 * スライダー等がキャンバスに重なるため、スクリーンショットではなく描画内容を直接読み取る。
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

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  // 外部の画像の読み込みを待つため、タイムアウトを延ばす
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
  await expect(page.locator('input[type="range"]')).toHaveCount(3);
  await expect(page.locator("select")).toHaveCount(2);
});

// スライダーはp5.jsが生成しidを持たないため、生成順で指定する
for (const [name, index, ratio] of /** @type {const} */ ([
  ["物体の位置", 0, 0.5],
  ["スクリーンの位置", 1, 0.5],
  ["焦点距離", 2, 0.8]
])) {
  test(`${name}のスライダーを動かすと描画が変化する`, async ({ page }) => {
    const slider = page.locator('input[type="range"]').nth(index);
    const max = Number(await slider.getAttribute("max"));
    const before = await stableCanvasImage(page);

    await slider.fill(String(Math.round(max * ratio)));

    await expectCanvasToChange(page, before);
  });
}

test("レンズの種類を切り替えると描画が変化する", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await page.locator("select").nth(0).selectOption("凹レンズ");

  await expectCanvasToChange(page, before);
});

test("物体の種類を切り替えると描画が変化する", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await page.locator("select").nth(1).selectOption("ろうそく");

  await expectCanvasToChange(page, before);
});

for (const lens of ["半分の凸レンズ", "縞々のスリットの凸レンズ"]) {
  test(`${lens}を選ぶと描画が変化し、凸レンズに戻すと元に戻る`, async ({
    page
  }) => {
    const before = await stableCanvasImage(page);

    await page.locator("select").nth(0).selectOption(lens);
    await expectCanvasToChange(page, before);
    await page.locator("select").nth(0).selectOption("凸レンズ");

    await expect.poll(() => canvasImage(page)).toBe(before);
  });
}

test("物体をLEDにすると描画が変化する", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await page.locator("select").nth(1).selectOption("LED");

  await expectCanvasToChange(page, before);
});
