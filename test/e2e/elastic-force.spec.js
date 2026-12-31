import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/elastic-force/";

/**
 * p5とグラフのキャンバスの描画内容を取得する。
 * 操作部品がキャンバスに重なる場合があるため、スクリーンショットではなく描画内容を直接読み取る。
 * @param {import("@playwright/test").Page} page
 */
function canvasImage(page) {
  return page
    .locator(`${CANVAS}, #hookeGraph`)
    .evaluateAll((canvases) =>
      canvases
        .map((canvas) => /** @type {HTMLCanvasElement} */ (canvas).toDataURL())
        .join()
    );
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

/**
 * 仮想座標（幅1000）をページ上の座標に変換する。
 * @param {import("@playwright/test").Page} page
 * @param {number} x
 * @param {number} y
 */
async function toPagePoint(page, x, y) {
  const box = await page.locator(CANVAS).boundingBox();
  if (!box) throw new Error("キャンバスが表示されていません");
  const scale = box.width / 1000;
  return { x: box.x + x * scale, y: box.y + y * scale };
}

/**
 * 仮想座標の始点から終点までドラッグする。
 * ドラッグ位置を描画ループで反映するシミュレーションがあるため、離す前に時間を置く。
 * @param {import("@playwright/test").Page} page
 * @param {[number, number]} from
 * @param {[number, number]} to
 */
async function drag(page, from, to) {
  const start = await toPagePoint(page, ...from);
  const end = await toPagePoint(page, ...to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 5 });
  await page.waitForTimeout(200);
  await page.mouse.up();
  // ポインターが重なると強調表示される部品があるため、図形のない位置へ移動する
  await page.mouse.move(0, 0);
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  // 外部の画像の読み込みを待つため、タイムアウトを延ばす
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
  await page.waitForLoadState("networkidle");
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("設定パネルの開閉ができる", async ({ page }) => {
  const modal = page.locator("#settingsModal");
  await expect(modal).toBeHidden();

  await page.locator("#toggleModal").click();
  await expect(modal).toBeVisible();

  await modal.locator(".js-modal-close").first().click();
  await expect(modal).toBeHidden();
});

test("ばねの先端をドラッグすると伸び、リセットで自然長に戻る", async ({
  page
}) => {
  const before = await stableCanvasImage(page);

  // 自然長のときの先端は(280, 281)
  await drag(page, [280, 281], [400, 281]);
  expect(await stableCanvasImage(page)).not.toBe(before);

  await page.locator("#toggleModal").click();
  await page.locator("#resetButton").click();
  await expectCanvasToBe(page, before);
});

test("ばね定数を変更すると表示が変わる", async ({ page }) => {
  const before = await stableCanvasImage(page);

  await page.locator("#toggleModal").click();
  await page.locator("#springConstantInput").fill("50");

  await expect(page.locator("#springConstantDisplay")).toHaveText("50 N/m");
  await expectCanvasToChange(page, before);
});

/**
 * canvasに描いた文字を記録するようにして、ページを開き直す。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function recordCanvasText(page) {
  await page.addInitScript(() => {
    const texts = new Set();
    Reflect.set(window, "canvasTexts", texts);
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function record(...args) {
      texts.add(String(args[0]));
      return fillText.apply(this, args);
    };
  });
  await page.reload();
  await expect(page.locator("#loadingSpinner")).toBeHidden({ timeout: 30_000 });
}

test("ばねを縮めると、変位と F = kx の弾性力を表示する", async ({ page }) => {
  await recordCanvasText(page);

  // 自然長の先端(280, 281)から80px(20cm)縮める
  await drag(page, [280, 281], [200, 281]);
  await page.locator("#toggleModal").click();
  await page.locator("#springConstantInput").fill("50");
  await page.evaluate(() => Reflect.get(window, "canvasTexts").clear());

  // 表示中の変位と弾性力の組を読み取り、F = k|x|（k = 50 N/m）を確認する。
  // グラフとp5のどちらが先に文字を描くかは決まらないため、記録順に依存せず座標の形式で探す
  await expect
    .poll(async () => {
      const texts = await page.evaluate(() => [
        ...Reflect.get(window, "canvasTexts")
      ]);
      const match = texts
        .map((text) => /^\((-?[\d.]+), (-?[\d.]+)\)$/.exec(text))
        .findLast(Boolean);
      if (!match) return null;
      const [x, force] = [Number(match[1]), Number(match[2])];
      return (
        Math.abs(x + 20) < 0.5 && Math.abs(Math.abs(force) - 0.5 * -x) < 0.06
      );
    })
    .toBe(true);
});
