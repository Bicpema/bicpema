import { expect, test } from "@playwright/test";
import { ASYNC_SETUP_SIMULATIONS, isExternal } from "./helpers/async-setup.js";

test.skip(({ isMobile }) => isMobile, "デスクトップの環境だけで確認する");

for (const name of ASYNC_SETUP_SIMULATIONS) {
  test(`${name}: 画像を読み込めなくても起動する`, async ({ page }) => {
    /** @type {string[]} */
    const errors = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    // 計算に使うCSVは、読み込めないと起動しないため対象にしない
    await page.route(
      (url) => isExternal(url) && !url.pathname.endsWith(".csv"),
      (route) => route.abort()
    );

    await page.goto(`/vite/simulations/${name}/`);
    await expect(page.locator("#loadingSpinner")).toBeHidden({
      timeout: 30_000
    });
    expect(errors).toEqual([]);
  });
}
