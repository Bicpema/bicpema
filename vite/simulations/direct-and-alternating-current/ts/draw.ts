// draw.ts は回路の描画をまとめるファイルです。

import type p5 from "p5";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import {
  drawInfoPanel,
  type InfoPanelRow
} from "@bicpema/lib/components/info-panel.js";
import {
  CIRCUIT,
  CURRENT_COLOR,
  ELECTRON_COLOR,
  MAX_CURRENT,
  MAX_VOLTAGE,
  MIN_RESISTANCE,
  PANEL_W,
  V_H,
  V_W,
  VOLTAGE_COLOR
} from "./constants.js";
import {
  calculateCurrent,
  calculateEffectiveValue,
  calculateLoadPower,
  type Load
} from "./physics.js";
import { state, type CircuitState } from "./state.js";

const CENTER_X = (CIRCUIT.left + CIRCUIT.right) / 2;
const CENTER_Y = (CIRCUIT.top + CIRCUIT.bottom) / 2;
const WIRE_W = CIRCUIT.right - CIRCUIT.left;
const WIRE_H = CIRCUIT.bottom - CIRCUIT.top;
/** 導線の1周の長さ */
const WIRE_LENGTH = 2 * (WIRE_W + WIRE_H);
/** 1つの回路に表示する電子の数 */
const ELECTRON_COUNT = 20;
/** 電流が最大のときの矢印の長さ */
const MAX_ARROW_LENGTH = 240;
/** 導線から矢印までの距離 */
const ARROW_OFFSET = 20;
/** 線と文字の色 */
const INK = 50;
/** 電池・電源・豆電球・LEDの内側を塗る色 */
const PAPER = 255;

/**
 * 導線に沿った距離を座標に変換する。左上の角を0とし、時計回り（順方向）に進む。
 * @param distance - 距離（負の値や1周を超える値も受け取る）
 * @returns 表示領域の左端を基準にした座標
 */
export function pointOnWire(distance: number): { x: number; y: number } {
  const { left, right, top, bottom } = CIRCUIT;
  let d = ((distance % WIRE_LENGTH) + WIRE_LENGTH) % WIRE_LENGTH;
  if (d < WIRE_W) return { x: left + d, y: top };
  d -= WIRE_W;
  if (d < WIRE_H) return { x: right, y: top + d };
  d -= WIRE_H;
  if (d < WIRE_W) return { x: right - d, y: bottom };
  return { x: left, y: bottom - (d - WIRE_W) };
}

/**
 * 明るさを求める。暗いときの違いも見分けられるように、最大の電力に対する比の平方根を使う。
 * @param current - 電流 (A)
 * @param resistance - 抵抗 (Ω)
 * @param load - 光らせるもの
 * @returns 0（消灯）から1（設定できる範囲で最も明るい）までの値
 */
export function calculateBrightness(
  current: number,
  resistance: number,
  load: Load
) {
  const maxPower = calculateLoadPower(
    calculateCurrent(MAX_VOLTAGE, MIN_RESISTANCE, load),
    MIN_RESISTANCE,
    load
  );
  return Math.sqrt(calculateLoadPower(current, resistance, load) / maxPower);
}

/**
 * 光の広がりを描く。
 * @param p - p5インスタンス
 * @param brightness - 明るさ（0〜1）
 * @param rgb - 光の色
 */
function drawGlow(
  p: p5,
  brightness: number,
  [r, g, b]: readonly [number, number, number]
) {
  p.noStroke();
  p.fill(r, g, b, 45 * brightness);
  for (let i = 1; i <= 5; i++) {
    p.circle(CIRCUIT.right, CENTER_Y, 44 + i * 20 * brightness);
  }
}

/**
 * 豆電球を描く。
 * @param p - p5インスタンス
 * @param brightness - 明るさ（0〜1）
 */
function drawBulb(p: p5, brightness: number) {
  const x = CIRCUIT.right;
  drawGlow(p, brightness, [255, 190, 0]);
  p.stroke(INK);
  p.strokeWeight(2);
  p.fill(255, 255 - 35 * brightness, 255 - 205 * brightness);
  p.circle(x, CENTER_Y, 48);
  // フィラメント
  p.noFill();
  p.beginShape();
  for (const [dx, dy] of [
    [0, -24],
    [0, -12],
    [8, -8],
    [-8, 0],
    [8, 8],
    [0, 12],
    [0, 24]
  ]) {
    p.vertex(x + dx, CENTER_Y + dy);
  }
  p.endShape();
}

