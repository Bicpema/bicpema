import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/cellophane/";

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

test("スマートフォン幅で設定ボタンとグラフが画面内に収まる", async ({
  page
}) => {
  await page.setViewportSize({ width: 412, height: 839 });

  await expect(page.locator(".js-settings-modal-open")).toBeInViewport({
    ratio: 1
  });
  // 凡例はグラフのcanvas内に描画されるため、グラフが画面幅いっぱいに広がることを確認する
  await Promise.all(
    ["#graphChart", "#cmfGraphChart"].map(async (selector) => {
      const chart = page.locator(selector);
      await expect(chart).toBeInViewport({ ratio: 1 });
      await expect
        .poll(async () => (await chart.boundingBox())?.width)
        .toBeGreaterThan(380);
    })
  );
});

for (const viewport of [
  { width: 839, height: 412 },
  { width: 667, height: 375 }
]) {
  test(`横向き（${viewport.width}×${viewport.height}）でグラフの高さが確保される`, async ({
    page
  }) => {
    await page.setViewportSize(viewport);

    await Promise.all(
      ["#graphChart", "#cmfGraphChart"].map(async (selector) => {
        const chart = page.locator(selector);
        await expect(chart).toBeInViewport({ ratio: 1 });
        await expect
          .poll(async () => (await chart.boundingBox())?.height)
          .toBeGreaterThan(220);
      })
    );
  });
}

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

test("枚数ごとの出射光の色を表示し、枚数を戻すと色も戻る", async ({ page }) => {
  // 描画が重くGPUのない環境では1回の操作に時間がかかるため、上限を延ばす
  test.setTimeout(180_000);
  // 色の変更とその読み取りを1回の評価にまとめ、フレームの待ち時間を減らす
  const colors = await page.evaluate(() => {
    const slider = /** @type {HTMLInputElement} */ (
      document.getElementById("cellophaneCountSlider")
    );
    const swatch = /** @type {HTMLElement} */ (
      document.getElementById("transmittedColor")
    );
    return ["1", slider.max, "1"].map((count) => {
      slider.value = count;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      return swatch.style.background;
    });
  });

  expect(colors[1]).not.toBe(colors[0]);
  expect(colors[2]).toBe(colors[0]);
});
