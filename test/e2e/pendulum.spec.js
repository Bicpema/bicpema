import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/pendulum/";
const CANVAS = "#defaultCanvas0";

/**
 * キャンバスの描画内容を取得する。重なっているボタンの表示変化を含めないため、
 * スクリーンショットではなくcanvasの画素データを使う。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @returns {Promise<string>} data URL
 */
function readCanvas(page) {
  return page
    .locator(CANVAS)
    .evaluate((element) =>
      /** @type {HTMLCanvasElement} */ (element).toDataURL()
    );
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("開始で振り子が動き、一時停止で止まり、リセットで初期位置に戻る", async ({
  page
}) => {
  const initial = await readCanvas(page);

  await page.locator("#startButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await page.locator("#stopButton").click();
  await page.waitForTimeout(100);
  const stopped = await readCanvas(page);
  await page.waitForTimeout(300);
  expect(await readCanvas(page)).toBe(stopped);

  await page.locator("#resetButton").click();
  await expect.poll(() => readCanvas(page)).toBe(initial);
});

test("グリッド線の表示を切り替えられる", async ({ page }) => {
  const initial = await readCanvas(page);

  // ボタンが画面外にあるためclick()できない。p5のmousePressedが受け取る
  // mousedownを直接発火して、切り替えの処理を確認する
  await page.locator("#gridButton").dispatchEvent("mousedown");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await page.locator("#gridButton").dispatchEvent("mousedown");
  await expect.poll(() => readCanvas(page)).toBe(initial);
});

// 既知の不具合: ボタンに上下位置の指定がなく、キャンバスの下の画面外に配置される。
// 修正するとこのテストが失敗するので、test.failを外してclick()での確認に置き換える
test.fail("グリッド線の表示ボタンが画面内にある", async ({ page }) => {
  await expect(page.locator("#gridButton")).toBeInViewport({ timeout: 1000 });
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#simulationSettingModal");
  await expect(modal).toBeHidden();

  await page.locator(".js-settings-modal-open").click();
  await expect(modal).toBeVisible();

  await modal.locator(".js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

test("振れ角度を変更すると振り子の位置が変わり、一時停止する", async ({
  page
}) => {
  const initial = await readCanvas(page);
  await page.locator("#startButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await page.locator(".js-settings-modal-open").click();
  await page.locator("#leftAngleInput").fill("40");
  await page.waitForTimeout(100);
  const changed = await readCanvas(page);
  expect(changed).not.toBe(initial);

  await page.waitForTimeout(300);
  expect(await readCanvas(page)).toBe(changed);
});
