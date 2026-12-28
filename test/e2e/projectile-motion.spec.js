import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/projectile-motion/";
const CANVAS = "#defaultCanvas0";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style:
      "button, bicpema-settings-button, input, label { visibility: hidden !important; }"
  });
}

/**
 * キャンバスの描画が指定の画像から変化するまで待つ。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {Buffer} image - 比較元の画像
 */
async function expectCanvasChanged(page, image) {
  await expect
    .poll(async () => (await captureCanvas(page)).equals(image))
    .toBe(false);
}

/**
 * キャンバスの描画が指定の画像に戻るまで待つ。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {Buffer} image - 比較元の画像
 */
async function expectCanvasRestored(page, image) {
  await expect
    .poll(async () => (await captureCanvas(page)).equals(image))
    .toBe(true);
}

/**
 * 時間を空けて撮影し、キャンバスの描画が止まっていることを確認する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function expectCanvasStill(page) {
  // 一時停止の直後は描画が1フレーム残るため、少し待ってから撮影する
  await page.waitForTimeout(200);
  const image = await captureCanvas(page);
  await page.waitForTimeout(300);
  expect((await captureCanvas(page)).equals(image)).toBe(true);
}

/**
 * 操作パネルの数値入力欄を返す。入力欄にidがないため生成順で指定する。
 * 順序は速度・角度・質量・高さ・空気抵抗係数で、それぞれ赤玉・青玉の順。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {number} index - 生成順の番号
 */
function numberInput(page, index) {
  return page.locator("#p5Canvas input[type=number]").nth(index);
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
  await page.waitForLoadState("networkidle");
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("開始と一時停止でボタンが入れ替わり、玉の動きが切り替わる", async ({
  page
}) => {
  const start = page.locator("#startButton");
  const stop = page.locator("#stopButton");
  await expect(start).toBeVisible();
  await expect(stop).toBeHidden();
  const initial = await captureCanvas(page);

  await start.click();
  await expect(start).toBeHidden();
  await expect(stop).toBeVisible();
  await expectCanvasChanged(page, initial);

  await stop.click();
  await expect(start).toBeVisible();
  await expect(stop).toBeHidden();
  await expectCanvasStill(page);
});

test("リセットで描画が初期状態に戻る", async ({ page }) => {
  const initial = await captureCanvas(page);
  await page.locator("#startButton").click();
  await expectCanvasChanged(page, initial);

  await page.locator("#resetButton").click();

  await expect(page.locator("#startButton")).toBeVisible();
  await expectCanvasRestored(page, initial);
});

for (const { name, index } of [
  { name: "赤玉の高さ", index: 6 },
  { name: "青玉の高さ", index: 7 }
]) {
  test(`${name}を変更すると描画が変わる`, async ({ page }) => {
    const before = await captureCanvas(page);

    await numberInput(page, index).fill("200");

    await expectCanvasChanged(page, before);
  });
}

test("赤玉の角度を変更すると軌跡が変わる", async ({ page }) => {
  // 時間の経過によらず比較できるよう、十分な時間の後の軌跡を比べる
  const run = async () => {
    await page.locator("#startButton").click();
    await page.waitForTimeout(1000);
    await page.locator("#stopButton").click();
    return captureCanvas(page);
  };
  const before = await run();
  await page.locator("#resetButton").click();

  await numberInput(page, 2).fill("80");
  const after = await run();

  expect(after.equals(before)).toBe(false);
});
