import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/transformer/";
const CANVAS = "#defaultCanvas0";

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
  await page.locator("#toggleModal").click();
  await page.locator(selector).click();
  await page.locator("#settingsModal .js-modal-close").click();
  await expect(page.locator("#settingsModal")).toBeHidden();
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("再生中は波形が動き、一時停止で止まる", async ({ page }) => {
  const playPauseButton = page.locator("#playPauseButton");

  await playPauseButton.click();
  await expect(playPauseButton).toHaveText("⏸ 一時停止");
  const running = await captureCanvas(page);
  await expect
    .poll(async () => (await captureCanvas(page)).equals(running))
    .toBe(false);

  await playPauseButton.click();
  await expect(playPauseButton).toHaveText("▶ 再開");
  const paused = await captureCanvas(page);
  await page.waitForTimeout(300);
  expect((await captureCanvas(page)).equals(paused)).toBe(true);
});

for (const { name, selector } of [
  { name: "一次コイルの巻数を減らす", selector: "#coil1MinusBtn" },
  { name: "二次コイルの巻数を増やす", selector: "#coil2PlusBtn" },
  { name: "逆位相を選ぶ", selector: "#phaseOpposite" }
]) {
  test(`${name}と描画が変わる`, async ({ page }) => {
    const before = await captureCanvas(page);

    await clickSetting(page, selector);

    await expect
      .poll(async () => (await captureCanvas(page)).equals(before))
      .toBe(false);
  });
}

test("二次コイルの巻数は下限より減らない", async ({ page }) => {
  const before = await captureCanvas(page);

  await clickSetting(page, "#coil2MinusBtn");
  await page.waitForTimeout(300);

  expect((await captureCanvas(page)).equals(before)).toBe(true);
});

test("リセットで設定と描画が初期状態に戻る", async ({ page }) => {
  const initial = await captureCanvas(page);
  await clickSetting(page, "#phaseOpposite");
  await clickSetting(page, "#speedFast");
  await clickSetting(page, "#coil2PlusBtn");
  await page.locator("#playPauseButton").click();

  await page.locator("#resetButton").click();

  await expect(page.locator("#playPauseButton")).toHaveText("▶ 開始");
  await expect(page.locator("#phaseSame")).toBeChecked();
  await expect(page.locator("#speedSlow")).toBeChecked();
  await expect
    .poll(async () => (await captureCanvas(page)).equals(initial))
    .toBe(true);
});

test("巻数は上限・下限を超えて変化しない", async ({ page }) => {
  /** @param {string} id - ボタンのid */
  const clickMany = (id) =>
    page.evaluate((buttonId) => {
      for (let i = 0; i < 30; i++) document.getElementById(buttonId)?.click();
    }, id);
  const draw = async () => {
    await page.waitForTimeout(300);
    return page
      .locator("#defaultCanvas0")
      .evaluate((element) =>
        /** @type {HTMLCanvasElement} */ (element).toDataURL()
      );
  };

  for (const id of [
    "coil1MinusBtn",
    "coil1PlusBtn",
    "coil2PlusBtn",
    "coil2MinusBtn"
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に操作する
    await clickMany(id);
    // oxlint-disable-next-line no-await-in-loop -- 操作の結果を順に確認する
    const limit = await draw();
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に操作する
    await clickMany(id);
    // oxlint-disable-next-line no-await-in-loop -- 操作の結果を順に確認する
    expect(await draw()).toBe(limit);
  }
});

test("再生速度を切り替えても再生が続く", async ({ page }) => {
  const readCanvas = () =>
    page
      .locator("#defaultCanvas0")
      .evaluate((element) =>
        /** @type {HTMLCanvasElement} */ (element).toDataURL()
      );
  await page.locator("#playPauseButton").click();
  await page.locator("#toggleModal").click();

  await page.locator("#speedFast").check();
  const before = await readCanvas();

  await expect.poll(readCanvas).not.toBe(before);
});
