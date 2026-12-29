// logic.jsはシミュレーションの描画処理と物理更新専用のファイルです。

import { readValue } from "./input.js";
import type p5 from "p5";
import { state, STRATA_COLORS, ALL_SET_DATA } from "./state.js";
import { computeCoordinateBounds } from "./physics.js";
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
  Z_MIN_OVERRIDE,
  JA_FONT_SIZE,
  LATITUDE_RANGE,
  LONGITUDE_RANGE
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
 * 緯度経度、深さの最小値と最大値を計算する。
 * @returns
 */
function calculateValue() {
  const latitudeArr: number[] = [];
  const longitudeArr: number[] = [];
  const depthArr: number[] = [];
  for (const key in state.dataInputArr) {
    if (Object.hasOwn(state.dataInputArr, key)) {
      const value = state.dataInputArr[key];
      const data = value.data;
      // input要素のvalue()は文字列を返すため、min/max比較が文字列比較になる
      // （例: "9" > "10"）のを避けるためNumber()で数値に正規化する。
      latitudeArr.push(readValue(data.y, LATITUDE_RANGE));
      longitudeArr.push(readValue(data.x, LONGITUDE_RANGE));
      const layer = value.layer;
      for (let i = 0; i < layer.length; i++) {
        depthArr.push(Number(layer[i][0]), Number(layer[i][1]));
      }
    }
  }
  return {
    x: computeCoordinateBounds(longitudeArr),
    y: computeCoordinateBounds(latitudeArr),
    z: computeCoordinateBounds(depthArr)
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
      drawWebglText(p, p.nf(xMap, 1, 4), x, -10, 0, { size: JA_FONT_SIZE });
      p.pop();
    }
  }
  p.push();
  p.translate(0, 0, WORLD_MAX);
  drawWebglText(p, "経度", 0, -50, 0, { size: JA_FONT_SIZE });
  p.pop();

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
      drawWebglText(p, p.nf(zMap, 1, 4), WORLD_MIN, z, 0, {
        size: JA_FONT_SIZE
      });
      p.pop();
    }
  }
  p.push();
  p.translate(0, 0, WORLD_MIN);
  drawWebglText(p, "深さ", -550, 250, 0, { size: JA_FONT_SIZE });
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
      drawWebglText(p, p.nf(yMap, 1, 4), 0, -10, 0, { size: JA_FONT_SIZE });
      p.pop();
    }
  }
  p.push();
  p.rotateY(p.PI / 2);
  p.translate(0, -50, WORLD_MAX);
  drawWebglText(p, "緯度", 0, -10, 0, { size: JA_FONT_SIZE });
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
  const opt = { size: JA_FONT_SIZE };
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
  let x = readValue(data.x, LONGITUDE_RANGE);
  x = p.map(x, xMin, xMax, WORLD_MIN, WORLD_MAX);
  let y = readValue(data.y, LATITUDE_RANGE);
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
    drawWebglText(p, kind, 0, 0, 0, { size: JA_FONT_SIZE });
    p.pop();
    p.fill(0);
    p.push();
    drawWebglText(
      p,
      kind,
      x,
      p.map(z, zMin, zMax, 0, WORLD_MAX) +
        p.map(zLength, 0, zMax - zMin, 0, WORLD_MAX) / 2,
      0,
      { size: JA_FONT_SIZE }
    );
    p.pop();
  }
  p.fill(0);
  p.push();
  p.translate(x, 0, y);
  p.rotateY(p.radians(rotateTime));
  if (p.min(zArr) < 0) {
    p.translate(
      0,
      p.map(p.min(zArr), zMin, zMax, 0, WORLD_MAX) +
        PLACE_MARKER_VERTICAL_OFFSET,
      0
    );
  } else {
    p.translate(0, PLACE_MARKER_VERTICAL_OFFSET, 0);
  }
  drawWebglText(p, name, 0, -55, 0, { size: JA_FONT_SIZE });
  p.fill(...PLACE_MARKER_COLOR);
  p.cone(10, 50, 10, 3, true);
  p.pop();
}

/**
 * 選択中の3地点を結ぶ平面（層ごとの直方体）を描画する。
 * @param p - p5インスタンス
 */
