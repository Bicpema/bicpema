import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/cellophane-color-2d-animation/";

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
 * キャンバスに何か描画されているかを調べる。
 * @param {import("@playwright/test").Page} page
 */
function isCanvasDrawn(page) {
  return page
    .locator(CANVAS)
    .evaluate((/** @type {HTMLCanvasElement} */ canvas) => {
      const blank = document.createElement("canvas");
      blank.width = canvas.width;
      blank.height = canvas.height;
      return canvas.toDataURL() !== blank.toDataURL();
    });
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
  // 外部のCSVと画像の読み込みを待つため、タイムアウトを延ばす
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
  // 計算用ライブラリの読み込みが終わるまでは何も描画されないため、描画の開始を待つ
  await expect.poll(() => isCanvasDrawn(page), { timeout: 30_000 }).toBe(true);
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#simulationSettingModal");
  await expect(modal).toBeHidden();

  await page.locator(".js-settings-modal-open").click();
  await expect(modal).toBeVisible();

  await modal.locator(".js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

test("セロハンテープの組を追加・削除できる", async ({ page }) => {
  const group = page.locator("#cellophane-1");
  await page.locator(".js-settings-modal-open").click();

  await page.locator("#cellophaneAddButton").click();
  await expect(group).toBeVisible();

  await page.locator("#cellophaneRemoveButton").click();
  await expect(group).toHaveCount(0);
});

test("セロハンテープの組を追加すると描画が変化する", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await page.locator(".js-settings-modal-open").click();
  await page.locator("#cellophaneAddButton").click();

  await expectCanvasToChange(page, before);
});

test("組がない状態の直交ニコルは黒、平行ニコルは光源の色になる", async ({
  page
}) => {
  const before = page.locator("#beforeColor");
  const after = page.locator("#afterColor");
  const background = (/** @type {import("@playwright/test").Locator} */ box) =>
    box.evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.locator(".js-settings-modal-open").click();

  await page.locator("#polarizerSelect").selectOption("直交ニコル配置");
  await expect(after).toHaveCSS("background-color", "rgb(0, 0, 0)", {
    timeout: 30_000
  });

  await page.locator("#polarizerSelect").selectOption("平行ニコル配置");
  await expect
    .poll(
      async () => (await background(after)) === (await background(before)),
      {
        timeout: 30_000
      }
    )
    .toBe(true);
});

for (const [selector, value, expected] of [
  ["#numInput-1", "", "1"],
  ["#numInput-1", "100000", "100"],
  ["#numInput-1", "2.7", "2"],
  ["#rotateInput-1", "999", "360"],
  ["#opdInput", "-1", "0"]
]) {
  test(`${selector}の入力「${value}」は確定時に${expected}へ補正する`, async ({
    page
  }) => {
    await page.locator(".js-settings-modal-open").click();
    await page.locator("#cellophaneAddButton").click();
    const input = page.locator(selector);
    await input.fill(value);
    await input.blur();

    await expect(input).toHaveValue(expected);
  });
}
