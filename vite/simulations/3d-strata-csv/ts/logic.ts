// logic.jsはシミュレーションの描画処理と物理更新専用のファイルです。

import { readValue, readValidValue } from "./input.js";
import type p5 from "p5";
import { state, STRATA_COLORS } from "./state.js";
import { computeCoordinateBounds, computeSquareBounds } from "./physics.js";
import { requireElementById } from "./element-function.js";
import { drawWebglText } from "@bicpema/lib/components/webgl-text.js";
import {
  WORLD_MIN,
  WORLD_MAX,
  WORLD_SIZE,
  GRID_STEP,
  GRID_LABEL_STEP,
  BACKGROUND_COLOR,
  AXIS_STROKE_WEIGHT,
  GRID_STROKE_WEIGHT,
  X_AXIS_COLOR,
  Y_AXIS_COLOR,
  Z_AXIS_COLOR,
  GRID_LINE_COLOR,
  STRATA_COLUMN_ALPHA,
  STRATA_PLANE_ALPHA,
  STRATA_COLUMN_SIZE,
  PLACE_MARKER_COLOR,
  PLACE_MARKER_VERTICAL_OFFSET,
  ROTATION_INCREMENT_DEG,
  TEXT_SIZE,
  COORDINATE_RANGE,
  WIDTH_RANGE,
  DEPTH_RANGE
} from "./constants.js";

/**
 * 地層の種類に応じたfill()を適用する。該当する種類がない場合は何もしない（直前のfill状態を維持する）。
 * @param p - p5インスタンス
 * @param kind - 地層の種類
 * @param alpha - 不透明度
 */
function applyStrataFill(p: p5, kind: string, alpha: number) {
  const color = (STRATA_COLORS as Record<string, number[]>)[kind];
  if (color) {
    p.fill(color[0], color[1], color[2], alpha);
  }
}

/**
 * x方向・y方向・深さの表示範囲を計算する。
 * 「手動」設定時は直前の値を引き継ぐため、結果をstateに書き込む。
 * @param p - p5インスタンス
 * @returns
 */
function calculateValue(p: p5) {
  const setRadioButtonValue = state.setRadioButton.value();
  const unitSelectValue = state.unitSelect.value();
  if (setRadioButtonValue === "auto") {
    const latitudeArr: number[] = [];
    const longitudeArr: number[] = [];
    const depthArr: number[] = [];
    for (const key in state.dataInputArr) {
      if (Object.hasOwn(state.dataInputArr, key)) {
        const value = state.dataInputArr[key];
        const data = value.data;
        // input要素のvalue()は文字列を返すため、min/max比較が文字列比較になる
        // （例: "9" > "10"）のを避けるためNumber()で数値に正規化する。
        latitudeArr.push(readValue(data.y, COORDINATE_RANGE));
        longitudeArr.push(readValue(data.x, COORDINATE_RANGE));
        const layer = value.layer;
        for (let i = 0; i < layer.length; i++) {
          depthArr.push(Number(layer[i][0]), Number(layer[i][1]));
        }
      }
    }
    ({ min: state.xMin, max: state.xMax } =
      computeCoordinateBounds(longitudeArr));
    ({ min: state.yMin, max: state.yMax } =
      computeCoordinateBounds(latitudeArr));
    ({ min: state.zMin, max: state.zMax } = computeCoordinateBounds(depthArr));
    if (unitSelectValue === "meter") {
      const m = p.max(state.xMax, state.yMax);
      state.xMin = 0;
      state.xMax = m;
      state.yMin = 0;
      state.yMax = m;
    }
    ({
      xMin: state.xMin,
      xMax: state.xMax,
      yMin: state.yMin,
      yMax: state.yMax
    } = computeSquareBounds(state.xMin, state.xMax, state.yMin, state.yMax));
  } else if (setRadioButtonValue === "manual") {
    const ele1 = p.select("#widthDirectionInput")!;
    const ele2 = p.select("#depthDirectionMaxInput")!;
    const ele3 = p.select("#depthDirectionMinInput")!;
    // 入力途中の無効な値は反映せず、直前の範囲を使う
    if (unitSelectValue === "meter") {
      const width = readValidValue(ele1, WIDTH_RANGE);
      if (width !== null) {
        state.xMin = 0;
        state.xMax = width;
        state.yMin = 0;
        state.yMax = width;
      }
    }
    const zMax = readValidValue(ele2, DEPTH_RANGE);
    const zMin = readValidValue(ele3, DEPTH_RANGE);
    if (zMax !== null && zMin !== null && zMin < zMax) {
      state.zMax = zMax;
      state.zMin = zMin;
    }
  }
  return {
    x: { min: state.xMin, max: state.xMax },
    y: { min: state.yMin, max: state.yMax },
    z: { min: state.zMin, max: state.zMax }
  };
}