/**
 * LEDと、直列につないだ抵抗を描く。LEDは上から下が順方向。
 * @param p - p5インスタンス
 * @param brightness - 明るさ（0〜1）
 */
function drawLed(p: p5, brightness: number) {
  const x = CIRCUIT.right;
  drawGlow(p, brightness, [255, 60, 60]);
  p.stroke(INK);
  p.strokeWeight(2);
  p.fill(PAPER);
  p.circle(x, CENTER_Y, 48);
  p.line(x, CENTER_Y - 24, x, CENTER_Y + 24);
  p.fill(255, 255 - 195 * brightness, 255 - 195 * brightness);
  p.triangle(x - 13, CENTER_Y - 10, x + 13, CENTER_Y - 10, x, CENTER_Y + 11);
  p.line(x - 13, CENTER_Y + 11, x + 13, CENTER_Y + 11);

  p.fill(PAPER);
  p.rect(CENTER_X - 32, CIRCUIT.bottom - 9, 64, 18);
}

/**
 * 直流電源（電池）の図記号を描く。長い線が＋極。
 * @param p - p5インスタンス
 */
function drawBattery(p: p5) {
  const x = CIRCUIT.left;
  p.noStroke();
  p.fill(PAPER);
  p.rect(x - 10, CENTER_Y - 7, 20, 14);
  p.stroke(INK);
  p.strokeWeight(3);
  p.line(x - 24, CENTER_Y - 7, x + 24, CENTER_Y - 7);
  p.strokeWeight(6);
  p.line(x - 12, CENTER_Y + 7, x + 12, CENTER_Y + 7);
  p.noStroke();
  p.fill(INK);
  p.textSize(20);
  p.text("＋", x - 34, CENTER_Y - 22);
  p.text("－", x - 34, CENTER_Y + 22);
}

/**
 * 交流電源の図記号を描く。
 * @param p - p5インスタンス
 */
function drawAcSource(p: p5) {
  const x = CIRCUIT.left;
  p.stroke(INK);
  p.strokeWeight(2);
  p.fill(PAPER);
  p.circle(x, CENTER_Y, 48);
  p.noFill();
  p.beginShape();
  for (let i = -12; i <= 12; i++) {
    p.vertex(x + i, CENTER_Y - 8 * Math.sin((i / 12) * Math.PI));
  }
  p.endShape();
}

/**
 * 導線に沿って電子を描く。
 * @param p - p5インスタンス
 * @param offset - 電子の移動量
 */
function drawElectrons(p: p5, offset: number) {
  for (let i = 0; i < ELECTRON_COUNT; i++) {
    const { x, y } = pointOnWire(offset + (i * WIRE_LENGTH) / ELECTRON_COUNT);
    drawElectron(p, x, y);
  }
}

/**
 * 電子を1つ描く。
 * @param p - p5インスタンス
 * @param x - 中心のX座標
 * @param y - 中心のY座標
 */
function drawElectron(p: p5, x: number, y: number) {
  p.noStroke();
  p.fill(ELECTRON_COLOR);
  p.circle(x, y, 15);
  p.stroke(PAPER);
  p.strokeWeight(2);
  p.line(x - 4, y, x + 4, y);
}

/**
 * 電流の向きと大きさを、導線の外側の矢印で描く。
 * @param p - p5インスタンス
 * @param current - 電流 (A)
 */
function drawCurrentArrows(p: p5, current: number) {
  const half = ((current / MAX_CURRENT) * MAX_ARROW_LENGTH) / 2;
  const color = p.color(CURRENT_COLOR);
  const style = { weight: 5, headSize: Math.min(16, Math.abs(half)) };
  const top = CIRCUIT.top - ARROW_OFFSET;
  const bottom = CIRCUIT.bottom + ARROW_OFFSET;
  drawArrow(p, CENTER_X - half, top, CENTER_X + half, top, color, style);
  drawArrow(p, CENTER_X + half, bottom, CENTER_X - half, bottom, color, style);
  p.noStroke();
  p.fill(CURRENT_COLOR);
  p.textSize(15);
  p.text("電流の向き", CENTER_X, top - 21);
}

