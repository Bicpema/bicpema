import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectModalToggles,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("3d-strata");
  page.settle();
});

afterEach(closeSimulation);

it("読み込みが終わると、読み込み表示を消して描画する", () => {
  expect(page.isVisible("#loadingSpinner")).toBe(false);
  expect(page.calls.length).toBeGreaterThan(0);
});

it("画面サイズを変えても描画できる", () => {
  expectResizable(page);
});

it("スクリーンショットの画像をダウンロードする", async () => {
  /** @type {any[]} */
  const links = [];
  const createElement = page.document.createElement.bind(page.document);
  page.document.createElement = (/** @type {string} */ tag) => {
    const element = createElement(tag);
    if (tag === "a") links.push(element);
    return element;
  };
  page.click("#screenshotButton");
  await vi.waitFor(() => expect(links).toHaveLength(1));
  expect(links[0].download).toBe("screenshot.png");
  await vi.waitFor(() =>
    expect(page.get("#screenshotButton").disabled).toBe(false)
  );
});

/** 選んだ3地点の名前 */
const placeNames = () =>
  ["#firstPlaceName", "#secondPlaceName", "#thirdPlaceName"].map((id) =>
    page.text(id)
  );

/** 地層の組の数 */
const strataCount = () => page.get("#strataSelect").children.length;

/**
 * 選択欄の選択肢
 * @param {string} selector - セレクター
 */
const optionsOf = (selector) =>
  page.document
    .querySelectorAll(`${selector} option`)
    .map((option) => option.textContent);

it("データの登録画面と凡例を開閉できる", () => {
  expectModalToggles(page, {
    open: ".data-register-modal-open",
    modal: "#dataRegisterModal"
  });
  expect(page.isVisible("#collapse")).toBe(false);
  page.click(".collapse-toggle");
  expect(page.isVisible("#collapse")).toBe(true);
});

it("地点を追加・削除できる", () => {
  const places = () => page.get("#placePointNameInput").children.length;
  expect(places()).toBe(7);
  page.click("#placeAddButton");
  expect(places()).toBe(8);
  expect(optionsOf("#firstPlaceSelect")).toContain("地点8");
  page.click("#placeRemoveButton");
  expect(places()).toBe(7);
  for (let i = 0; i < 8; i++) page.click("#placeRemoveButton");
  expect(places()).toBe(0);
  page.settle();
});

it.each([
  ["#aSetButton", ["南白糸台小", "府中第六中", "飛田給小"], 2],
  ["#bSetButton", ["南白糸台小", "飛田給小", "石原小"], 2],
  ["#cSetButton", ["南白糸台小", "府中第四小", "警察学校"], 3],
  ["#dSetButton", ["府中第四小", "府中第二中", "警察学校"], 3]
])("%sで表示する地点と地層の組が切り替わる", (button, places, rows) => {
  expectDrawingToChange(page, () => page.click(button));
  expect(placeNames()).toEqual(places);
  expect(strataCount()).toBe(rows);

  page.click("#allSetButton");
  page.settle();
  expect(placeNames()).toEqual(["-", "-", "-"]);
  expect(strataCount()).toBe(0);
});

it("地点を選んで、地層の組を追加・削除できる", () => {
  page.fill("#firstPlaceSelect", "南白糸台小");
  page.fill("#secondPlaceSelect", "警察学校");
  page.fill("#thirdPlaceSelect", "府中第六中");
  page.click("#strataAddButton");
  expect(strataCount()).toBe(1);
  page.fill("#select1-1", "ローム層");
  expect(optionsOf("#select2-1")).toEqual(["-35m--34m"]);
  expect(optionsOf("#select3-1")).toEqual(["-44m--42m"]);
  expect(optionsOf("#select4-1")).toEqual(["-38m--35m"]);
  page.settle();
  page.click("#strataRemoveButton");
  expect(strataCount()).toBe(0);
});

