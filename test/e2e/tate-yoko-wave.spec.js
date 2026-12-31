import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/tate-yoko-wave/";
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

/**
 * 指定した速度で1秒間に描画されたフレーム数を数える。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {string} speed - 速度スライダーの値
 * @returns {Promise<number>} フレーム数
 */
async function countFrames(page, speed) {
  await page.locator("#speedSlider").fill(speed);
  // 変更後のフレームレートが反映されるまで進めてから数える
  await page.clock.runFor(500);
  await page.evaluate(() => Reflect.set(window, "frameCounter", 0));
  await page.clock.runFor(1000);
  return page.evaluate(() => Reflect.get(window, "frameCounter"));
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("開始で波が進み、一時停止で止まり、リセットで初期状態に戻る", async ({
  page
}) => {
  const moveButton = page.locator("#playPauseButton");
  const initial = await readCanvas(page);

  await moveButton.click();
  await expect(moveButton).toHaveText("一時停止");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await moveButton.click();
  await expect(moveButton).toHaveText("開始");
  await page.waitForTimeout(200);
  const stopped = await readCanvas(page);
  await page.waitForTimeout(300);
  expect(await readCanvas(page)).toBe(stopped);

  await page.locator("#resetButton").click();
  await expect(moveButton).toHaveText("開始");
  await expect.poll(() => readCanvas(page)).toBe(initial);
});

test("速度スライダーで描画の速さが変わる", async ({ page }) => {
  // 時刻を制御して、実行環境の性能に左右されずにフレーム数を比較する
  await page.clock.install();
  await page.addInitScript(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function countedFillText(
      ...args
    ) {
      // 「縦波」の見出しは1フレームに1回描画される
      if (args[0] === "縦波") {
        Reflect.set(
          window,
          "frameCounter",
          (Reflect.get(window, "frameCounter") ?? 0) + 1
        );
      }
      return fillText.apply(this, args);
    };
  });
  await page.reload();
  await page.clock.runFor(1000);
  await expect(page.locator("#loadingSpinner")).toBeHidden();

  const slow = await countFrames(page, "10");
  const fast = await countFrames(page, "60");

  expect(slow).toBeGreaterThan(0);
  expect(fast).toBeGreaterThan(slow * 3);
});

test("停止中に画面サイズを変えて戻しても、同じ波形になる", async ({
  page
}, testInfo) => {
  test.fixme(
    testInfo.project.name === "mobile",
    "画面サイズを戻すとcanvasが画面より大きくなる（#1239）"
  );
  const moveButton = page.locator("#playPauseButton");
  const initial = await readCanvas(page);
  await moveButton.click();
  await expect.poll(() => readCanvas(page)).not.toBe(initial);
  await moveButton.click();
  await page.waitForTimeout(300);
  const stopped = await readCanvas(page);
  const size = page.viewportSize() ?? { width: 1280, height: 720 };

  await page.setViewportSize({ width: 800, height: 600 });
  await expect.poll(() => readCanvas(page)).not.toBe(stopped);
  await page.setViewportSize(size);

  await expect.poll(() => readCanvas(page)).toBe(stopped);
});

test("再生中に速度を変えても再生が続く", async ({ page }) => {
  await page.locator("#playPauseButton").click();
  await page.locator("#speedSlider").fill("60");
  const before = await readCanvas(page);

  await expect.poll(() => readCanvas(page)).not.toBe(before);
  await expect(page.locator("#playPauseButton")).toHaveText("一時停止");
});