/**
 * 背景（座標軸・格子線・ラベル）を描画する。
 * @param p - p5インスタンス
 */
function backgroundSetting(
  p: p5,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  zMin: number,
  zMax: number
) {
  p.background(BACKGROUND_COLOR);
  p.strokeWeight(AXIS_STROKE_WEIGHT);
  // x軸
  p.stroke(...X_AXIS_COLOR);
  p.line(WORLD_MIN, 0, WORLD_MIN, WORLD_MAX, 0, WORLD_MIN);
  // z軸
  p.stroke(...Z_AXIS_COLOR);
  p.line(WORLD_MIN, 0, WORLD_MIN, WORLD_MIN, WORLD_MAX, WORLD_MIN);
  // y軸
  p.stroke(...Y_AXIS_COLOR);
  p.line(WORLD_MIN, 0, WORLD_MIN, WORLD_MIN, 0, WORLD_MAX);
  // 格子線
  p.smooth();
  p.strokeWeight(GRID_STROKE_WEIGHT);
  p.stroke(...GRID_LINE_COLOR);
  p.fill(0);
  for (let x = 0; x <= WORLD_SIZE; x += GRID_STEP) {
    p.line(x + WORLD_MIN, 0, WORLD_MIN, x + WORLD_MIN, WORLD_MAX, WORLD_MIN);
    p.line(x + WORLD_MIN, 0, WORLD_MIN, x + WORLD_MIN, 0, WORLD_MAX);
    p.line(x + WORLD_MIN, 0, WORLD_MAX, x + WORLD_MIN, WORLD_MAX, WORLD_MAX);
    if (x % GRID_LABEL_STEP === 0) {
      p.push();
      p.translate(WORLD_MIN, 0, WORLD_MAX);
      let xMap = p.map(
        x,
        0,
        WORLD_SIZE,
        p.float(xMin as unknown as string),
        p.float(xMax as unknown as string)
      );
      if (xMin === xMax) xMap = x / GRID_LABEL_STEP;
      drawWebglText(p, p.nf(xMap, 1, 4), x, -10, 0, { size: TEXT_SIZE });
      p.pop();
    }
  }

  for (let z = 0; z <= WORLD_MAX; z += GRID_STEP) {
    p.line(WORLD_MIN, z, WORLD_MIN, WORLD_MAX, z, WORLD_MIN);
    p.line(WORLD_MIN, z, WORLD_MIN, WORLD_MIN, z, WORLD_MAX);
    p.line(WORLD_MIN, z, WORLD_MAX, WORLD_MAX, z, WORLD_MAX);
    p.line(WORLD_MAX, z, WORLD_MIN, WORLD_MAX, z, WORLD_MAX);
    if (z % GRID_LABEL_STEP === 0) {
      p.push();
      p.translate(0, 0, WORLD_MIN);
      let zMap = p.map(z, 0, WORLD_MAX, zMin, zMax);
      if (zMin === zMax) zMap = z;
      drawWebglText(p, p.nf(zMap, 1, 4), WORLD_MIN, z, 0, { size: TEXT_SIZE });
      p.pop();
    }
  }
  p.push();
  p.translate(0, 0, WORLD_MIN);
  drawWebglText(p, "深さ", -550, 250, 0, { size: TEXT_SIZE });
  p.pop();
  for (let y = 0; y <= WORLD_SIZE; y += GRID_STEP) {
    p.line(WORLD_MIN, 0, y + WORLD_MIN, WORLD_MAX, 0, y + WORLD_MIN);
    p.line(WORLD_MIN, 0, y + WORLD_MIN, WORLD_MIN, WORLD_MAX, y + WORLD_MIN);
    p.line(WORLD_MAX, 0, y + WORLD_MIN, WORLD_MAX, WORLD_MAX, y + WORLD_MIN);
    if (y % GRID_LABEL_STEP === 0) {
      p.push();
      let yMap = p.map(y, WORLD_SIZE, 0, yMin, yMax);
      if (yMin === yMax) yMap = (WORLD_SIZE - y) / GRID_LABEL_STEP;
      p.rotateY(p.PI / 2);
      p.translate(-y + WORLD_MAX, 0, WORLD_MAX);
      drawWebglText(p, p.nf(yMap, 1, 4), 0, -10, 0, { size: TEXT_SIZE });
      p.pop();
    }
  }

  let xLabel: string;
  let yLabel: string;
  if (state.unitSelect.value() === "latlng") {
    xLabel = "経度";
    yLabel = "緯度";
  } else {
    xLabel = "x方向 (m)";
    yLabel = "y方向 (m)";
  }
  p.push();
  p.translate(0, 0, WORLD_MAX);
  drawWebglText(p, xLabel, 0, -50, 0, { size: TEXT_SIZE });
  p.pop();
  p.push();
  p.rotateY(p.PI / 2);
  p.translate(0, -50, WORLD_MAX);
  drawWebglText(p, yLabel, 0, -10, 0, { size: TEXT_SIZE });
  p.pop();
}

