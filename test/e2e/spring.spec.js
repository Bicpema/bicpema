import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/spring/";
// p5.jsが生成するメインキャンバスのid（グラフ用のChart.jsキャンバスと区別するため使用する）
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
  const modal = page.locator("#simulationSettingModal");
  await expect(modal).toBeHidden();

  await page.locator(".js-settings-modal-open").click();
  await expect(modal).toBeVisible();

  await page.locator(".js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

test("ばね定数の変更とリセット操作でシミュレーションの表示が変わる", async ({
  page
}) => {
  const canvas = page.locator(CANVAS);
  const before = await canvas.screenshot();

  await page.locator(".js-settings-modal-open").click();
  await page.locator("#konstantButton1").fill("10");
  await page.locator(".js-modal-close").first().click();
  await page.locator("#resetButton").click();

  const after = await canvas.screenshot();
  expect(before.equals(after)).toBe(false);
});

test("キャンバスのリサイズが正常に行われる", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  const canvas = page.locator(CANVAS);
  const before = await canvas.boundingBox();

  await page.setViewportSize({ width: 500, height: 900 });
  await expect(async () => {
    const after = await canvas.boundingBox();
    expect(after?.height).not.toBeCloseTo(before?.height ?? 0, 0);
  }).toPass();
});

for (const { id, value } of [
  { id: "combiButton1", value: "2" },
  { id: "weightButton1", value: "3" },
  { id: "amplitudeButton1", value: "50" },
  { id: "konstantButton2", value: "10" }
]) {
  test(`${id}を変更してリセットすると描画が変わる`, async ({ page }) => {
    const canvas = page.locator(CANVAS);
    // 時刻を進めた状態で比べると、振動数の違いも位置に現れる
    const run = async () => {
      await page.locator("#resetButton").click();
      await page.locator("#startButton").click();
      await page.waitForTimeout(700);
      await page.locator("#stopButton").click();
      await page.waitForTimeout(200);
      return canvas.screenshot();
    };
    const before = await run();

    await page.locator(".js-settings-modal-open").click();
    const input = page.locator(`#${id}`);
    if (id.startsWith("combi")) {
      await input.selectOption(value);
    } else {
      await input.fill(value);
    }
    await page.locator(".js-modal-close").first().click();
    const after = await run();

    expect(after.equals(before)).toBe(false);
  });
}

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

for (const [selector, value, expected] of [
  ["#konstantButton1", "", "0.1"],
  ["#weightButton1", "-2", "0.1"],
  ["#amplitudeButton2", "999", "200"]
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

test("組み合わせは定義された値だけを選べる", async ({ page }) => {
  await expect(page.locator("#combiButton1 option")).toHaveText([
    "1: 単独",
    "2: 並列",
    "3: 直列"
  ]);
});

test("canvasの説明が状態に合わせて更新される", async ({ page }) => {
  const description = page.locator("#defaultCanvas0_Description");
  await expect(description).toContainText("停止しています。");

  await page.locator("#startButton").click();
  await expect(description).toContainText("おもりは振動中です。");
});
