import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/3d-strata-csv/";
// 末尾の空行は読み込み時に無視される
const CSV = `地点名,y方向,x方向,堆積物の上端の深さ,堆積物の下端の深さ,岩相の種類
地点A,35.6586,139.7454,0,5,砂岩層
,,,5,12,泥岩層
地点B,35.6812,139.7671,0,8,れき岩層
`;

/**
 * キャンバスに重なるDOM要素を隠して、描画内容だけを撮影する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 */
function captureCanvas(page) {
  return page.locator(CANVAS).screenshot({
    style: "#buttonParent, input[type=file] { visibility: hidden !important; }"
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("凡例とCSVの例を開閉できる", async ({ page }) => {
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
});

test("単位と手動設定の切り替えで入力欄の状態が変わる", async ({ page }) => {
  await page.locator(".data-register-modal-open").click();
  const widthSetting = page.locator("#setWidthParent");
  const depthMax = page.locator("#depthDirectionMaxInput");
  await expect(widthSetting).toBeHidden();
  await expect(depthMax).toBeDisabled();

  await page.locator("#unitSelect").selectOption("meter");
  await expect(widthSetting).toBeVisible();

  await page.locator("#setRadioParent input[value=manual]").check();
  await expect(depthMax).toBeEnabled();

  await page.locator("#setRadioParent input[value=auto]").check();
  await expect(depthMax).toBeDisabled();
});

test("CSVファイルを読み込むと地点が登録され描画が変わる", async ({ page }) => {
  const before = await captureCanvas(page);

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
  await expect
    .poll(async () => (await captureCanvas(page)).equals(before))
    .toBe(false);
});

test("記号を含む地点名でも、選択と編集画面で同じ名前を扱える", async ({
  page
}) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const name = "A&B<1>#%";
  await page.locator("input[type=file]").setInputFiles({
    name: "strata.csv",
    mimeType: "text/csv",
    // 末尾に改行がない場合も最終行まで読み込む
    buffer: Buffer.from(
      `地点名,y方向,x方向,上端,下端,岩相\n${name},35.6586,139.7454,0,5,砂岩層`
    )
  });
  await page.locator(".data-register-modal-open").click();
  await page.locator('#dataRegisterModal a[href="#planeDataRegister"]').click();
  await page.locator("#firstPlaceSelect").selectOption(name);
  await page
    .locator('#dataRegisterModal a[href="#placePointDataRegister"]')
    .click();

  const popupPromise = page.waitForEvent("popup");
  await page.locator("#placeDataInput1").click();
  const popup = await popupPromise;

  await expect(popup).toHaveTitle(`${name}のデータを編集`);
  await expect(popup.locator("#td2Input1")).toHaveValue("5");
  expect(errors).toEqual([]);
});

test("スクリーンショットボタンで画像をダウンロードする", async ({ page }) => {
  const download = page.waitForEvent("download");

  await page.locator("#screenshotButton").click();

  expect((await download).suggestedFilename()).toBe("screenshot.png");
});

test("地点名に含まれるHTMLは解釈せず、文字のまま表示する", async ({ page }) => {
  const name = "<b>地点</b>";
  await page.locator("input[type=file]").setInputFiles({
    name: "strata.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(
      `地点名,y方向,x方向,上端,下端,岩相\n${name},35.6586,139.7454,0,5,砂岩層\n`
    )
  });
  await page.locator(".data-register-modal-open").click();

  const button = page.locator("#placeDataInput1");
  await expect(button).toHaveText(`${name}のデータを編集`);
  await expect(button.locator("b")).toHaveCount(0);
  await expect(
    page.locator("#firstPlaceSelect option", { hasText: name })
  ).toHaveCount(1);
});

/**
 * CSVファイルを選択する。
 * @param {import("@playwright/test").Page} page - Playwrightのページ
 * @param {string} text - CSVの内容
 */
function loadCsv(page, text) {
  return page.locator("input[type=file]").setInputFiles({
    name: "strata.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(text)
  });
}

test("不正なCSVは取り込まず、理由を表示する", async ({ page }) => {
  await loadCsv(page, CSV);
  const options = page.locator("#firstPlaceSelect option");
  await expect(options).toHaveText(["-", "地点A", "地点B"]);

  await loadCsv(page, "見出し\n地点C,abc,139,0,5,砂岩層\n");
  const error = page.locator("#csvError");
  await expect(error).toContainText("地点「地点C」");
  await expect(options).toHaveText(["-", "地点A", "地点B"]);

  await loadCsv(page, "見出し\n地点D,35,139,0,5,砂岩層\n");
  await expect(error).toBeHidden();
  await expect(options).toHaveText(["-", "地点D"]);
  await expect(
    page.locator("#placePointNameInput input[type=number]")
  ).toHaveCount(2);
});

test("手動設定の幅と深さは確定時に補正する", async ({ page }) => {
  await loadCsv(page, CSV);
  await page.locator(".data-register-modal-open").click();
  await page.locator("#unitSelect").selectOption("meter");
  await page.locator("#setRadioParent input[value=manual]").check();
  const width = page.locator("#widthDirectionInput");
  const max = page.locator("#depthDirectionMaxInput");
  const min = page.locator("#depthDirectionMinInput");

  await width.fill("-1");
  await width.blur();
  await expect(width).toHaveValue("0.001");

  await max.fill("5");
  await max.blur();
  await min.fill("8");
  await min.blur();
  await expect(min).toHaveValue("8");
  await expect(max).toHaveValue("9");
});

test("子画面の深さは範囲内へ補正し、上端と下端を逆転させない", async ({
  page
}) => {
  await loadCsv(page, CSV);
  await page.locator(".data-register-modal-open").click();
  await page
    .locator('#dataRegisterModal a[href="#placePointDataRegister"]')
    .click();
  const popupPromise = page.waitForEvent("popup");
  await page.locator("#placeDataInput1").click();
  const popup = await popupPromise;
  await popup.locator("#trAddButton").click();
  const row = popup.locator("#tablebody tr").last();
  const top = row.locator("input").nth(0);
  const bottom = row.locator("input").nth(1);

  await top.fill("20000");
  await top.blur();
  await expect(top).toHaveValue("10000");
  await expect(bottom).toHaveValue("10000");

  await bottom.fill("");
  await bottom.blur();
  await expect(bottom).toHaveValue("0");
  await expect(top).toHaveValue("0");
});
