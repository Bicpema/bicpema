import { defineConfig, devices } from "@playwright/test";

/**
 * E2Eテストの実行対象URLとブラウザーの起動サーバー。
 * `vite build` の成果物（static/vite/）を `vite preview` で配信し、
 * `scripts/verify-simulation-runtime.js` と同様にHugoサーバーなしで
 * `/vite/simulations/<name>/` に直接アクセスする。
 */
const PORT = 4173;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./test/e2e",
  // 画像比較テストはplaywright.visual.config.jsで実行する
  testIgnore: "visual/**",
  fullyParallel: true,
  // 1本の通しテストで操作を最初から最後まで続けるため、既定の30秒から延ばす
  timeout: 90_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry"
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] }
    },
    {
      name: "tablet",
      // iPadの定義は既定がWebKitのため、画面サイズとタッチ操作だけを使いChromiumで実行する
      use: { ...devices["iPad (gen 7)"], defaultBrowserType: "chromium" }
    }
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    // `/vite` 配下にはindex.htmlが存在しないため、起動確認は実在するシミュレーションページで行う
    url: `${BASE_URL}/vite/simulations/free-fall/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
  }
});
