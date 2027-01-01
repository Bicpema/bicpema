// element-function.js は仮想DOMメソッド管理専用のファイルです。

import type p5 from "p5";
import { state, STRATA_KINDS } from "./state.js";
import { DOM } from "./class.js";
import { parseStrataCsv, validateStrataCsv } from "./csv.js";
import { normalizeValue, normalizeOrderedPair } from "./input.js";
import { WIDTH_RANGE, DEPTH_RANGE } from "./constants.js";
import { createLazyImporter } from "@bicpema/lib/utils/lazy-import.js";
import { getSelectElement } from "@bicpema/lib/utils/dom.js";

const loadScreenshot = createLazyImporter(() => import("modern-screenshot"));

/**
 * p.select()・p.createSelect()が返すp5.Elementは、実際にはoption()メソッドを
 * 持つが、p5.jsの型定義には含まれていないため、ここで補って扱う。
 */
type SelectElement = p5.Element & {
  /**
   * 選択肢を追加する。
   * @param value - 選択肢の値
   * @param label - 表示ラベル（省略時は値を表示）
   * @returns p5の実装が返す値
   */
  option(value: string, label?: string): unknown;
};

/**
 * `document.getElementById(id)` の戻り値を非null型として取得するヘルパー。
 * このシミュレーションのテンプレートに常に存在する静的なDOM要素を取得する
 * 箇所でのみ使用する（存在しない場合は元の実装同様に例外が発生する）。
 * @param id - 取得したい要素のid
 * @returns
 */
export function requireElementById(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`要素が見つかりません: #${id}`);
  }
  return el;
}

/**
 * `getSelectElement(id)` の戻り値を非null型として取得するヘルパー。
 * このシミュレーションのテンプレートに常に存在する静的な`<select>`要素を
 * 取得する箇所でのみ使用する（存在しない場合は元の実装同様に例外が発生する）。
 * @param id - 取得したいselect要素のid
 * @returns
 */
function requireSelectElement(id: string): HTMLSelectElement {
  const el = getSelectElement(id);
  if (!el) {
    throw new Error(`select要素が見つかりません: #${id}`);
  }
  return el;
}

/**
 * スクリーンショットボタンが押されたときの処理。
 * modern-screenshotはボタン押下時に初めて動的importする。
 */
export function onScreenshotClick() {
  const button = document.getElementById(
    "screenshotButton"
  ) as HTMLButtonElement | null;
  if (button) button.disabled = true;
  loadScreenshot()
    .then(({ domToPng }) => domToPng(document.body))
    .then((dataUrl) => {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = "screenshot.png";
      a.click();
    })
    .catch((error) => {
      // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
      // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
      console.error("スクリーンショットの取得に失敗しました。", error);
    })
    .finally(() => {
      if (button) button.disabled = false;
    });
}

/**
 * 地点データが入力された時に動く処理。
 * @param p - p5インスタンス
 */
export function placeNameInputFunction(p: p5) {
  const placeNum = Object.keys(state.dataInputArr).length;

  for (let i = 0; i < placeNum; i++) {
    const place = "地点" + (i + 1);
    let placeName = state.dataInputArr[place].name.value();
    if (placeName === "") {
      placeName = place;
      state.dataInputArr[place].edit.elt.textContent =
        "地点" + (i + 1) + "のデータを編集";
    } else {
      state.dataInputArr[place].edit.elt.textContent =
        placeName + "のデータを編集";
    }
    /** 地点データ編集用の子ウィンドウを開く。 */
    // oxlint-disable-next-line unicorn/prefer-add-event-listener -- placeRefreshFunction等から繰り返し呼ばれるため、代入で単一ハンドラのみを保つ
    requireElementById("placeDataInput" + (i + 1)).onclick = () => {
      window.open(
        "/vite/simulations/3d-strata-csv/setWindow.html?" +
          encodeURIComponent(placeName),
        "window_name",
        "width=1000,height=500"
      );
    };
  }
  // 平面データの設定を常に更新
  placeRefreshFunction(p);
  firstPlaceSelectFunction(p);
  secondPlaceSelectFunction(p);
  thirdPlaceSelectFunction(p);
}

/**
 * 地点データの追加ボタンを押した時に動く処理。
 * @param p - p5インスタンス
 */
