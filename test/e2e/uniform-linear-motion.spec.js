import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/uniform-linear-motion/";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  // 設定パネルの操作でページがスクロールするとナビゲーションバーが重なるため、合わせて隠す
  return page.locator(CANVAS).screenshot({
    style:
      "button, bicpema-settings-button, #graph, #graphButtonParent, nav { visibility: hidden !important; }"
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
 * 設定パネルを開いて部品を操作し、パネルを閉じる。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {() => Promise<void>} operate - パネル内の操作
 */
async function operateSetting(page, operate) {
  await page.locator(".js-settings-modal-open").click();
  await operate();
  await page.locator("#simulationSettingModal .js-modal-close").first().click();
  await expect(page.locator("#simulationSettingModal")).toBeHidden();
}

/**
 * リセットと一時停止を同じタスク内で実行し、車が初期位置にある状態で止める。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function resetAndPause(page) {
  await page.evaluate(() => {
    document.getElementById("resetButton")?.click();
    document.getElementById("playPauseButton")?.click();
  });
  await expect(page.locator("#playPauseButton")).toHaveText("再開");
  await expectCanvasStill(page);
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
  await page.waitForLoadState("networkidle");
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("読み込み直後は車が動き、一時停止で止まり、再開できる", async ({
  page
}) => {
  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("一時停止");
  await expectCanvasChanged(page, await captureCanvas(page));

  await button.click();
  await expect(button).toHaveText("再開");
  await expectCanvasStill(page);
  const paused = await captureCanvas(page);

  await button.click();
  await expect(button).toHaveText("一時停止");
  await expectCanvasChanged(page, paused);
});

test("リセットで車が初期位置に戻って走り直す", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  await resetAndPause(page);
  const start = await captureCanvas(page);
  await button.click();
  await expectCanvasChanged(page, start);

  await resetAndPause(page);
  await expectCanvasRestored(page, start);

  await page.locator("#resetButton").click();
  await expect(button).toHaveText("一時停止");
  await expectCanvasChanged(page, start);
});

test("グラフの切り替えでx-tグラフとv-tグラフが入れ替わる", async ({ page }) => {
  const graph = page.locator("#graphCanvas");
  await page.locator("#playPauseButton").click();
  // Chart.jsは非同期に読み込まれるため、描画が始まるまで待つ
  await page.waitForTimeout(500);
  const xt = await graph.screenshot();

  await page.locator("#graphButton").click();
  await expect
    .poll(async () => (await graph.screenshot()).equals(xt))
    .toBe(false);

  await page.locator("#graphButton").click();
  await expect
    .poll(async () => (await graph.screenshot()).equals(xt))
    .toBe(true);
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#simulationSettingModal");
  await expect(modal).toBeHidden();

  await page.locator(".js-settings-modal-open").click();
  await expect(modal).toBeVisible();

  await page.locator("#simulationSettingModal .js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

test("スケールの表示を切り替えられる", async ({ page }) => {
  await page.locator("#playPauseButton").click();
  await expectCanvasStill(page);
  const shown = await captureCanvas(page);

  await operateSetting(page, () => page.locator("#scaleCheckBox").uncheck());

  await expectCanvasChanged(page, shown);
});

for (const { name, selector } of [
  { name: "黄色い車", selector: "#yellowCarSpeedInput" },
  { name: "赤い車", selector: "#redCarSpeedInput" }
]) {
  test(`${name}の速度を変更すると車が初期位置に戻り、グラフに反映される`, async ({
    page
  }) => {
    const graph = page.locator("#graphCanvas");
    await resetAndPause(page);
    const start = await captureCanvas(page);
    await page.locator("#playPauseButton").click();
    await expectCanvasChanged(page, start);
    await page.locator("#playPauseButton").click();
    await expectCanvasStill(page);
    // Chart.jsは非同期に読み込まれるため、描画が始まるまで待つ
    await page.waitForTimeout(500);
    const graphBefore = await graph.screenshot();

    await operateSetting(page, async () => {
      await page.locator(selector).fill("10");
      await page.locator(selector).blur();
    });

    await expectCanvasRestored(page, start);
    await expect
      .poll(async () => (await graph.screenshot()).equals(graphBefore))
      .toBe(false);
  });
}

for (const { input, expected } of [
  { input: "99", expected: "20" },
  { input: "", expected: "1" }
]) {
  test(`速度に「${input}」を入力すると${expected}に補正される`, async ({
    page
  }) => {
    const field = page.locator("#yellowCarSpeedInput");

    await operateSetting(page, async () => {
      await field.fill(input);
      await field.blur();
    });

    await expect(field).toHaveValue(expected);
  });
}
