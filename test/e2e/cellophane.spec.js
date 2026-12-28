import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/cellophane/";
const CANVAS = "#defaultCanvas0";

// 毎フレーム900個の球を描画するためGPUのない環境では重く、描画面積を抑えて時間の上限も延ばす
test.use({ viewport: { width: 800, height: 600 } });
// 並列に実行すると描画がさらに遅くなるため、このファイル内のテストは順に実行する
test.describe.configure({ mode: "default" });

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
 * 指定したフレーム数だけ画面の更新を待つ。
 * @param {import("@playwright/test").Page} page
 * @param {number} count
 */
function waitForFrames(page, count) {
  return page.evaluate(
    (/** @type {number} */ frames) =>
      new Promise((resolve) => {
        let remaining = frames;
        const tick = () => {
          remaining -= 1;
          if (remaining > 0) requestAnimationFrame(tick);
          else resolve(undefined);
        };
        requestAnimationFrame(tick);
      }),
    count
  );
}

/**
 * 描画が変化しなくなるまで待ち、その時点の描画内容を返す。
 * 1フレームの描画に時間がかかる環境があるため、時間ではなくフレーム数で待つ。
 * @param {import("@playwright/test").Page} page
 */
async function stableCanvasImage(page) {
  let previous = await canvasImage(page);
  await expect(async () => {
    await waitForFrames(page, 5);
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
  test.slow();
  await page.goto(PATH);
  // 外部のCSVの読み込みを待つため、タイムアウトを延ばす
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
  await expect(page.locator("#graphChart")).toBeVisible();
  await expect(page.locator("#cmfGraphChart")).toBeVisible();
});

test("一時停止/開始ボタンで光線の動きが切り替わる", async ({ page }) => {
  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("一時停止");

  await button.click();
  await expect(button).toHaveText("開始");
  const paused = await stableCanvasImage(page);

  await button.click();
  await expect(button).toHaveText("一時停止");
  await expectCanvasToChange(page, paused);
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#simulationSettingModal");
  await expect(modal).toBeHidden();

  await page.locator(".js-settings-modal-open").click();
  await expect(modal).toBeVisible();

  await modal.locator(".js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

test("セロハンの枚数を変更すると表示と出射光の色が変わる", async ({ page }) => {
  const color = page.locator("#transmittedColor");
  const before = await color.getAttribute("style");

  await page.locator(".js-settings-modal-open").click();
  await page.locator("#cellophaneCountSlider").fill("5");

  await expect(page.locator("#cellophaneCountValue")).toHaveText("5");
  await expect(color).not.toHaveAttribute("style", String(before));
});

// 光線が動いていると常に描画が変化するため、一時停止してから操作の前後を比較する
for (const [name, selector] of [
  ["波動表現の切り替え", "#waveRepresentationButton"],
  ["赤の光線の表示切り替え", "#rButton"],
  ["緑の光線の表示切り替え", "#gButton"],
  ["青の光線の表示切り替え", "#bButton"]
]) {
  test(`${name}ボタンで描画が変化する`, async ({ page }) => {
    // 光線は画面外から1フレームに1ずつ進むため、開始直後に一時停止すると描画されない
    await waitForFrames(page, 90);
    const button = page.locator("#playPauseButton");
    await button.click();
    await expect(button).toHaveText("開始");
    const before = await stableCanvasImage(page);

    await page.locator(".js-settings-modal-open").click();
    await page.locator(selector).click();

    await expectCanvasToChange(page, before);
  });
}