export function placeAddButtonFunction(p: p5) {
  const placeNum = Object.keys(state.dataInputArr).length;
  const newPlaceNum = placeNum + 1;
  const newDom = new DOM(newPlaceNum, p);
  const placeName = "地点" + newPlaceNum;

  state.dataInputArr[placeName] = {
    name: newDom.placeNameInput,
    data: { x: "", y: "" },
    edit: "",
    layer: ""
  };
  state.dataInputArr[placeName].data.x = newDom.xInput;
  state.dataInputArr[placeName].data.y = newDom.yInput;
  state.dataInputArr[placeName].edit = newDom.placeDataInput;

  /** 地点データ編集用の子ウィンドウを開く。 */
  // oxlint-disable-next-line unicorn/prefer-add-event-listener -- placeRefreshFunction等から繰り返し呼ばれるため、代入で単一ハンドラのみを保つ
  requireElementById("placeDataInput" + newPlaceNum).onclick = () => {
    window.open(
      "/vite/simulations/3d-strata-csv/setWindow.html?" +
        encodeURIComponent(placeName),
      "window_name",
      "width=1000,height=500"
    );
  };
  placeRefreshFunction(p);
}

/**
 * 地点データの削除ボタンを押した時に動く処理。
 * @param p - p5インスタンス
 */
export function placeRemoveButtonFunction(p: p5) {
  const placeNum = Object.keys(state.dataInputArr).length;
  if (placeNum > 0) {
    p.select("#placeNameInput" + placeNum)!.remove();
    p.select("#placeDataInput" + placeNum)!.remove();
    delete state.dataInputArr["地点" + placeNum];
  }
  placeRefreshFunction(p);
}

/**
 * 平面を構成する地層の組を追加するボタンを押した時の処理。
 * @param p - p5インスタンス
 */
export function strataAddButtonFunction(p: p5) {
  const nextTrNum = requireElementById("strataSelect").childElementCount + 1;
  p.createElement("tr")
    .parent("strataSelect")
    .id("tr-" + nextTrNum);
  p.createElement("th", nextTrNum + "組目")
    .parent("tr-" + nextTrNum)
    .class("border border-neutral-300 px-2 py-1 text-center")
    .id("th-" + nextTrNum);
  p.createElement("td")
    .parent("tr-" + nextTrNum)
    .class("border border-neutral-300 px-2 py-1")
    .id("td1-" + nextTrNum);
  const select1 = p
    .createSelect()
    .parent("td1-" + nextTrNum)
    .class("form-control")
    .id("select1-" + nextTrNum) as SelectElement;
  requireElementById("select1-" + nextTrNum).addEventListener("change", () =>
    strataSelectFunction(p)
  );
  for (let i = 0; i < STRATA_KINDS.length; i++) select1.option(STRATA_KINDS[i]);
  p.createElement("td")
    .parent("tr-" + nextTrNum)
    .class("border border-neutral-300 px-2 py-1")
    .id("td2-" + nextTrNum);
  p.createSelect()
    .parent("td2-" + nextTrNum)
    .class("form-control")
    .id("select2-" + nextTrNum);
  p.createElement("td")
    .parent("tr-" + nextTrNum)
    .class("border border-neutral-300 px-2 py-1")
    .id("td3-" + nextTrNum);
  p.createSelect()
    .parent("td3-" + nextTrNum)
    .class("form-control")
    .id("select3-" + nextTrNum);
  p.createElement("td")
    .parent("tr-" + nextTrNum)
    .class("border border-neutral-300 px-2 py-1")
    .id("td4-" + nextTrNum);
  p.createSelect()
    .parent("td4-" + nextTrNum)
    .class("form-control")
    .id("select4-" + nextTrNum);
  firstPlaceSelectFunction(p);
  secondPlaceSelectFunction(p);
  thirdPlaceSelectFunction(p);
}

/**
 * 平面を構成する地層の組を削除するボタンを押した時の処理。
 */
export function strataRemoveButtonFunction() {
  const strataSelect = requireElementById("strataSelect");
  if (strataSelect.childElementCount > 0 && strataSelect.lastChild) {
    strataSelect.removeChild(strataSelect.lastChild);
  }
}

/**
 * 平面を構成する1つ目の地点のデータに関連する処理。
 * @param p - p5インスタンス
 */
