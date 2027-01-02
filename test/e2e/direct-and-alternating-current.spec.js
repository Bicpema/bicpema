import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("電圧や光らせるものの設定から、開始・一時停止・再開・リセットまで操作できる", async ({
  page
}) => {
  const sim = await openSimulation(page, "direct-and-alternating-current");

  await sim.openPanel();
  await sim.expectChange(() => page.locator("#dcVoltageInput").fill("7.1"));
  await sim.expectChange(() => page.locator("#acVoltageInput").fill("10"));
  await page.locator("#frequencyInput").fill("1");
  await expect(page.locator("#frequencyDisplay")).toHaveText("1.0 Hz");
  await sim.expectChange(() => page.locator("#resistanceInput").fill("20"));
  await sim.expectChange(() => page.locator("#loadLed").check());
  await sim.expectChange(() => page.locator("#electronInput").uncheck());
  await sim.closePanel();

  await sim.expectPlayback({ labels: ["開始", "一時停止", "再開"] });

  // グラフは再生操作ボタンと重ならない
  const [controls, ...graphs] = await Promise.all(
    ["#resetButton", "#dcGraphPanel", "#acGraphPanel"].map((id) =>
      page.locator(id).boundingBox()
    )
  );
  for (const graph of graphs) {
    expect((graph?.y ?? Infinity) + (graph?.height ?? 0)).toBeLessThanOrEqual(
      (controls?.y ?? 0) + 1
    );
  }

  await sim.expectResizable();
});
