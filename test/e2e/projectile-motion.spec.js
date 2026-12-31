import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";
import {
  countDraws,
  expectDrawRunning,
  expectDrawStopped
} from "./helpers/draw-count.js";

const PATH = "/vite/simulations/projectile-motion/";

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style:
      "button, bicpema-settings-button, input, label { visibility: hidden !important; }"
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

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
  await page.waitForLoadState("networkidle");
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("開始と一時停止でボタンが入れ替わり、玉の動きが切り替わる", async ({
  page
}) => {
  const start = page.locator("#startButton");
  const stop = page.locator("#stopButton");
  await expect(start).toBeVisible();
  await expect(stop).toBeHidden();
  const initial = await captureCanvas(page);

  await start.click();
  await expect(start).toBeHidden();
  await expect(stop).toBeVisible();
  await expectCanvasChanged(page, initial);

  await stop.click();
  await expect(start).toBeVisible();
  await expect(stop).toBeHidden();
  await expectCanvasStill(page);
});

test("リセットで描画が初期状態に戻る", async ({ page }) => {
  const initial = await captureCanvas(page);
  await page.locator("#startButton").click();
  await expectCanvasChanged(page, initial);

  await page.locator("#resetButton").click();

  await expect(page.locator("#startButton")).toBeVisible();
  await expectCanvasRestored(page, initial);
});

for (const { name, id } of [
  { name: "赤玉の高さ", id: "heightInput1" },
  { name: "青玉の高さ", id: "heightInput2" }
]) {
  test(`${name}を変更すると描画が変わる`, async ({ page }) => {
    const before = await captureCanvas(page);

    await page.locator(`#${id}`).fill("200");

    await expectCanvasChanged(page, before);
  });
}

test("赤玉の角度を変更すると軌跡が変わる", async ({ page }) => {
  // 時間の経過によらず比較できるよう、十分な時間の後の軌跡を比べる
  const run = async () => {
    await page.locator("#startButton").click();
    await page.waitForTimeout(1000);
    await page.locator("#stopButton").click();
    return captureCanvas(page);
  };
  const before = await run();
  await page.locator("#resetButton").click();

  await page.locator("#angleInput1").fill("80");
  const after = await run();

  expect(after.equals(before)).toBe(false);
});

for (const { name, id, value } of [
  { name: "速さ", id: "speedInput1", value: "60" },
  { name: "重さ", id: "weightInput1", value: "50" },
  { name: "空気抵抗係数", id: "dragInput1", value: "5" }
]) {
  test(`${name}を変更して再生すると軌跡が変わる`, async ({ page }) => {
    // 空気抵抗がある状態で比べると、重さの違いも軌跡に現れる
    await page.locator("#dragInput1").fill("1");
    const run = async () => {
      await page.locator("#startButton").click();
      await page.waitForTimeout(1000);
      await page.locator("#stopButton").click();
      return captureCanvas(page);
    };
    const before = await run();

    await page.locator("#resetButton").click();
    await page.locator(`#${id}`).fill(value);
    const after = await run();

    expect(after.equals(before)).toBe(false);
  });
}

test("空欄の入力があっても例外を出さずに再生できる", async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.locator("#speedInput1").fill("");
  await page.locator("#weightInput1").fill("");
  await page.locator("#dragInput1").fill("");
  const initial = await captureCanvas(page);

  await page.locator("#startButton").click();

  await expectCanvasChanged(page, initial);
  expect(errors).toEqual([]);
});

for (const [selector, value, expected] of [
  ["#speedInput1", "", "0"],
  ["#angleInput1", "120", "90"],
  ["#weightInput2", "0", "0.1"],
  ["#dragInput2", "-1", "0"]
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
