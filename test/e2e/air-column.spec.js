import { expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";
import { openSimulation, test } from "./helpers/flow.js";

const PATH = "/vite/simulations/air-column/";

// 画面サイズを変えたときに、p5.Graphicsのremove()で例外が発生する
test.use({
  knownError: "Cannot read properties of undefined (reading 'indexOf')"
});

/**
 * loadを保留してp5のsetupを遅らせ、その間に画面サイズを変えて開く。
 * @param {import("@playwright/test").Page} page - ページ
 */
async function openWithEarlyResize(page) {
  const size = page.viewportSize();
  if (!size) throw new Error("画面サイズが指定されていません");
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
  await page.unrouteAll();
  await page.setViewportSize(size);
}

test("管の種類・倍振動数・長さの設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  await openWithEarlyResize(page);
  const sim = await openSimulation(page, "air-column");

  await sim.openPanel();
  await sim.expectChange(() =>
    page.locator("#typeSelect").selectOption("open")
  );
  await sim.expectChange(() => page.locator("#mnPlusBtn").click());
  await expect(page.locator("#mnDisplay")).toHaveText("2");
  await sim.expectChange(() => page.locator("#lplusBtn").click());
  await sim.closePanel();
  await page.locator("#resetButton").click();
  await expect(page.locator("#typeSelect")).toHaveValue("closed");

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  await sim.expectResizable();
});
