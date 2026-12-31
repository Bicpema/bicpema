import { test, expect } from "@playwright/test";
import {
  countDraws,
  expectDrawRunning,
  expectDrawStopped
} from "./helpers/draw-count.js";

const PATH = "/vite/simulations/free-fall/";
// p5.jsが生成するメインキャンバスのid（グラフ表示用の#graphCanvasと区別するため使用する）
const CANVAS = "#defaultCanvas0";

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("開始/一時停止ボタンの操作で表示テキストが切り替わる", async ({
  page
}) => {
  const playPauseButton = page.locator("#playPauseButton");
  await expect(playPauseButton).toHaveText("開始");

  await playPauseButton.click();
  await expect(playPauseButton).toHaveText("一時停止");

  await playPauseButton.click();
  await expect(playPauseButton).toHaveText("再開");
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("高さ設定の変更でボールの表示位置が変わる", async ({ page }) => {
  const canvas = page.locator(CANVAS);

  await page.locator("#toggleModal").click();
  const before = await canvas.screenshot();

  await page.locator("#heightInput").fill("100");
  await page.locator("#settingsModal .js-modal-close").click();
  const after = await canvas.screenshot();

  expect(before.equals(after)).toBe(false);
});

test("範囲外の高さを入力すると最大値に補正される", async ({ page }) => {
  await page.locator("#toggleModal").click();
  const heightInput = page.locator("#heightInput");

  await heightInput.fill("999");
  await heightInput.blur();
  await expect(heightInput).toHaveValue("100");
});

test("キャンバスのリサイズが正常に行われる", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  const canvas = page.locator(CANVAS);
  const before = await canvas.boundingBox();

  await page.setViewportSize({ width: 500, height: 500 });
  await expect(async () => {
    const after = await canvas.boundingBox();
    expect(after?.width).not.toBeCloseTo(before?.width ?? 0, 0);
  }).toPass();
});

/**
 * 入力欄の値を全選択して、1文字ずつ入力する。
 * @param {import("@playwright/test").Locator} input - 入力欄
 * @param {string} text - 入力する文字列
 */
async function typeValue(input, text) {
  await input.press("ControlOrMeta+a");
  await input.press("Backspace");
  await input.pressSequentially(text);
  await input.blur();
}

test("数値を1文字ずつ入力できる", async ({ page }) => {
  await page.locator("#toggleModal").click();
  await typeValue(page.locator("#heightInput"), "25");
  await expect(page.locator("#heightInput")).toHaveValue("25");
  await typeValue(page.locator("#dragCoefficientInput"), "0.5");
  await expect(page.locator("#dragCoefficientInput")).toHaveValue("0.5");
});

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style:
      "button, bicpema-settings-button, #graph, #graphToggleParent { visibility: hidden !important; }"
  });
}

test("開始でボールが動き、一時停止で止まり、リセットで戻る", async ({
  page
}) => {
  const button = page.locator("#playPauseButton");
  const initial = await captureCanvas(page);

  await button.click();
  await expect
    .poll(async () => (await captureCanvas(page)).equals(initial))
    .toBe(false);

  await button.click();
  await page.waitForTimeout(200);
  const paused = await captureCanvas(page);
  await page.waitForTimeout(300);
  expect((await captureCanvas(page)).equals(paused)).toBe(true);

  await page.locator("#resetButton").click();
  await expect
    .poll(async () => (await captureCanvas(page)).equals(initial))
    .toBe(true);
});

test("グラフの表示を切り替えられる", async ({ page }) => {
  const graph = page.locator("#graph");
  const button = page.locator("#graphToggleButton");
  const visible = await graph.isVisible();

  await button.click();
  await expect(graph).toBeVisible({ visible: !visible });

  await button.click();
  await expect(graph).toBeVisible({ visible });
});

test("高さの下限と空気抵抗係数の範囲外の値は補正される", async ({ page }) => {
  await page.locator("#toggleModal").click();
  const height = page.locator("#heightInput");
  const drag = page.locator("#dragCoefficientInput");

  await height.fill("1");
  await height.blur();
  await expect(height).toHaveValue("10");
  await drag.fill("5");
  await drag.blur();
  await expect(drag).toHaveValue("2");
  await drag.fill("-1");
  await drag.blur();
  await expect(drag).toHaveValue("0");
});

test("canvasの説明が状態に合わせて更新される", async ({ page }) => {
  const description = page.locator("#defaultCanvas0_Description");
  await expect(description).toContainText("ボールは静止しています。");

  await page.locator("#playPauseButton").click();
  await expect(description).toContainText("ボールは落下中です。");

  // 描画ループを止めた後も、描き直しで説明が更新される
  await page.locator("#playPauseButton").click();
  await expect(description).toContainText("落下を一時停止しています。");
});

test("開始前・一時停止中・リセット後は描画ループが止まる", async ({ page }) => {
  await countDraws(page);
  await page.reload();
  await expect(page.locator("#loadingSpinner")).toBeHidden();
  await expectDrawStopped(page);

  await page.locator("#playPauseButton").click();
  await expectDrawRunning(page);
  await page.locator("#playPauseButton").click();
  await expectDrawStopped(page);

  await page.locator("#playPauseButton").click();
  await expectDrawRunning(page);
  await page.locator("#resetButton").click();
  await expectDrawStopped(page);
});
