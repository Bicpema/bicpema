import { test, expect } from "@playwright/test";
import {
  countDraws,
  expectDrawRunning,
  expectDrawStopped
} from "./helpers/draw-count.js";

const PATH = "/vite/simulations/doppler/";
// p5.jsが生成するメインキャンバスのid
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

test("開始ボタンの操作でシミュレーションが動き出す", async ({ page }) => {
  const canvas = page.locator(CANVAS);

  await page.locator("#startButton").click();
  const before = await canvas.screenshot();
  await page.waitForTimeout(300);
  const after = await canvas.screenshot();

  expect(before.equals(after)).toBe(false);

  await page.locator("#stopButton").click();
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#settingsButton").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("範囲外の音源の速度を入力すると最大値に補正される", async ({ page }) => {
  await page.locator("#settingsButton").click();
  const speedInput = page.locator("#speedInput");

  await speedInput.fill("5000");
  await speedInput.blur();
  await expect(speedInput).toHaveValue("1000");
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

test("停止で描画が止まり、リセットで初期状態に戻る", async ({ page }) => {
  const initial = await readCanvas(page);
  await page.locator("#startButton").click();
  await expect
    .poll(async () => (await readCanvas(page)) === initial)
    .toBe(false);

  await page.locator("#stopButton").click();
  await page.waitForTimeout(200);
  const stopped = await readCanvas(page);
  await page.waitForTimeout(300);
  expect(await readCanvas(page)).toBe(stopped);

  await page.locator("#resetButton").click();
  await expect
    .poll(async () => (await readCanvas(page)) === initial)
    .toBe(true);
});

test("負の速さは0に補正され、音速を超えても再生できる", async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.locator("#settingsButton").click();
  const speedInput = page.locator("#speedInput");

  await speedInput.fill("-5");
  await speedInput.blur();
  await expect(speedInput).toHaveValue("0");
  await speedInput.fill("500");
  await page.locator(".js-modal-close").first().click();
  await page.locator("#startButton").click();
  await page.waitForTimeout(500);

  expect(errors).toEqual([]);
});

for (const [selector, value, expected] of [
  ["#speedInput", "", "0"],
  ["#speedInput", "1200", "1000"],
  ["#speedInput", "-5", "0"]
]) {
  test(`${selector}の入力「${value}」は確定時に${expected}へ補正する`, async ({
    page
  }) => {
    await page.locator("#settingsButton").click();
    const input = page.locator(selector);
    await input.fill(value);
    await input.blur();

    await expect(input).toHaveValue(expected);
  });
}

test("開始前・一時停止中・リセット後は描画ループが止まる", async ({ page }) => {
  await countDraws(page);
  await page.reload();
  await expect(page.locator("#loadingSpinner")).toBeHidden();
  await expectDrawStopped(page);

  await page.locator("#startButton").click();
  await expectDrawRunning(page);
  await page.locator("#stopButton").click();
  await expectDrawStopped(page);

  await page.locator("#startButton").click();
  await expectDrawRunning(page);
  await page.locator("#resetButton").click();
  await expectDrawStopped(page);
});
