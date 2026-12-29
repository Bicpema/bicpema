import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/half-life/";
const CANVAS = "#defaultCanvas0";
const MODAL = "#simulationSettingModal";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style: "button, bicpema-settings-button { visibility: hidden !important; }"
  });
}

/**
 * 設定パネルを開いて指定の部品をクリックし、パネルを閉じる。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {string} selector - クリックする部品のセレクター
 */
async function clickSetting(page, selector) {
  await page.locator("#settingsButton").click();
  await page.locator(selector).click();
  await page.locator(`${MODAL} .modal-close-outline`).click();
  await expect(page.locator(MODAL)).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("再生中は崩壊が進み、一時停止で止まる", async ({ page }) => {
  const toggleButton = page.locator("#playPauseButton");

  await toggleButton.click();
  await expect(toggleButton).toHaveText("⏸ 一時停止");
  const running = await captureCanvas(page);
  await expect
    .poll(async () => (await captureCanvas(page)).equals(running))
    .toBe(false);

  await toggleButton.click();
  await expect(toggleButton).toHaveText("▶ 開始");
  const paused = await captureCanvas(page);
  await page.waitForTimeout(300);
  expect((await captureCanvas(page)).equals(paused)).toBe(true);
});

for (const { name, selector } of [
  { name: "ヨウ素131を選ぶ", selector: "#mat8" },
  { name: "セシウム137を選ぶ", selector: "#mat30" },
  { name: "原子数を増やす", selector: "#atomPlusBtn" },
  { name: "原子数を減らす", selector: "#atomMinusBtn" }
]) {
  test(`${name}と描画が変わる`, async ({ page }) => {
    const before = await captureCanvas(page);

    await clickSetting(page, selector);

    await expect
      .poll(async () => (await captureCanvas(page)).equals(before))
      .toBe(false);
  });
}

test("リセットで経過時間が0に戻る", async ({ page }) => {
  const initial = await captureCanvas(page);
  const toggleButton = page.locator("#playPauseButton");
  await toggleButton.click();
  await expect
    .poll(async () => (await captureCanvas(page)).equals(initial))
    .toBe(false);

  await page.locator("#resetButton").click();

  await expect(toggleButton).toHaveText("▶ 開始");
  await expect
    .poll(async () => (await captureCanvas(page)).equals(initial))
    .toBe(true);
});

test("原子の数を下限・上限まで操作すると、それ以上は変化しない", async ({
  page
}) => {
  /** @param {string} id - ボタンのid */
  const clickMany = (id) =>
    page.evaluate((buttonId) => {
      for (let i = 0; i < 40; i++) document.getElementById(buttonId)?.click();
    }, id);
  const canvas = page.locator("#defaultCanvas0");
  const draw = async () => {
    await page.waitForTimeout(300);
    return canvas.evaluate((element) =>
      /** @type {HTMLCanvasElement} */ (element).toDataURL()
    );
  };
  // 原子の崩壊の順番は乱数で決まるが、経過時間0ではすべて未崩壊のため描画は一致する
  await clickMany("atomMinusBtn");
  const min = await draw();
  await clickMany("atomMinusBtn");
  expect(await draw()).toBe(min);

  await clickMany("atomPlusBtn");
  const max = await draw();
  expect(max).not.toBe(min);
  await clickMany("atomPlusBtn");
  expect(await draw()).toBe(max);
});