it.each(["A&B<1>#%", "<b>地点</b>", ""])(
  "地点名「%s」を、選択欄と編集画面で文字のまま扱う",
  (name) => {
    page.type("#placeNameInput1 input", name);
    const shown = name || "地点1";
    expect(page.text("#placeDataInput1")).toBe(`${shown}のデータを編集`);
    expect(page.get("#placeDataInput1").querySelector("b")).toBeNull();
    expect(optionsOf("#firstPlaceSelect")[1]).toBe(shown);

    page.click("#placeDataInput1");
    expect(page.window.open.mock.calls[0][0]).toBe(
      `/vite/simulations/3d-strata/childWindow.html?${encodeURIComponent(shown)}`
    );
  }
);

it.each([
  ["緯度", 0, "100", "90"],
  ["緯度", 0, "", "0"],
  ["経度", 1, "-200", "-180"]
])(
  "%s（%i番目）の入力「%s」は、確定すると%sになる",
  (_name, index, value, expected) => {
    const inputs = page.document.querySelectorAll(
      "#placeNameInput1 input[type=number]"
    );
    inputs[index].id = "target";
    expect(page.fill("#target", value)).toBe(expected);
  }
);

it("子画面から渡された地層を、地点に反映する", () => {
  expect(page.window.loadLayers("警察学校")).toHaveLength(3);
  expectDrawingToChange(page, () =>
    page.window.submit(["警察学校", [["-60", "-10", "泥岩層"]]])
  );
  expect(page.window.loadLayers("警察学校")).toEqual([
    ["-60", "-10", "泥岩層"]
  ]);
});

/**
 * 子画面を開く。
 * @param {unknown[][]} layers - 親画面が渡す地層
 */
async function openChildWindow(layers) {
  const opener = {
    closed: false,
    loadLayers: vi.fn(() => layers),
    submit: vi.fn(),
    placeRefreshFunction: vi.fn(),
    firstPlaceSelectFunction: vi.fn(),
    secondPlaceSelectFunction: vi.fn(),
    thirdPlaceSelectFunction: vi.fn()
  };
  vi.stubGlobal("location", {
    search: `?${encodeURIComponent("A&B<1>#%")}`
  });
  page = await openSimulation("3d-strata", {
    file: "childWindow.html",
    globals: { opener }
  });
  page.window.dispatchEvent(new Event("load"));
  page.settle();
  return opener;
}

it("子画面は、親画面の地層を読み込み、編集した内容を渡す", async () => {
  const opener = await openChildWindow([[0, 5, "砂岩層"]]);
  expect(page.text("#place_name")).toBe("A&B<1>#%のデータを編集");
  expect(opener.loadLayers).toHaveBeenCalledWith("A&B<1>#%");
  expect(opener.submit).toHaveBeenLastCalledWith([
    "A&B<1>#%",
    [["0", "5", "砂岩層"]]
  ]);

  page.click("#trAddButton");
  page.fill("#td2Input2", "8");
  page.fill("#td3Select2", "泥岩層");
  page.settle();
  expect(opener.submit).toHaveBeenLastCalledWith([
    "A&B<1>#%",
    [
      ["0", "5", "砂岩層"],
      ["0", "8", "泥岩層"]
    ]
  ]);
});

it("子画面で行を削除すると、残りの層番号を振り直す", async () => {
  const opener = await openChildWindow([
    [0, 5, "砂岩層"],
    [5, 9, "泥岩層"]
  ]);
  page.click("#trRemoveButton1");
  page.settle();
  expect(page.text("#th2")).toBe("1層目");
  expect(opener.submit).toHaveBeenLastCalledWith([
    "A&B<1>#%",
    [["5", "9", "泥岩層"]]
  ]);
});

it("子画面の深さは範囲内へ補正し、上端と下端を逆転させない", async () => {
  await openChildWindow([]);
  page.click("#trAddButton");
  expect(page.fill("#td1Input1", "20000")).toBe("10000");
  expect(page.get("#td2Input1").value).toBe("10000");
  expect(page.fill("#td2Input1", "")).toBe("0");
  expect(page.get("#td1Input1").value).toBe("0");
});

it("親画面がない場合は、子画面で警告する", async () => {
  vi.stubGlobal("location", { search: "?A" });
  page = await openSimulation("3d-strata", { file: "childWindow.html" });
  page.window.dispatchEvent(new Event("load"));
  expect(page.window.alert).toHaveBeenCalledWith("親ウィンドウがありません。");
});