export function firstPlaceSelectFunction(p: p5) {
  const firstPlaceSelect = p.select("#firstPlaceSelect")!;
  const firstPlaceName = requireElementById("firstPlaceName");
  firstPlaceName.textContent = String(firstPlaceSelect.value());
  let placeName = String(firstPlaceSelect.value());
  for (const key in state.dataInputArr) {
    if (state.dataInputArr[key].name.value() === placeName) {
      placeName = key;
    }
  }
  const trNum = requireElementById("strataSelect").childElementCount;
  if (Object.keys(state.dataInputArr).length !== 0 && placeName !== "-") {
    const strataArr = state.dataInputArr[placeName].layer;
    for (let i = 0; i < trNum; i++) {
      const strataSelect = requireSelectElement("select2-" + (i + 1));
      while (strataSelect.childElementCount > 0) {
        strataSelect.remove(0);
      }
      const strataKind = p.select("#select1-" + (i + 1))!.value();
      const element = p.select("#select2-" + (i + 1)) as SelectElement;
      for (let j = 0; j < strataArr.length; j++) {
        if (strataKind === strataArr[j][2]) {
          element.option(strataArr[j][0] + "m-" + strataArr[j][1] + "m");
        }
      }
    }
  } else {
    for (let i = 0; i < trNum; i++) {
      const strataSelect = requireSelectElement("select2-" + (i + 1));
      while (strataSelect.childElementCount > 0) {
        strataSelect.remove(0);
      }
    }
  }
}

/**
 * 平面を構成する2つ目の地点のデータに関連する処理。
 * @param p - p5インスタンス
 */
export function secondPlaceSelectFunction(p: p5) {
  const secondPlaceSelect = p.select("#secondPlaceSelect")!;
  const secondPlaceName = requireElementById("secondPlaceName");
  secondPlaceName.textContent = String(secondPlaceSelect.value());
  let placeName = String(secondPlaceSelect.value());
  for (const key in state.dataInputArr) {
    if (state.dataInputArr[key].name.value() === placeName) {
      placeName = key;
    }
  }
  const trNum = requireElementById("strataSelect").childElementCount;
  if (Object.keys(state.dataInputArr).length !== 0 && placeName !== "-") {
    const strataArr = state.dataInputArr[placeName].layer;
    for (let i = 0; i < trNum; i++) {
      const strataSelect = requireSelectElement("select3-" + (i + 1));
      while (strataSelect.childElementCount > 0) {
        strataSelect.remove(0);
      }
      const strataKind = p.select("#select1-" + (i + 1))!.value();
      const element = p.select("#select3-" + (i + 1)) as SelectElement;
      for (let j = 0; j < strataArr.length; j++) {
        if (strataKind === strataArr[j][2]) {
          element.option(strataArr[j][0] + "m-" + strataArr[j][1] + "m");
        }
      }
    }
  } else {
    for (let i = 0; i < trNum; i++) {
      const strataSelect = requireSelectElement("select3-" + (i + 1));
      while (strataSelect.childElementCount > 0) {
        strataSelect.remove(0);
      }
    }
  }
}

/**
 * 平面を構成する3つ目の地点のデータに関連する処理。
 * @param p - p5インスタンス
 */
export function thirdPlaceSelectFunction(p: p5) {
  const thirdPlaceSelect = p.select("#thirdPlaceSelect")!;
  const thirdPlaceName = requireElementById("thirdPlaceName");
  thirdPlaceName.textContent = String(thirdPlaceSelect.value());
  let placeName = String(thirdPlaceSelect.value());
  for (const key in state.dataInputArr) {
    if (state.dataInputArr[key].name.value() === placeName) {
      placeName = key;
    }
  }
  const trNum = requireElementById("strataSelect").childElementCount;
  if (Object.keys(state.dataInputArr).length !== 0 && placeName !== "-") {
    const strataArr = state.dataInputArr[placeName].layer;
    for (let i = 0; i < trNum; i++) {
      const strataSelect = requireSelectElement("select4-" + (i + 1));
      while (strataSelect.childElementCount > 0) {
        strataSelect.remove(0);
      }
      const strataKind = p.select("#select1-" + (i + 1))!.value();
      const element = p.select("#select4-" + (i + 1)) as SelectElement;
      for (let j = 0; j < strataArr.length; j++) {
        if (strataKind === strataArr[j][2]) {
          element.option(strataArr[j][0] + "m-" + strataArr[j][1] + "m");
        }
      }
    }
  } else {
    for (let i = 0; i < trNum; i++) {
      const strataSelect = requireSelectElement("select4-" + (i + 1));
      while (strataSelect.childElementCount > 0) {
        strataSelect.remove(0);
      }
    }
  }
}

/**
 * 平面を構成する地層の種類が変わったときの処理。
 * @param p - p5インスタンス
 */
