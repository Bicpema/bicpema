import { expect } from "@playwright/test";
import { openSimulation, test } from "./helpers/flow.js";

const CSV = `地点名,y方向,x方向,堆積物の上端の深さ,堆積物の下端の深さ,岩相の種類
地点A,35.6586,139.7454,0,5,砂岩層
,,,5,12,泥岩層
地点B,35.6812,139.7671,0,8,れき岩層
`;

test("CSVの読み込み、地点の選択、子画面での編集、画像の保存ができる", async ({
  page
}) => {
  test.slow();
  const sim = await openSimulation(page, "3d-strata-csv", {
    panel: "#dataRegisterModal",
    open: ".data-register-modal-open"
  });

  const legend = page.locator("#legendOffCanvas");
  await page.locator(".legend-offcanvas-open").click();
  await expect(legend).toBeInViewport();
  await legend.locator(".offcanvas-close").click();
  await expect(legend).not.toBeInViewport();

  const example = page.locator("#csvExampleModal");
  await page.locator(".csv-example-modal-open").click();
  await expect(example).toBeVisible();
  await example.locator(".csv-example-modal-close").last().click();
  await expect(example).toBeHidden();

  await page.locator("input[type=file]").setInputFiles({
    name: "strata.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(CSV)
  });
  await expect(page.locator("#firstPlaceSelect option")).toHaveText([
    "-",
    "地点A",
    "地点B"
  ]);
  await sim.expectDrawn();

  await sim.openPanel();
  await page.locator("#unitSelect").selectOption("meter");
  await page.locator("#setRadioParent input[value=manual]").check();
  await expect(page.locator("#depthDirectionMaxInput")).toBeEnabled();
  await page.locator("#setRadioParent input[value=auto]").check();
  await expect(page.locator("#depthDirectionMaxInput")).toBeDisabled();
  await page.locator('#dataRegisterModal a[href="#planeDataRegister"]').click();
  await page.locator("#firstPlaceSelect").selectOption("地点A");
  await expect(page.locator("#firstPlaceName")).toHaveText("地点A");

  await page
    .locator('#dataRegisterModal a[href="#placePointDataRegister"]')
    .click();
  const popupPromise = page.waitForEvent("popup");
  await page.locator("#placeDataInput1").click();
  const popup = await popupPromise;
  await expect(popup).toHaveTitle("地点Aのデータを編集");
  await expect(popup.locator("#td2Input1")).toHaveValue("5");
  await popup.close();
  await sim.closePanel();

  const download = page.waitForEvent("download");
  await page.locator("#screenshotButton").click();
  expect((await download).suggestedFilename()).toBe("screenshot.png");
});
