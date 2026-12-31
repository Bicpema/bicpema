import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/pendulum/";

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

  await page.locator("#gridButton").click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await page.locator("#gridButton").click();
  await expect.poll(() => readCanvas(page)).toBe(initial);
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

for (const id of ["leftLengthInput", "rightAngleInput", "rightLengthInput"]) {
  test(`${id}を変更すると振り子の描画が変わる`, async ({ page }) => {
    const initial = await readCanvas(page);
    await page.locator(".js-settings-modal-open").click();

    await page.locator(`#${id}`).fill(id.endsWith("Angle") ? "40" : "5");

    await expect.poll(() => readCanvas(page)).not.toBe(initial);
  });
}

for (const [selector, value, expected] of [
  ["#leftAngleInput", "180", "90"],
  ["#rightAngleInput", "", "0"],
  ["#leftLengthInput", "0", "1"],
  ["#rightLengthInput", "100", "20"]
]) {
  test(`${selector}の入力「${value}」は確定時に${expected}へ補正する`, async ({
    page
  }) => {
    await page.locator(".js-settings-modal-open").click();
    const input = page.locator(selector);
    await input.fill(value);
    await input.blur();

    await expect(input).toHaveValue(expected);
  });
}