export function strataSelectFunction(p: p5) {
  firstPlaceSelectFunction(p);
  secondPlaceSelectFunction(p);
  thirdPlaceSelectFunction(p);
}

/**
 * 平面を構成する地点の選択肢を更新する処理。
 * @param p - p5インスタンス
 */
export function placeRefreshFunction(p: p5) {
  const firstPlaceSelect = p.select("#firstPlaceSelect") as SelectElement;
  const secondPlaceSelect = p.select("#secondPlaceSelect") as SelectElement;
  const thirdPlaceSelect = p.select("#thirdPlaceSelect") as SelectElement;

  const firstPlaceSelectDoc = requireSelectElement("firstPlaceSelect");
  const secondPlaceSelectDoc = requireSelectElement("secondPlaceSelect");
  const thirdPlaceSelectDoc = requireSelectElement("thirdPlaceSelect");

  while (firstPlaceSelectDoc.childElementCount > 0) {
    firstPlaceSelectDoc.remove(0);
  }
  while (secondPlaceSelectDoc.childElementCount > 0) {
    secondPlaceSelectDoc.remove(0);
  }
  while (thirdPlaceSelectDoc.childElementCount > 0) {
    thirdPlaceSelectDoc.remove(0);
  }
  firstPlaceSelect.option("-");
  secondPlaceSelect.option("-");
  thirdPlaceSelect.option("-");

  const placeNum = Object.keys(state.dataInputArr).length;
  for (let i = 0; i < placeNum; i++) {
    const place = "地点" + (i + 1);
    let placeName = state.dataInputArr[place].name.value();
    if (placeName === "") {
      placeName = place;
    }
    firstPlaceSelect.option(placeName);
    secondPlaceSelect.option(placeName);
    thirdPlaceSelect.option(placeName);
  }
  // placeRefreshFunctionは地点の追加・削除・名前入力のたびに呼び出されるため、
  // addEventListenerで都度追加すると呼び出し回数分ハンドラが多重登録されてしまう。
  // 同一要素に対して常に単一のハンドラのみを保つよう、プロパティ代入で上書きする。
  /** 1つ目の地点の選択が変更されたときに選択内容を反映する。 */
  // oxlint-disable-next-line unicorn/prefer-add-event-listener -- placeRefreshFunction等から繰り返し呼ばれるため、代入で単一ハンドラのみを保つ
  firstPlaceSelectDoc.onchange = () => firstPlaceSelectFunction(p);
  /** 2つ目の地点の選択が変更されたときに選択内容を反映する。 */
  // oxlint-disable-next-line unicorn/prefer-add-event-listener -- placeRefreshFunction等から繰り返し呼ばれるため、代入で単一ハンドラのみを保つ
  secondPlaceSelectDoc.onchange = () => secondPlaceSelectFunction(p);
  /** 3つ目の地点の選択が変更されたときに選択内容を反映する。 */
  // oxlint-disable-next-line unicorn/prefer-add-event-listener -- placeRefreshFunction等から繰り返し呼ばれるため、代入で単一ハンドラのみを保つ
  thirdPlaceSelectDoc.onchange = () => thirdPlaceSelectFunction(p);
}

/**
 * スケール設定の「自動」「手動」ラジオボタンが変更された時の処理。
 */
export function setRadioButtonFunction() {
  const ele1 = document.getElementById(
    "widthDirectionInput"
  ) as HTMLInputElement;
  const ele2 = document.getElementById(
    "depthDirectionMaxInput"
  ) as HTMLInputElement;
  const ele3 = document.getElementById(
    "depthDirectionMinInput"
  ) as HTMLInputElement;
  if (state.setRadioButton.value() === "auto") {
    ele1.value = "";
    ele2.value = "";
    ele3.value = "";
    ele1.disabled = true;
    ele2.disabled = true;
    ele3.disabled = true;
  } else if (state.setRadioButton.value() === "manual") {
    ele1.value = String(state.xMax);
    ele2.value = String(state.zMax);
    ele3.value = String(state.zMin);
    ele1.disabled = false;
    ele2.disabled = false;
    ele3.disabled = false;
  }
}

/**
 * 単位（緯度・経度／メートル）のセレクトボックスが変更された時の処理。
 */
export function unitSelectFunction() {
  if (state.unitSelect.value() === "latlng") {
    requireElementById("setWidthParent").hidden = true;
  } else if (state.unitSelect.value() === "meter") {
    requireElementById("setWidthParent").hidden = false;
  }
}