/**
 * 数値を整形する。丸めて0になる負の値は、符号を付けずに表示する。
 * @param value - 数値
 * @param digits - 小数点以下の桁数
 * @returns 文字列
 */
export function formatValue(value: number, digits: number) {
  const text = value.toFixed(digits);
  return Number(text) === 0 ? (0).toFixed(digits) : text;
}

/**
 * 回路の中央に、電圧と電流の値を表示する。
 * @param p - p5インスタンス
 * @param circuit - 回路
 * @param extraRows - 追加の行
 */
function drawValues(
  p: p5,
  { voltage, current }: CircuitState,
  extraRows: InfoPanelRow[]
) {
  const rows: InfoPanelRow[] = [
    {
      label: "電圧",
      value: formatValue(voltage, 1),
      unit: "V",
      color: VOLTAGE_COLOR
    },
    {
      label: "電流",
      value: formatValue(current, 2),
      unit: "A",
      color: CURRENT_COLOR
    },
    ...extraRows
  ];
  const labelWidth = 92;
  // 余白・数値・単位の幅を含む、パネル全体の幅
  const width = labelWidth + 170;
  const height = 20 + 32 * rows.length;
  drawInfoPanel(p, rows, {
    x: CENTER_X - width / 2,
    y: CENTER_Y - 6 - height / 2,
    labelWidth
  });
}

/**
 * 1つの回路を描く。
 * @param p - p5インスタンス
 * @param title - 回路の名前
 * @param circuit - 回路
 * @param drawSource - 電源の図記号を描く関数
 * @param extraRows - 値の表示に追加する行
 */
function drawCircuit(
  p: p5,
  title: string,
  circuit: CircuitState,
  drawSource: (p: p5) => void,
  extraRows: InfoPanelRow[] = []
) {
  const { resistance, load } = state;
  p.noStroke();
  p.fill(INK);
  p.textSize(24);
  p.textAlign(p.LEFT, p.CENTER);
  p.text(title, 20, 30);
  p.textAlign(p.CENTER, p.CENTER);

  p.noFill();
  p.stroke(INK);
  p.strokeWeight(3);
  p.rect(CIRCUIT.left, CIRCUIT.top, WIRE_W, WIRE_H);

  if (state.showsElectrons) drawElectrons(p, circuit.electronOffset);
  drawSource(p);
  const brightness = calculateBrightness(circuit.current, resistance, load);
  if (load === "bulb") drawBulb(p, brightness);
  else drawLed(p, brightness);
  drawCurrentArrows(p, circuit.current);
  drawValues(p, circuit, extraRows);

  p.noStroke();
  p.fill(INK);
  p.textSize(15);
  if (load === "bulb") p.text(`${resistance} Ω`, CIRCUIT.right + 54, CENTER_Y);
  else p.text(`${resistance} Ω`, CENTER_X, CIRCUIT.bottom - 21);
}

/**
 * 電子の凡例と、表示の速さについての注意を描く。
 * @param p - p5インスタンス
 */
function drawNotes(p: p5) {
  const y = state.isGraphStacked ? 322 : V_H - 26;
  p.textAlign(p.LEFT, p.CENTER);
  p.textSize(14);
  if (state.showsElectrons) {
    drawElectron(p, 285, y);
    p.noStroke();
    p.fill(INK);
    p.text("電子（電流と逆向きに動く）", 298, y);
  }
  p.noStroke();
  p.fill(INK);
  p.text("家庭の交流は50 Hzか60 Hz。ここでは遅くして表示しています。", 520, y);
  p.textAlign(p.CENTER, p.CENTER);
}

/**
 * 画面全体を描く。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);
  p.push();
  p.scale(p.width / V_W);

  drawCircuit(p, "直流", state.dc, drawBattery);
  p.push();
  p.translate(PANEL_W, 0);
  drawCircuit(p, "交流", state.ac, drawAcSource, [
    {
      label: "電圧の実効値",
      value: formatValue(calculateEffectiveValue(state.acMaxVoltage), 1),
      unit: "V"
    }
  ]);
  p.pop();

  p.stroke(210);
  p.strokeWeight(1);
  p.line(PANEL_W, 15, PANEL_W, CIRCUIT.bottom + 28);
  drawNotes(p);
  p.pop();
}
