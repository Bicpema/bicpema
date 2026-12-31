import { test, expect } from "@playwright/test";

// 読み込み直後は停止しているシミュレーションを試行対象にする
const SIMULATIONS = ["free-fall", "spring", "lens"];
const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 720 },
  { name: "mobile", width: 375, height: 667 }
];

test.skip(
  process.platform !== "linux",
  "基準画像はLinuxのPlaywrightイメージで作成しているため"
);

for (const simulation of SIMULATIONS) {
  for (const viewport of VIEWPORTS) {
    test(`${simulation}の初期表示（${viewport.name}）`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(`/vite/simulations/${simulation}/`);
      await expect(page.locator("#loadingSpinner")).toBeHidden();
      await page.evaluate(() => document.fonts.ready);

      await expect(page).toHaveScreenshot(`${simulation}-${viewport.name}.png`);
    });
  }
}
