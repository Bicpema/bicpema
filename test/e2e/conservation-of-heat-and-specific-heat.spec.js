import { test, expect } from "@playwright/test";
import { stableCanvasImage } from "./helpers/canvas.js";

const PATH = "/vite/simulations/conservation-of-heat-and-specific-heat/";
// p5.jsが生成するメインキャンバスのid
const CANVAS = "#defaultCanvas0";

/**
 * p5とグラフのキャンバスの描画内容を取得する。重なっているDOM要素の影響を受けないようにする。
 * @param {import("@playwright/test").Page} page
 */
const canvasImage = (page) =>
  page
    .locator(`${CANVAS}, #temperatureGraph`)
    .evaluateAll((canvases) =>
      canvases
        .map((canvas) => /** @type {HTMLCanvasElement} */ (canvas).toDataURL())
        .join()
    );

/**
 * グラフの生成を待ち、描画が変化しなくなった時点の描画内容を返す。
 * グラフは非同期で生成するため、待たずに取得すると空のcanvasになることがある。
 * @param {import("@playwright/test").Page} page
 */
const initialImage = async (page) => {
  // Chart.jsはグラフを生成するときにcanvasへstyleを設定する
  await expect(page.locator("#temperatureGraph")).toHaveAttribute(
    "style",
    /height/
  );
  return stableCanvasImage(page, () => canvasImage(page));
};

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("接触させると温度が変化し、接触前に戻すと初期状態になる", async ({
  page
}) => {
  const initial = await initialImage(page);

  await page.locator("#contactYes").check();
  await expect.poll(() => canvasImage(page)).not.toBe(initial);
  const contacted = await canvasImage(page);
  await expect.poll(() => canvasImage(page)).not.toBe(contacted);

  await page.locator("#contactNo").check();
  await expect.poll(() => canvasImage(page)).toBe(initial);
});

test("物質Aの種類を変更すると表示が変わる", async ({ page }) => {
  const initial = await initialImage(page);

  await page.locator("#matCu").check();

  await expect.poll(() => canvasImage(page)).not.toBe(initial);
});

test("物質Aの質量を変更すると表示が変わる", async ({ page }) => {
  const initial = await initialImage(page);

  await page.locator("#massHeavy").check();

  await expect.poll(() => canvasImage(page)).not.toBe(initial);
});

test.describe("スマートフォンの縦向き", () => {
  test.use({ viewport: { width: 412, height: 839 } });

  test("すべての選択肢が画面内にあり、設定パネルがシミュレーションを覆わない", async ({
    page
  }) => {
    const radios = page.getByRole("radio");
    await expect(radios).toHaveCount(8);
    await Promise.all(
      (await radios.all()).map((radio) =>
        expect(radio).toBeInViewport({ ratio: 1 })
      )
    );

    const canvas = await page.locator(CANVAS).boundingBox();
    const contact = await page.locator("#contactYes").boundingBox();
    expect(contact?.y).toBeGreaterThanOrEqual(
      (canvas?.y ?? 0) + (canvas?.height ?? Infinity)
    );
  });

  test("グラフをcanvasの下に画面幅で表示し、横向きでは重ねて表示する", async ({
    page
  }) => {
    const graph = page.locator("#temperatureGraphPanel");
    const canvas = page.locator(CANVAS);
    const stacked = async () => {
      const g = await graph.boundingBox();
      const c = await canvas.boundingBox();
      if (!g || !c) return false;
      return g.y >= c.y + c.height && g.width >= c.width;
    };
    await expect.poll(stacked).toBe(true);

    await page.setViewportSize({ width: 839, height: 412 });
    await expect.poll(stacked).toBe(false);

    await page.setViewportSize({ width: 412, height: 839 });
    await expect.poll(stacked).toBe(true);
  });
});
