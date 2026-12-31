import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

const PLACE_HEADERS = "#firstPlaceName, #secondPlaceName, #thirdPlaceName";

// 3D描画が常に動き続けて操作の完了が遅れるため、描画面積を抑えて待ち時間を延ばす
test.use({ viewport: { width: 1000, height: 600 } });

test("凡例の表示、地点と地層の組の切り替え、地点の追加、子画面での編集ができる", async ({
  page
}) => {
  test.slow();
  const sim = await openSimulation(page, "3d-strata", {
    panel: "#dataRegisterModal",
    open: ".data-register-modal-open"
  });
  await sim.expectMoving();

  const legend = page.locator("#collapse");
  await expect(legend).toBeHidden();
  await page.locator(".collapse-toggle").click();
  await expect(legend).toBeVisible();
  await page.locator(".collapse-toggle").click();
  await expect(legend).toBeHidden();

  await page.locator("#cSetButton").click();
  await expect(page.locator(PLACE_HEADERS)).toHaveText([
    "南白糸台小",
    "府中第四小",
    "警察学校"
  ]);
  await expect(page.locator("#strataSelect > tr")).toHaveCount(3);
  await page.locator("#allSetButton").click();
  await expect(page.locator(PLACE_HEADERS)).toHaveText(["-", "-", "-"]);

  await sim.openPanel();
  await page.locator("#placeAddButton").click();
  await expect(page.locator("#placePointNameInput > *")).toHaveCount(8);
  const name = "A&B<1>#%";
  await page.locator("#placeNameInput1 input").first().pressSequentially(name);
  await page
    .locator('#dataRegisterModal a[href="#placePointDataRegister"]')
    .click();
  const popupPromise = page.waitForEvent("popup");
  await page.locator("#placeDataInput1").click();
  const popup = await popupPromise;
  await expect(popup).toHaveTitle(/A&B<1>#%.*のデータを編集/);
  await expect(popup.locator("#tablebody tr")).toHaveCount(4);
  await popup.locator("#trAddButton").click();
  await expect(popup.locator("#tablebody tr")).toHaveCount(5);
  await popup.close();
  await sim.closePanel();
});
