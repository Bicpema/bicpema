import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/normal-force/";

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
    .poll(async () => (await canvasImage(page)) !== before)
    .toBe(true);
}

/**
 * 描画内容が指定した内容に戻ることを確認する。
 * @param {import("@playwright/test").Page} page
 * @param {string} expected
 */
async function expectCanvasToBe(page, expected) {
  await expect
    .poll(async () => (await canvasImage(page)) === expected)
    .toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  // 外部の画像の読み込みを待つため、タイムアウトを延ばす
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("開始・一時停止ボタンの操作で物体の運動が切り替わる", async ({ page }) => {
  const start = page.locator("#startButton");
  const stop = page.locator("#stopButton");
  const before = await stableCanvasImage(page);
  await expect(stop).toBeHidden();

  await start.click();
  await expect(start).toBeHidden();
  await expect(stop).toBeVisible();
  await expectCanvasToChange(page, before);

  await stop.click();
  await expect(start).toBeVisible();
  await stableCanvasImage(page);

  await page.locator("#resetButton").click();
  await expectCanvasToBe(page, before);
});

test("表示パターンを切り替えると描画が変化する", async ({ page }) => {
  const first = await stableCanvasImage(page);

  await page.getByRole("button", { name: "2", exact: true }).click();
  await expectCanvasToChange(page, first);
  const second = await stableCanvasImage(page);

  await page.getByRole("button", { name: "3", exact: true }).click();
  await expectCanvasToChange(page, second);

  await page.getByRole("button", { name: "1", exact: true }).click();
  await expectCanvasToBe(page, first);
});

// 入力欄はp5.jsが生成しidを持たないため、生成順で指定する
for (const [name, index, value] of /** @type {const} */ ([
  ["坂の角度", 0, "40"],
  ["質量", 1, "5"],
  ["重力加速度", 2, "5"]
])) {
  test(`${name}を変更すると描画が変化する`, async ({ page }) => {
    const before = await stableCanvasImage(page);

    await page.locator('input[type="number"]').nth(index).fill(value);

    await expectCanvasToChange(page, before);
  });
}

test("入力欄が空欄や範囲外でも例外を出さずに再生できる", async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const inputs = page.locator('input[type="number"]');
  await inputs.nth(0).fill("");
  await inputs.nth(1).fill("-1");
  await inputs.nth(2).fill("");

  // 重力加速度が空欄の場合の扱いによらず、状態の切り替えと例外の有無を確認する
  await page.locator("#startButton").click();
  await expect(page.locator("#stopButton")).toBeVisible();
  await stableCanvasImage(page);

  expect(errors).toEqual([]);
});

for (const [selector, value, expected] of [
  ['input[type="number"] >> nth=0', "120", "89.9"],
  ['input[type="number"] >> nth=1', "-5", "0"],
  ['input[type="number"] >> nth=2', "", "0"]
]) {
  test(`${selector}の入力「${value}」は確定時に${expected}へ補正する`, async ({
    page
  }) => {
    const input = page.locator(selector);
    await input.fill(value);
    await input.blur();

    await expect(input).toHaveValue(expected);
  });
}