/**
 * 方角を描画する。
 * @param p - p5インスタンス
 */
function drawDirMark(p: p5, x: number, y: number) {
  p.push();
  p.rotateX(p.PI / 2);
  p.strokeWeight(GRID_STROKE_WEIGHT);
  p.stroke(0);
  p.line(x + 50, y, x - 50, y);
  p.line(x + 20, y - 50, x - 20, y - 50);
  p.line(x, y - 100, x, y + 100);
  p.line(x, y - 100, x - 20, y - 50);
  const opt = { size: TEXT_SIZE };
  drawWebglText(p, "東", x + 70, y + 8, 0, opt);
  drawWebglText(p, "西", x - 70, y + 8, 0, opt);
  drawWebglText(p, "南", x, y + 70 + 60, 0, opt);
  drawWebglText(p, "北", x, y - 70 - 40, 0, opt);
  p.pop();
}

/**
 * 3点を結び平面を生成する。
 * @param p - p5インスタンス
 */
function createPlane1(
  p: p5,
  x1: number,
  z1: number,
  y1: number,
  x2: number,
  z2: number,
  y2: number,
  x3: number,
  z3: number,
  y3: number
) {
  p.beginShape();
  p.vertex(x1, y1, z1);
  p.vertex(x2, y2, z2);
  p.vertex(x3, y3, z3);
  p.endShape(p.CLOSE);
}

/**
 * 4点を結び平面を生成する。
 * @param p - p5インスタンス
 */
function createPlane2(
  p: p5,
  x1: number,
  z1: number,
  y1: number,
  x2: number,
  z2: number,
  y2: number,
  x3: number,
  z3: number,
  y3: number,
  x4: number,
  z4: number,
  y4: number
) {
  p.beginShape();
  p.vertex(x1, y1, z1);
  p.vertex(x2, y2, z2);
  p.vertex(x3, y3, z3);
  p.vertex(x4, y4, z4);
  p.endShape(p.CLOSE);
}

/**
 * 1地点分の地層の柱状図を描画する。
 * @param p - p5インスタンス
 */
