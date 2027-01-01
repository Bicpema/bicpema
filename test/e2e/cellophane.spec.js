import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

// 3Dの描画は画面が大きいほど遅くなるため、描画面積を抑えて待ち時間を延ばす
test.use({ viewport: { width: 800, height: 600 } });

test("枚数と光線の表示の変更、一時停止と再開ができ、画面幅に合わせて配置が変わる", async ({
  page
}) => {
  test.slow();
  const sim = await openSimulation(page, "cellophane", {
    panel: "#simulationSettingModal",
    open: ".js-settings-modal-open"
  });
  const charts = ["#graphChart", "#cmfGraphChart"].map((id) =>
    page.locator(id)
  );
  await Promise.all(charts.map((chart) => expect(chart).toBeVisible()));

  const button = page.locator("#playPauseButton");
  await expect(button).toHaveText("一時停止");
  await sim.expectMoving();
  await button.click();
  await expect(button).toHaveText("開始");

  await sim.openPanel();
  const color = page.locator("#transmittedColor");
  const before = await color.getAttribute("style");
  await page.locator("#cellophaneCountSlider").fill("5");
  await expect(page.locator("#cellophaneCountValue")).toHaveText("5");
  await expect(color).not.toHaveAttribute("style", String(before));
  await sim.closePanel();

  // 枚数を変えると光線が作り直されるため、進めてから表示を切り替える
  await button.click();
  await sim.expectMoving();
  await page.waitForTimeout(1000);
  await button.click();
  await sim.openPanel();
  await sim.expectChange(() => page.locator("#rButton").click());
  await sim.expectChange(() =>
    page.locator("#waveRepresentationButton").click()
  );
  await sim.closePanel();

  for (const { size, dimension, min } of /** @type {const} */ ([
    { size: { width: 412, height: 839 }, dimension: "width", min: 380 },
    { size: { width: 839, height: 412 }, dimension: "height", min: 220 },
    { size: { width: 667, height: 375 }, dimension: "height", min: 220 }
  ])) {
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に操作する
    await page.setViewportSize(size);
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に確認する
    await expect(page.locator(".js-settings-modal-open")).toBeInViewport({
      ratio: 1
    });
    // oxlint-disable-next-line no-await-in-loop -- 同じ画面を順に確認する
    await Promise.all(
      charts.map(async (chart) => {
        await expect(chart).toBeInViewport({ ratio: 1 });
        await expect
          .poll(async () => (await chart.boundingBox())?.[dimension])
          .toBeGreaterThan(min);
      })
    );
  }
});
