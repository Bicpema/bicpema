import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

test("偏光板の配置の変更と、セロハンテープの組の追加・削除ができる", async ({
  page
}) => {
  test.slow();
  const sim = await openSimulation(page, "cellophane-color-2d-animation", {
    panel: "#simulationSettingModal",
    open: ".js-settings-modal-open"
  });
  // 行列計算のライブラリを読み込むまで、キャンバスには何も描かれない
  await sim.expectDrawn();
  await sim.openPanel();
  const parallel = await sim.stable();
  await page.locator("#polarizerSelect").selectOption("直交ニコル配置");
  await expect(page.locator("#afterColor")).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)"
  );
  await sim.stable();
  await sim.expectChange(() =>
    page.locator("#polarizerSelect").selectOption("平行ニコル配置")
  );
  await sim.expectImage(parallel);

  await sim.expectChange(() => page.locator("#cellophaneAddButton").click());
  await expect(page.locator("#cellophane-1")).toBeVisible();
  await sim.expectChange(() => page.locator("#rotateInput-1").fill("45"));
  await page.locator("#cellophaneRemoveButton").click();
  await expect(page.locator("#cellophane-1")).toHaveCount(0);
  await sim.closePanel();
});
