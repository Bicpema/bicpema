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

const CSV = `地点名,y方向,x方向,堆積物の上端の深さ,堆積物の下端の深さ,岩相の種類
地点A,35.6586,139.7454,0,5,砂岩層
,,,5,12,泥岩層
地点B,35.6812,139.7671,0,8,れき岩層
`;

/** 渡されたファイルの文字列を、読み込みの完了と同時に返すFileReader（newで呼ばれる） */
function MockFileReader() {
  const reader = {
    result: new ArrayBuffer(0),
    readAsArrayBuffer: (/** @type {string} */ text) => {
      reader.result = new TextEncoder().encode(text).buffer;
    },
    addEventListener: (
      /** @type {string} */ _type,
      /** @type {() => void} */ listener
    ) => listener()
  };
  return reader;
}

beforeEach(async () => {
  vi.stubGlobal("FileReader", MockFileReader);
  page = await openSimulation("3d-strata-csv");
  page.settle();
});

/**
 * ファイルを選ぶ。
 * @param {string} text - ファイルの内容
 * @param {string} [type] - ファイルの種類
 */
function loadFile(text, type = "text") {
  const input = page.get("input[type=file]");
  input.files = [{ type, file: text }];
  input.dispatchEvent(new Event("change"));
}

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

it("データの登録画面・凡例・CSVの例を開閉できる", () => {
  expectModalToggles(page, {
    open: ".data-register-modal-open",
    modal: "#dataRegisterModal"
  });
  expectModalToggles(page, {
    open: ".csv-example-modal-open",
    modal: "#csvExampleModal",
    close: ".csv-example-modal-close"
  });
  page.click(".legend-offcanvas-open");
  page.click("#legendOffCanvas .offcanvas-close");
});

it("CSVを読み込むと、地点が登録され描画が変わる", () => {
  expectDrawingToChange(page, () => loadFile(CSV));
  expect(optionsOf("#firstPlaceSelect")).toEqual(["-", "地点A", "地点B"]);
  expect(page.window.loadLayers("地点A")).toHaveLength(2);
});

it("不正なCSVは取り込まず、理由を表示する", () => {
  loadFile(CSV);
  loadFile("見出し\n地点C,abc,139,0,5,砂岩層\n");
  expect(page.text("#csvError")).toContain("地点「地点C」");
  expect(optionsOf("#firstPlaceSelect")).toEqual(["-", "地点A", "地点B"]);

  loadFile("見出し\n地点D,35,139,0,5,砂岩層\n");
  expect(page.isVisible("#csvError")).toBe(false);
  expect(optionsOf("#firstPlaceSelect")).toEqual(["-", "地点D"]);

  loadFile("", "image");
  expect(page.text("#csvError")).toContain("テキスト形式のCSV");
});

it("手動設定では入力欄が有効になり、自動設定に戻すと無効になる", () => {
  loadFile(CSV);
  page.settle();
  page.click(".data-register-modal-open");
  const max = page.get("#depthDirectionMaxInput");
  expect(page.isVisible("#setWidthParent")).toBe(false);
  page.fill("#unitSelect", "meter");
  expect(page.isVisible("#setWidthParent")).toBe(true);
  page.settle();

  page.click("#setRadioParent input[value=manual]");
  expect(max.disabled).toBe(false);
  expect(page.fill("#widthDirectionInput", "-1")).toBe("0.001");
  page.fill("#widthDirectionInput", "100");
  page.fill("#depthDirectionMaxInput", "5");
  expect(page.fill("#depthDirectionMinInput", "8")).toBe("8");
  expect(max.value).toBe("9");
  page.settle();

  page.click("#setRadioParent input[value=auto]");
  expect(max.disabled).toBe(true);
  page.fill("#unitSelect", "latlng");
  expect(page.isVisible("#setWidthParent")).toBe(false);
});

it("3地点と地層の組を選ぶと、面を描く", () => {
  loadFile(
    `見出し
A,35,139,0,5,砂岩層
B,36,139,1,6,砂岩層
C,35,140,2,7,砂岩層
`
  );
  page.fill("#firstPlaceSelect", "A");
  page.fill("#secondPlaceSelect", "B");
  page.fill("#thirdPlaceSelect", "C");
  expect(placeNames()).toEqual(["A", "B", "C"]);
  expectDrawingToChange(page, () => {
    page.click("#strataAddButton");
    page.fill("#select1-1", "砂岩層");
  });
  expect(optionsOf("#select3-1")).toEqual(["1m-6m"]);

  page.click("#strataRemoveButton");
  expect(strataCount()).toBe(0);
  page.fill("#firstPlaceSelect", "-");
  expect(placeNames()[0]).toBe("-");
});

it.each(["A&B<1>#%", "<b>地点</b>"])(
  "地点名「%s」を、選択欄と編集画面で文字のまま扱う",
  (name) => {
    loadFile(`見出し\n${name},35.6586,139.7454,0,5,砂岩層\n`);
    expect(page.text("#placeDataInput1")).toBe(`${name}のデータを編集`);
    expect(page.get("#placeDataInput1").querySelector("b")).toBeNull();
    page.fill("#firstPlaceSelect", name);
    expect(page.text("#firstPlaceName")).toBe(name);

    page.click("#placeDataInput1");
    expect(page.window.open.mock.calls[0][0]).toBe(
      `/vite/simulations/3d-strata-csv/setWindow.html?${encodeURIComponent(name)}`
    );
  }
);

it("地点を手で追加・削除し、子画面の地層を反映できる", () => {
  page.click("#placeAddButton");
  page.window.submit(["地点1", [["0", "5", "砂岩層"]]]);
  expect(page.window.loadLayers("地点1")).toEqual([["0", "5", "砂岩層"]]);
  page.click("#placeRemoveButton");
  expect(optionsOf("#firstPlaceSelect")).toEqual(["-"]);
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
  page = await openSimulation("3d-strata-csv", {
    file: "setWindow.html",
    globals: { opener }
  });
  page.window.dispatchEvent(new Event("load"));
  page.settle();
  return opener;
}

it("子画面は、親画面の地層を読み込み、編集した内容を渡す", async () => {
  const opener = await openChildWindow([[0, 5, "砂岩層"]]);
  expect(page.text("#placeName")).toBe("A&B<1>#%のデータを編集");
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
  page = await openSimulation("3d-strata-csv", { file: "setWindow.html" });
  page.window.dispatchEvent(new Event("load"));
  expect(page.window.alert).toHaveBeenCalledWith("親ウィンドウがありません。");
});
