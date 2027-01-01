import { test, expect } from "@playwright/test";
import { stableCanvasImage } from "./helpers/canvas.js";

const PATH = "/vite/simulations/air-column/";
const CANVAS = "#defaultCanvas0";

/**
 * キャンバスの描画内容を取得する。重なっているボタンや設定パネルを含めないため、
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

test("開始で定在波が振動し、一時停止で止まり、リセットで初期状態に戻る", async ({
  page
}) => {
  const button = page.locator("#playPauseButton");
  const initial = await stableCanvasImage(page, () => readCanvas(page));
  await expect(button).toHaveText("開始");

  await button.click();
  await expect(button).toHaveText("一時停止");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await button.click();
  await expect(button).toHaveText("再開");
  await page.waitForTimeout(100);
  const stopped = await readCanvas(page);
  await page.waitForTimeout(300);
  expect(await readCanvas(page)).toBe(stopped);

  await page.locator("#resetButton").click();
  await expect(button).toHaveText("開始");
  await expect.poll(() => readCanvas(page)).toBe(initial);
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await page.locator("#settingsModal .js-modal-close").click();
  await expect(modal).toBeHidden();
});

test("閉管の倍振動数は1から9までの奇数で変化する", async ({ page }) => {
  const display = page.locator("#mnDisplay");
  const initial = await stableCanvasImage(page, () => readCanvas(page));
  await page.locator("#toggleModal").click();

  await page.locator("#mnPlusBtn").click();
  await expect(display).toHaveText("3");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await page.locator("#mnPlusBtn").click({ clickCount: 4 });
  await expect(display).toHaveText("9");

  await page.locator("#mnMinusBtn").click({ clickCount: 5 });
  await expect(display).toHaveText("1");
});

test("開管では倍振動数が1ずつ変化し、閉管に戻すと奇数になる", async ({
  page
}) => {
  const display = page.locator("#mnDisplay");
  const initial = await stableCanvasImage(page, () => readCanvas(page));
  await page.locator("#toggleModal").click();

  await page.locator("#typeSelect").selectOption("open");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);
  await page.locator("#mnPlusBtn").click();
  await expect(display).toHaveText("2");

  await page.locator("#typeSelect").selectOption("closed");
  await expect(display).toHaveText("1");
});

test("管の長さは200から600の範囲で変化する", async ({ page }) => {
  const display = page.locator("#lDisplay");
  const initial = await stableCanvasImage(page, () => readCanvas(page));
  await page.locator("#toggleModal").click();

  await page.locator("#lplusBtn").click();
  await expect(display).toHaveText("450");
  await expect.poll(() => readCanvas(page)).not.toBe(initial);

  await page.locator("#lplusBtn").click({ clickCount: 4 });
  await expect(display).toHaveText("600");

  await page.locator("#lminusBtn").click({ clickCount: 9 });
  await expect(display).toHaveText("200");
});

test("設定を変えた後のリセットで、管の種類・倍振動数・長さが初期値に戻る", async ({
  page
}) => {
  const initial = await stableCanvasImage(page, () => readCanvas(page));
  await page.locator("#toggleModal").click();
  await page.locator("#typeSelect").selectOption("open");
  await page.locator("#mnPlusBtn").click();
  await page.locator("#lplusBtn").click();
  await page.locator(".js-modal-close").first().click();

  await page.locator("#resetButton").click();

  await expect(page.locator("#typeSelect")).toHaveValue("closed");
  await expect(page.locator("#mnDisplay")).toHaveText("1");
  await expect.poll(() => readCanvas(page)).toBe(initial);
});

test("setupより先に画面サイズが変わっても表示される", async ({ page }) => {
  // loadを保留してp5のsetupを遅らせ、その間に画面サイズを変える
  const { promise: released, resolve: release } = Promise.withResolvers();
  await page.route("**/hold.png", async (route) => {
    await released;
    await route.fulfill({ status: 404 });
  });
  await page.route(`**${PATH}`, async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body: body.replace("</body>", '<img src="/hold.png" hidden></body>')
    });
  });
  await page.goto(PATH, { waitUntil: "domcontentloaded" });

  const size = page.viewportSize();
  if (!size) throw new Error("画面サイズが指定されていません");
  await page.setViewportSize({ width: size.width, height: size.height - 50 });
  // resizeイベントが処理されるまで待つ
  await page.evaluate(() => {
    const { promise, resolve } = Promise.withResolvers();
    requestAnimationFrame(() => requestAnimationFrame(resolve));
    return promise;
  });
  release(null);

  await expect(page.locator("#loadingSpinner")).toBeHidden();
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("画面サイズを変えても例外が発生せず、波のレイヤーの大きさがキャンバスに揃う", async ({
  page
}) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
  const readSizes = () =>
    page
      .locator("canvas")
      .evaluateAll((elements) =>
        elements.map((element) => [
          /** @type {HTMLCanvasElement} */ (element).width,
          /** @type {HTMLCanvasElement} */ (element).height
        ])
      );
  /**
   * 画面サイズを変え、キャンバスとレイヤーの大きさが揃って変わるまで待つ。
   * @param {number} width - 画面の幅
   * @param {number} height - 画面の高さ
   */
  const resizeAndExpectSameSize = async (width, height) => {
    const before = String((await readSizes())[0]);
    await page.setViewportSize({ width, height });
    await expect
      .poll(async () => {
        const [canvas, ...layers] = (await readSizes()).map(String);
        return canvas !== before && layers.length === 1 && layers[0] === canvas;
      })
      .toBe(true);
  };

  await resizeAndExpectSameSize(600, 500);
  await resizeAndExpectSameSize(500, 700);
  expect(errors).toEqual([]);
});
