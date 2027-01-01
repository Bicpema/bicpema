import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

const SIMULATIONS_DIR = resolve(import.meta.dirname, "../../vite/simulations");
const SIMULATIONS = readdirSync(SIMULATIONS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

/** 応答を保留し、ページのloadイベントを遅らせるための画像のパス */
const PENDING_IMAGE_PATH = "/pending-image.png";

// 画面サイズはテスト内で変えるため、1つの環境だけで確認する
test.skip(({ isMobile }) => isMobile, "デスクトップの環境だけで確認する");

for (const name of SIMULATIONS) {
  test(`${name}: 読み込み中に画面サイズが変わっても例外が発生しない`, async ({
    page
  }) => {
    /** @type {string[]} */
    const errors = [];
    page.on("pageerror", ({ message }) => errors.push(message));

    // p5はloadイベントの後にsetupを実行するため、画像の応答を保留して実行を遅らせる
    /** @type {() => void} */
    let finishLoading = () => {};
    const pending = new Promise((done) => {
      finishLoading = () => done(undefined);
    });
    await page.route(`**${PENDING_IMAGE_PATH}`, async (route) => {
      await pending;
      await route.abort();
    });
    await page.addInitScript((path) => {
      new Image().src = path;
      window.addEventListener("resize", () => {
        document.documentElement.dataset.resized = "true";
      });
    }, PENDING_IMAGE_PATH);

    await page.goto(`/vite/simulations/${name}/`, {
      waitUntil: "domcontentloaded"
    });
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
