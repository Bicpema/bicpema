import { expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";
import { openSimulation, test } from "./helpers/flow.js";

// 振り子の長さデータは外部（Dropbox）から取得するため、テストでは固定のCSVに差し替える
const DATA_URL = "**/pendulumData.csv*";
// 列の並びは実データに合わせ、長さは4列目に置く（100本分）
const CSV = [
  "a,b,c,length",
  ...Array.from({ length: 100 }, (_, i) => `0,0,0,${200 + i * 2}`)
].join("\n");

/**
 * 経過時間の表示を除いた、振り子が描かれる範囲の描画内容を取得する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @returns {Promise<string>} data URL
 */
function readPendulums(page) {
  return page.locator(CANVAS).evaluate((element) => {
    const canvas = /** @type {HTMLCanvasElement} */ (element);
    // 経過時間の表示（y=100）より下を切り出す
    const top = 150 * (canvas.width / canvas.clientWidth);
    const cropped = document.createElement("canvas");
    cropped.width = canvas.width;
    cropped.height = canvas.height - top;
    cropped.getContext("2d")?.drawImage(canvas, 0, -top);
    return cropped.toDataURL();
  });
}

test("長さの表を読み込み、操作しなくても振り子が動き続ける", async ({
  page
}) => {
  await page.route(DATA_URL, (route) =>
    route.fulfill({
      contentType: "text/csv",
      headers: { "access-control-allow-origin": "*" },
      body: CSV
    })
  );
  await openSimulation(page, "pendulum-wave");

  const first = await readPendulums(page);
  await expect.poll(() => readPendulums(page)).not.toBe(first);
  const second = await readPendulums(page);
  await expect.poll(() => readPendulums(page)).not.toBe(second);
});