function drawStrata(
  p: p5,
  key: string,
  rotateTime: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  zMin: number,
  zMax: number
) {
  let name = state.dataInputArr[key].name.value();
  if (name === "") name = key;
  const data = state.dataInputArr[key].data;
  let x = readValue(data.x, COORDINATE_RANGE);
  x = p.map(x, xMin, xMax, WORLD_MIN, WORLD_MAX);
  let y = readValue(data.y, COORDINATE_RANGE);
  y = p.map(y, yMin, yMax, WORLD_MAX, WORLD_MIN);
  const layer = state.dataInputArr[key].layer;
  p.noStroke();
  const zArr: number[] = [];
  for (let i = 0; i < layer.length; i++) {
    const z = layer[i][0];
    zArr.push(z);
    const zLength = layer[i][1] - layer[i][0];
    const kind = layer[i][2];
    applyStrataFill(p, kind, STRATA_COLUMN_ALPHA);
    p.push();
    p.translate(
      x,
      p.map(z, zMin, zMax, 0, WORLD_MAX) +
        p.map(zLength, 0, zMax - zMin, 0, WORLD_MAX) / 2,
      y
    );
    p.box(
      STRATA_COLUMN_SIZE,
      p.map(zLength, 0, zMax - zMin, 0, WORLD_MAX),
      STRATA_COLUMN_SIZE
    );
    p.translate(100, 10, 0);
    p.fill(0);
    drawWebglText(p, kind, 0, 0, 0, { size: TEXT_SIZE });
    p.pop();
    p.fill(0);
    p.push();
    // 元実装がp.translate()を引数なしで呼び出しており、@types/p5の型定義では
    // 許容されないが、挙動を変えないためそのまま呼び出しを維持する。
    // @ts-expect-error 元実装の挙動を維持するため、意図的に引数なしで呼び出している
    p.translate();
    drawWebglText(
      p,
      kind,
      x,
      p.map(z, zMin, zMax, 0, WORLD_MAX) +
        p.map(zLength, 0, zMax - zMin, 0, WORLD_MAX) / 2,
      0,
      { size: TEXT_SIZE }
    );
    p.pop();
  }
  p.fill(0);
  p.push();
  p.translate(x, 0, y);
  p.rotateY(p.radians(rotateTime));
  p.translate(
    0,
    p.map(p.min(zArr), zMin, zMax, 0, WORLD_MAX) + PLACE_MARKER_VERTICAL_OFFSET,
    0
  );
  if (p.min(zArr) > 0) {
    p.translate(0, PLACE_MARKER_VERTICAL_OFFSET, 0);
  }
  drawWebglText(p, name, 0, -55, 0, { size: TEXT_SIZE });
  p.fill(...PLACE_MARKER_COLOR);
  p.cone(10, 50, 10, 3, true);
  p.pop();
}

/**
 * 選択中の3地点を結ぶ平面（層ごとの直方体）を描画する。
 * @param p - p5インスタンス
 */
