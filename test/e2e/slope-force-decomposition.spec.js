import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/slope-force-decomposition/";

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

for (const [name, inputId, valueId, value, label] of [
  ["質量", "#massInput", "#massValue", "20", "20 kg"],
  ["斜面の角度", "#slopeAngleInput", "#slopeAngleValue", "45", "45°"]
]) {
  test(`${name}のスライダーを動かすと表示が変わる`, async ({ page }) => {
    const before = await stableCanvasImage(page);

    await page.locator("#toggleModal").click();
    await page.locator(inputId).fill(value);

    await expect(page.locator(valueId)).toHaveText(label);
    await expectCanvasToChange(page, before);
  });
}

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

/**
 * これから描かれる文字の中に、指定した文字がすべて現れることを確認する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {string[]} expected - 期待する文字
 */
async function expectCanvasText(page, expected) {
  await page.evaluate(() => Reflect.get(window, "canvasTexts").clear());
  await expect
    .poll(async () => {
      const texts = await page.evaluate(() =>
        [...Reflect.get(window, "canvasTexts")].join("\n").split("\n")
      );
      return expected.filter(
        (value) => !texts.some((text) => text.includes(value))
      );
    })
    .toEqual([]);
}

for (const { mass, angle, values } of [
  { mass: "10", angle: "30", values: ["98.0", "49.0", "84.9"] },
  { mass: "1", angle: "0", values: ["9.8", "0.0"] },
  { mass: "30", angle: "80", values: ["294.0", "289.5", "51.1"] }
]) {
  test(`質量${mass}kg・角度${angle}°の分力を表示する`, async ({ page }) => {
    await recordCanvasText(page);
    await page.locator("#toggleModal").click();

    await page.locator("#massInput").fill(mass);
    await page.locator("#slopeAngleInput").fill(angle);

    await expectCanvasText(page, values);
  });
}