function drawSelectedPlanes(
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
      p1[0] = p.map(
        readValue(state.dataInputArr[key].data.x, LONGITUDE_RANGE),
        xMin,
        xMax,
        WORLD_MIN,
        WORLD_MAX
      );
      p1[1] = p.map(
        readValue(state.dataInputArr[key].data.y, LATITUDE_RANGE),
        yMin,
        yMax,
        WORLD_MAX,
        WORLD_MIN
      );
    } else if (state.dataInputArr[key].name.value() === p2Name) {
      p2[0] = p.map(
        readValue(state.dataInputArr[key].data.x, LONGITUDE_RANGE),
        xMin,
        xMax,
        WORLD_MIN,
        WORLD_MAX
      );
      p2[1] = p.map(
        readValue(state.dataInputArr[key].data.y, LATITUDE_RANGE),
        yMin,
        yMax,
        WORLD_MAX,
        WORLD_MIN
      );
    } else if (state.dataInputArr[key].name.value() === p3Name) {
      p3[0] = p.map(
        readValue(state.dataInputArr[key].data.x, LONGITUDE_RANGE),
        xMin,
        xMax,
        WORLD_MIN,
        WORLD_MAX
      );
      p3[1] = p.map(
        readValue(state.dataInputArr[key].data.y, LATITUDE_RANGE),
        yMin,
        yMax,
        WORLD_MAX,
        WORLD_MIN
      );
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

    p1Min = p.map(p1Min as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p1Max = p.map(p1Max as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p2Min = p.map(p2Min as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p2Max = p.map(p2Max as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p3Min = p.map(p3Min as unknown as number, zMin, zMax, 0, WORLD_MAX);
    p3Max = p.map(p3Max as unknown as number, zMin, zMax, 0, WORLD_MAX);

    applyStrataFill(p, select1 as string, STRATA_PLANE_ALPHA);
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
 * 「全体」ボタン用の固定平面を描画する。
 * @param p - p5インスタンス
 */
function drawAllSetPlanes(p: p5) {
  // oxlint-disable-next-line guard-for-in -- ALL_SET_DATAはstate.jsで定義された静的な定数オブジェクトのため、継承プロパティの混入はない
  for (const key in ALL_SET_DATA) {
    const { layers, coordinates, ranges } =
      ALL_SET_DATA[key as keyof typeof ALL_SET_DATA];
    const p1 = coordinates[0];
    const p2 = coordinates[1];
    const p3 = coordinates[2];
    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      const range = ranges[i];
      const p1Max = range[0][0];
      const p1Min = range[0][1];
      const p2Max = range[1][0];
      const p2Min = range[1][1];
      const p3Max = range[2][0];
      const p3Min = range[2][1];
      applyStrataFill(p, layer, STRATA_PLANE_ALPHA);
      createPlane1(
        p,
        p1[0],
        p1[1],
        p1Min,
        p2[0],
        p2[1],
        p2Min,
        p3[0],
        p3[1],
        p3Min
      );
      createPlane1(
        p,
        p1[0],
        p1[1],
        p1Max,
        p2[0],
        p2[1],
        p2Max,
        p3[0],
        p3[1],
        p3Max
      );
      createPlane2(
        p,
        p1[0],
        p1[1],
        p1Min,
        p2[0],
        p2[1],
        p2Min,
        p2[0],
        p2[1],
        p2Max,
        p1[0],
        p1[1],
        p1Max
      );
      createPlane2(
        p,
        p1[0],
        p1[1],
        p1Min,
        p3[0],
        p3[1],
        p3Min,
        p3[0],
        p3[1],
        p3Max,
        p1[0],
        p1[1],
        p1Max
      );
      createPlane2(
        p,
        p2[0],
        p2[1],
        p2Min,
        p3[0],
        p3[1],
        p3Min,
        p3[0],
        p3[1],
        p3Max,
        p2[0],
        p2[1],
        p2Max
      );
    }
  }
}

/**
 * シミュレーションの描画を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  const coordinateData = calculateValue();
  let xMin = coordinateData.x.min;
  if (xMin === Infinity) xMin = 0;
  let xMax = coordinateData.x.max;
  if (xMax === -Infinity) xMax = 0;
  const xLen = xMax - xMin;
  let yMin = coordinateData.y.min;
  if (yMin === Infinity) yMin = 0;
  let yMax = coordinateData.y.max;
  if (yMax === -Infinity) yMax = 0;
  const yLen = yMax - yMin;
  const unitLen = p.max([xLen, yLen]);
  if (xLen <= yLen) {
    const addLenValue = (unitLen - xLen) / 2;
    xMin -= addLenValue;
    xMax += addLenValue;
  } else {
    const addLenValue = (unitLen - yLen) / 2;
    yMin = p.float(yMin as unknown as string);
    yMin -= addLenValue;
    yMax = p.float(yMax as unknown as string);
    yMax += addLenValue;
  }
  let zMin = coordinateData.z.min;
  if (zMin === Infinity) zMin = 0;
  // 緊急的な措置としての変数の代入
  // 今後軸ラベルの最小値と最大値をスライダーで変更できる仕様に変える必要がある
  zMin = Z_MIN_OVERRIDE;
  let zMax = coordinateData.z.max;
  if (zMax === -Infinity) zMax = 0;
  backgroundSetting(p, xMin, xMax, yMin, yMax, zMin, zMax);
  drawDirMark(p, -600, -600);

  // データ登録モーダルを開いている時にオービットコントロールを無効化
  const modalIs =
    requireElementById("dataRegisterModal").classList.contains("hidden");
  if (modalIs) {
    p.orbitControl(2);
  }

  state.rotateTime += ROTATION_INCREMENT_DEG;
  for (const key in state.dataInputArr) {
    if (Object.hasOwn(state.dataInputArr, key)) {
      drawStrata(p, key, state.rotateTime, xMin, xMax, yMin, yMax, zMin, zMax);
    }
  }

  drawSelectedPlanes(p, xMin, xMax, yMin, yMax, zMin, zMax);

  if (state.allSetIs) {
    drawAllSetPlanes(p);
  }
}
