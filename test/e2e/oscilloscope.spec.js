import { test, expect } from "@playwright/test";

const PATH = "/vite/simulations/oscilloscope/";

/**
 * 開始ボタンをクリックし、マイク取得の失敗がコンソールに出力されるまで待つ。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
async function clickStartAndWaitForFailure(page) {
  const logged = page.waitForEvent(
    "console",
    (message) => message.type() === "error"
  );
  await page.locator("#startButton").click();
  await logged;
}

test("マイクの取得に失敗した場合は、開始ボタンで再試行できる", async ({
  page
}) => {
  // 許可を拒否された状態を再現し、マイクの取得を試みた回数を記録する
  let requestCount = 0;
  await page.exposeFunction("countMicRequest", () => {
    requestCount += 1;
  });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      await Reflect.get(window, "countMicRequest")();
      throw new DOMException("Permission denied", "NotAllowedError");
    };
  });
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();

  await clickStartAndWaitForFailure(page);
  expect(requestCount).toBe(1);

  await clickStartAndWaitForFailure(page);
  expect(requestCount).toBe(2);
});