/**
 * 手動設定の幅・深さの入力が確定したときの処理。許容範囲内へ補正する。
 * @param p - p5インスタンス
 * @param edited - 編集した入力欄
 */
export function manualRangeChangeFunction(
  p: p5,
  edited: "width" | "zMax" | "zMin"
) {
  if (edited === "width") {
    normalizeValue(p.select("#widthDirectionInput")!, WIDTH_RANGE);
    return;
  }
  // 深さの最大値と最小値が同じだと描画できないため、1以上の差を確保する
  normalizeOrderedPair(
    p.select("#depthDirectionMinInput")!,
    p.select("#depthDirectionMaxInput")!,
    edited === "zMin" ? "lower" : "upper",
    DEPTH_RANGE,
    1
  );
}

/**
 * CSVを取り込めない理由を画面に表示する。
 * @param message - 表示する理由（空文字なら表示を消す）
 */
function showCsvError(message: string) {
  const element = requireElementById("csvError");
  element.textContent = message;
  element.hidden = message === "";
}

/**
 * CSVファイルが選択された時の処理。
 * @param file - p5.jsのファイルオブジェクト
 * @param p - p5インスタンス
 */
export function strataFileInputFunction(file: p5.File, p: p5) {
  if (file.type === "text") {
    // FileReader を使ってバイナリデータを読み込む
    const reader = new FileReader();
    // p5.jsの型定義では、file.fileの型がブラウザのFileではなくp5.File自身を指すため、キャストする
    reader.readAsArrayBuffer(file.file as unknown as Blob); // ArrayBuffer で読み込む

    reader.addEventListener("load", () => {
      // UTF-8でデコード
      const decoder = new TextDecoder("utf-8");
      const csvText = decoder.decode(reader.result as ArrayBuffer);

      processCSV(csvText, p);
    });
  } else {
    showCsvError("テキスト形式のCSVファイルを選んでください。");
  }
}

/**
 * CSVテキストを解析し、地点・地層データとして読み込む。
 * 取り込めない値がある場合は、登録済みのデータを変えずに理由を表示する。
 * @param csvText - CSVファイルの内容
 * @param p - p5インスタンス
 */
export function processCSV(csvText: string, p: p5) {
  const places = parseStrataCsv(csvText);
  const error = validateStrataCsv(places);
  showCsvError(error ? "CSVを読み込めませんでした。" + error : "");
  if (error) return;
  // 登録済みの地点は、入力欄ごと削除してから取り込む
  while (Object.keys(state.dataInputArr).length > 0) {
    placeRemoveButtonFunction(p);
  }
  places.forEach((place, i) => {
    placeAddButtonFunction(p);
    const el = requireElementById("placeNameInput" + (i + 1));
    const pa1 = el.children[0];
    const pl = pa1.children[1] as HTMLInputElement;
    pl.value = place.name;
    const pa2 = el.children[1];
    const vl = pa2.children;
    (vl[1] as HTMLInputElement).value = String(place.y);
    (vl[3] as HTMLInputElement).value = String(place.x);
    state.dataInputArr["地点" + (i + 1)].layer = place.layers;
  });
  placeNameInputFunction(p);
}

/**
 * 子ウィンドウ（地層データ編集画面）から地層データを受け取る処理。
 * window.opener経由で子ウィンドウから直接呼び出されるため、windowへの公開が必要。
 * @param arr - [地点名, 地層データ配列]
 */
export function submit(arr: [string, unknown[]]) {
  const [name, dataArr] = arr;
  for (const key in state.dataInputArr) {
    if (Object.hasOwn(state.dataInputArr, key)) {
      let placeName = state.dataInputArr[key].name.value();
      if (placeName === "") placeName = key;
      if (placeName === name) {
        state.dataInputArr[key].layer = dataArr;
      }
    }
  }
}

/**
 * 入力済みの地層データを子ウィンドウに引き継ぐための処理。
 * window.opener経由で子ウィンドウから直接呼び出されるため、windowへの公開が必要。
 * @param placeName - 地点名
 * @returns 地層データ配列
 */
export function loadLayers(placeName: string) {
  let arrKey = placeName;
  for (const key in state.dataInputArr) {
    if (state.dataInputArr[key].name.value() === arrKey) {
      arrKey = key;
    }
  }
  // 子ウィンドウ表示中に親側で該当の地点が削除・リセットされている場合など、
  // arrKeyに対応するデータが存在しないことがあるため、その場合は空配列を返す。
  return state.dataInputArr[arrKey]?.layer ?? [];
}
