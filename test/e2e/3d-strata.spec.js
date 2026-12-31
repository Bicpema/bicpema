import { test, expect } from "@playwright/test";
import { CANVAS } from "./helpers/canvas.js";

const PATH = "/vite/simulations/3d-strata/";
const PLACE_HEADERS = "#firstPlaceName, #secondPlaceName, #thirdPlaceName";

// 3D描画が常に動き続けて操作の完了が遅れるため、描画面積を抑えて待ち時間を延ばす
test.use({ viewport: { width: 1000, height: 600 } });

test.beforeEach(async ({ page }) => {
  test.slow();
  await page.goto(PATH);
  await expect(page.locator("#loadingSpinner")).toBeHidden();
});

test("シミュレーションページが正常に表示される", async ({ page }) => {
  await expect(page.locator(CANVAS)).toBeVisible();
});

test("凡例の表示を切り替えられる", async ({ page }) => {
  const legend = page.locator("#collapse");
  await expect(legend).toBeHidden();

  await page.locator(".collapse-toggle").click();
  await expect(legend).toBeVisible();

  await page.locator(".collapse-toggle").click();
  await expect(legend).toBeHidden();
});

test("データの登録モーダルで地点の追加と削除ができる", async ({ page }) => {
  const modal = page.locator("#dataRegisterModal");
  const places = page.locator("#placePointNameInput > *");
  await page.locator(".data-register-modal-open").click();
  await expect(modal).toBeVisible();
  // 初期表示で7地点のテストデータが読み込まれている
  await expect(places).toHaveCount(7);

  await page.locator("#placeAddButton").click();
  await expect(places).toHaveCount(8);

  await page.locator("#placeRemoveButton").click();
  await expect(places).toHaveCount(7);

  await modal.locator(".modal-close-outline").click();
  await expect(modal).toBeHidden({ timeout: 15_000 });
});

for (const { button, places, rows } of [
  {
    button: "#aSetButton",
    places: ["南白糸台小", "府中第六中", "飛田給小"],
    rows: 2
  },
  {
    button: "#bSetButton",
    places: ["南白糸台小", "飛田給小", "石原小"],
    rows: 2
  },
  {
    button: "#cSetButton",
    places: ["南白糸台小", "府中第四小", "警察学校"],
    rows: 3
  },
  {
    button: "#dSetButton",
    places: ["府中第四小", "府中第二中", "警察学校"],
    rows: 3
  }
]) {
  test(`${button}で表示する地点と地層の組が切り替わる`, async ({ page }) => {
    await page.locator(button).click();

    await expect(page.locator(PLACE_HEADERS)).toHaveText(places);
    await expect(page.locator("#strataSelect > tr")).toHaveCount(rows);
  });
}

test("全体ボタンで地点の選択と地層の組が解除される", async ({ page }) => {
  await page.locator("#aSetButton").click();
  await expect(page.locator("#strataSelect > tr")).toHaveCount(2);

  await page.locator("#allSetButton").click();

  await expect(page.locator(PLACE_HEADERS)).toHaveText(["-", "-", "-"]);
  await expect(page.locator("#strataSelect > tr")).toHaveCount(0);
});

test("地点の選択と地層の組の追加・削除ができる", async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const rows = page.locator("#strataSelect > *");
  await page.locator(".data-register-modal-open").click();
  await page.locator('#dataRegisterModal a[href="#planeDataRegister"]').click();
  const before = await rows.count();
  for (const id of [
    "#firstPlaceSelect",
    "#secondPlaceSelect",
    "#thirdPlaceSelect"
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- 3か所を順に選択する
    await page.locator(id).selectOption({ index: 1 });
  }

  await page.locator("#strataAddButton").click();
  await expect(rows).toHaveCount(before + 1);
  await page.locator("#strataRemoveButton").click();

  await expect(rows).toHaveCount(before);
  expect(errors).toEqual([]);
});

test("記号を含む地点名でも、選択と編集画面で同じ名前を扱える", async ({
  page
}) => {
  /** @type {string[]} */
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const name = "A&B<1>#%";
  await page.locator(".data-register-modal-open").click();
  const input = page.locator("#placeNameInput1 input").first();
  await input.fill(name);
  await input.dispatchEvent("input");
  await page
    .locator('#dataRegisterModal a[href="#placePointDataRegister"]')
    .click();

  const popupPromise = page.waitForEvent("popup");
  await page.locator("#placeDataInput1").click();
  const popup = await popupPromise;

  await expect(popup).toHaveTitle(`${name}のデータを編集`);
  expect(errors).toEqual([]);
});

test("地点名に含まれるHTMLは解釈せず、文字のまま表示する", async ({ page }) => {
  const name = "<b>地点</b>";
  await page.locator(".data-register-modal-open").click();
  const input = page.locator("#placeNameInput1 input").first();
  await input.fill(name);
  await input.dispatchEvent("input");

  const button = page.locator("#placeDataInput1");
  await expect(button).toHaveText(`${name}のデータを編集`);
  await expect(button.locator("b")).toHaveCount(0);
  await expect(
    page.locator("#firstPlaceSelect option", { hasText: name })
  ).toHaveCount(1);
});

for (const [index, value, expected] of [
  [0, "100", "90"],
  [0, "", "0"],
  [1, "-200", "-180"]
]) {
  test(`${index === 0 ? "緯度" : "経度"}の入力「${value}」は${expected}へ補正する`, async ({
    page
  }) => {
    await page.locator(".data-register-modal-open").click();
    await page.locator("#placeAddButton").click();
    const input = page
      .locator("#placeNameInput1 input[type=number]")
      .nth(Number(index));
    await input.fill(String(value));
    await input.blur();

    await expect(input).toHaveValue(String(expected));
  });
}

test("子画面の深さは範囲内へ補正し、上端と下端を逆転させない", async ({
  page
}) => {
  await page.locator(".data-register-modal-open").click();
  await page.locator("#placeAddButton").click();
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