function connectStrata(
  p: p5,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  zMin: number,
  zMax: number
) {
  const trNum = requireElementById("strataSelect").childElementCount;
  const p1Name = p.select("#firstPlaceSelect")!.value();
  const p2Name = p.select("#secondPlaceSelect")!.value();
  const p3Name = p.select("#thirdPlaceSelect")!.value();
  if (p1Name === "-" || p2Name === "-" || p3Name === "-") return;

  const p1 = [0, 0];
  const p2 = [0, 0];
  const p3 = [0, 0];
  for (const key in state.dataInputArr) {
    if (state.dataInputArr[key].name.value() === p1Name) {
      p1[0] = readValue(state.dataInputArr[key].data.x, COORDINATE_RANGE);
      p1[0] = p.map(p1[0], xMin, xMax, WORLD_MIN, WORLD_MAX);
      p1[1] = readValue(state.dataInputArr[key].data.y, COORDINATE_RANGE);
      p1[1] = p.map(p1[1], yMin, yMax, WORLD_MAX, WORLD_MIN);
    } else if (state.dataInputArr[key].name.value() === p2Name) {
      p2[0] = readValue(state.dataInputArr[key].data.x, COORDINATE_RANGE);
      p2[0] = p.map(p2[0], xMin, xMax, WORLD_MIN, WORLD_MAX);
      p2[1] = readValue(state.dataInputArr[key].data.y, COORDINATE_RANGE);
      p2[1] = p.map(p2[1], yMin, yMax, WORLD_MAX, WORLD_MIN);
    } else if (state.dataInputArr[key].name.value() === p3Name) {
      p3[0] = readValue(state.dataInputArr[key].data.x, COORDINATE_RANGE);
      p3[0] = p.map(p3[0], xMin, xMax, WORLD_MIN, WORLD_MAX);
      p3[1] = readValue(state.dataInputArr[key].data.y, COORDINATE_RANGE);
      p3[1] = p.map(p3[1], yMin, yMax, WORLD_MAX, WORLD_MIN);
    }
  }
  for (let i = 0; i < trNum; i++) {
    const select1 = p.select("#select1-" + (i + 1))!.value();
    const select2 = p.select("#select2-" + (i + 1))!.value() as string;
    const select3 = p.select("#select3-" + (i + 1))!.value() as string;
    const select4 = p.select("#select4-" + (i + 1))!.value() as string;
    if (select2 === "" || select3 === "" || select4 === "") {
      // oxlint-disable-next-line no-continue -- 未選択の組をスキップする早期continueで、if化するとこの後の描画ロジック全体が深くネストしてしまうため維持する
      continue;
    }
    let p1Min: string | number = select2.substr(0, select2.indexOf("m-"));
    let p1Max: string | number = select2.substr(select2.indexOf("m-") + 2);
    p1Max = (p1Max as string).substr(0, (p1Max as string).indexOf("m"));
    let p2Min: string | number = select3.substr(0, select3.indexOf("m-"));
    let p2Max: string | number = select3.substr(select3.indexOf("m-") + 2);
    p2Max = (p2Max as string).substr(0, (p2Max as string).indexOf("m"));
    let p3Min: string | number = select4.substr(0, select4.indexOf("m-"));
    let p3Max: string | number = select4.substr(select4.indexOf("m-") + 2);
    p3Max = (p3Max as string).substr(0, (p3Max as string).indexOf("m"));

    applyStrataFill(p, select1 as string, STRATA_PLANE_ALPHA);

    p1Min = p.map(p1Min as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p1Max = p.map(p1Max as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p2Min = p.map(p2Min as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p2Max = p.map(p2Max as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p3Min = p.map(p3Min as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p3Max = p.map(p3Max as unknown as number, zMin, zMax, 0, WORLD_MAX);
    createPlane1(
      p,
      p1[0],
      p1[1],
      p1Min as number,
      p2[0],
      p2[1],
      p2Min as number,
      p3[0],
      p3[1],
      p3Min as number
    );
    createPlane1(
      p,
      p1[0],
      p1[1],
      p1Max as number,
      p2[0],
      p2[1],
      p2Max as number,
      p3[0],
      p3[1],
      p3Max as number
    );
    createPlane2(
      p,
      p1[0],
      p1[1],
      p1Min as number,
      p2[0],
      p2[1],
      p2Min as number,
      p2[0],
      p2[1],
      p2Max as number,
      p1[0],
      p1[1],
      p1Max as number
    );
    createPlane2(
      p,
      p1[0],
      p1[1],
      p1Min as number,
      p3[0],
      p3[1],
      p3Min as number,
      p3[0],
      p3[1],
      p3Max as number,
      p1[0],
      p1[1],
      p1Max as number
    );
    createPlane2(
      p,
      p2[0],
      p2[1],
      p2Min as number,
      p3[0],
      p3[1],
      p3Min as number,
      p3[0],
      p3[1],
      p3Max as number,
      p2[0],
      p2[1],
      p2Max as number
    );
  }
}

/**
 * シミュレーションの描画を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);

  // いずれかのモーダルを開いている時はオービットコントロールを無効化
  const isAnyModalOpen = ["dataRegisterModal", "csvExampleModal"].some(
    (id) => !requireElementById(id).classList.contains("hidden")
  );
  if (!isAnyModalOpen) {
    p.orbitControl();
  }

  // x方向・y方向、深さに応じてスケールを計算する
  const coordinateData = calculateValue(p);
  // calculateValue()はauto/manualいずれの分岐でも必ずstate.xMin等に数値を
  // 代入してから返すため、この時点でundefinedになることはない。
  const xMin = coordinateData.x.min as number;
  const xMax = coordinateData.x.max as number;
  const yMin = coordinateData.y.min as number;
  const yMax = coordinateData.y.max as number;
  const zMin = coordinateData.z.min as number;
  const zMax = coordinateData.z.max as number;

  // 計算したスケールを実際に適応
  backgroundSetting(p, xMin, xMax, yMin, yMax, zMin, zMax);
  // 方位の描画
  drawDirMark(p, -600, -600);

  // 地点名の回転
  state.rotateTime += ROTATION_INCREMENT_DEG;

  // それぞれの地点のボーリングデータの描画
  for (const key in state.dataInputArr) {
    if (Object.hasOwn(state.dataInputArr, key)) {
      drawStrata(p, key, state.rotateTime, xMin, xMax, yMin, yMax, zMin, zMax);
    }
  }

  // それぞれの地層をつなぐ
  connectStrata(p, xMin, xMax, yMin, yMax, zMin, zMax);
}
