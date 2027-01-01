import { expect, test } from "@playwright/test";
import { ASYNC_SETUP_SIMULATIONS, isExternal } from "./helpers/async-setup.js";

// 画面サイズはテスト内で変えるため、1つの環境だけで確認する
test.skip(({ isMobile }) => isMobile, "デスクトップの環境だけで確認する");

for (const name of ASYNC_SETUP_SIMULATIONS) {
  test(`${name}: 読み込み中に画面サイズが変わっても例外が発生しない`, async ({
    page
  }) => {
    /** @type {string[]} */
    const errors = [];
    page.on("pageerror", ({ message }) => errors.push(message));

    // setupが素材の読み込みを待っている状態にするため、応答を保留する
    /** @type {() => void} */
    let finishLoading = () => {};
    const pending = new Promise((done) => {
      finishLoading = () => done(undefined);
    });
    await page.route(isExternal, async (route) => {
      await pending;
      await route.continue();
    });
    await page.addInitScript(() => {
      window.addEventListener("resize", () => {
        document.documentElement.dataset.resized = "true";
      });
    });

    // p5はイベントを登録してからsetupを呼ぶため、素材を読み込み始めた時点でresizeが届く
    const loadingStarted = page.waitForRequest((request) =>
      isExternal(new URL(request.url()))
    );
    await page.goto(`/vite/simulations/${name}/`, {
      waitUntil: "domcontentloaded"
    });
    await loadingStarted;
    await page.setViewportSize({ width: 800, height: 600 });
    await expect(page.locator("html")).toHaveAttribute("data-resized", "true");
    await expect(page.locator("#loadingSpinner")).toBeVisible();

    finishLoading();
    await expect(page.locator("#loadingSpinner")).toBeHidden({
      timeout: 30_000
    });
    expect(errors).toEqual([]);
  });
}
