import { defineConfig, devices } from "@playwright/test";
import baseConfig from "./playwright.config.js";

/**
 * 画像比較テストの設定。
 * 描画はOSやフォントで変わるため、CIと同じPlaywrightのDockerイメージ上で実行する。
 */
export default defineConfig({
  ...baseConfig,
  testDir: "./test/e2e/visual",
  testIgnore: [],
  // 画面サイズはテスト内で指定し、基準画像もproject別に分けないため、デスクトップの1つだけで実行する
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // プラットフォーム名を付けず、基準画像をLinuxの1系統だけにする
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}"
});
