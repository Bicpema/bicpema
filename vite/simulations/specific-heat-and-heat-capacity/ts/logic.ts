import { state } from "./state.js";
import { SPECIFIC_HEAT, SPECIFIC_HEAT_LABELS, MASS_VALUES } from "./init.js";
import { computeTemperatureChange } from "./physics.js";
import { drawGasBurner } from "@bicpema/lib/components/gas-burner.js";

/**
 * 仮想キャンバス幅（オリジナルcanvas幅と同一）
 * p.scale(p.width / VW) で実キャンバスへマッピングする。
 */
const VW = 1200;

/** ラベルテキストの共通フォントサイズ */
const LABEL_FONT_SIZE = 26;
/** フックバー・吊り下げ線の色 */
const HOOK_COLOR: [number, number, number] = [181, 166, 66];
/** フックバー・吊り下げ線のY座標 */
const HOOK_Y = 70;
/** フックバーの幅 */
const HOOK_BAR_WIDTH = 165;
/** フックバーの高さ */
const HOOK_BAR_HEIGHT = 20;
/** 吊り下げ線の下端オフセット（球の中心からの余白） */
const HOOK_LINE_BOTTOM_OFFSET = 30;
/** 物質Aの吊り下げ位置（中心x座標） */
const OBJECT_A_X = 215;
/** 物質Bの吊り下げ位置（中心x座標） */
const OBJECT_B_X = 354;
/** 質量「大」選択時の球の半径 */
const BALL_RADIUS_LARGE = 50;
/** 質量「小」選択時の球の半径 */
const BALL_RADIUS_SMALL = 30;
/** グラフ線を計算する際に加える熱量 Q */
const HEAT_APPLIED = 5000;
/** 物質Aのグラフ線・凡例の色 */
const MATERIAL_A_COLOR: [number, number, number] = [255, 0, 0];
/** 物質Bのグラフ線・凡例の色 */
const MATERIAL_B_COLOR: [number, number, number, number] = [0, 0, 255, 150];

/**
 * シミュレーション全体を描画する。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  const VH = VW * (p.height / p.width);

  p.push();
  p.scale(p.width / VW);

  p.background(255);

  drawBurners(p, VH);
  drawGraphBackground(p, VH);
  drawObjectLabels(p, VH);
  drawHooksAndBalls(p, VH);
  drawGraphLines(p, VH);
  drawSpecificHeatLabels(p, VH);

  p.pop();
}

/**
 * バーナー画像を描画する。
 * @param p -
 * @param VH - 仮想キャンバス高さ
 */
function drawBurners(p: p5, VH: number) {
  if (!state.burnerImg) return;
  drawGasBurner(
    p,
    state.burnerImg,
    VW / 8,
    VH / 3,
    state.burnerImg.width,
    state.burnerImg.height
  );
  drawGasBurner(
    p,
    state.burnerImg,
    VW / 4.13,
    VH / 3,
    state.burnerImg.width,
    state.burnerImg.height
  );
}

/**
 * グラフ領域の背景（青枠 + 白内側）を描画する。
 * @param p -
 * @param VH -
 */
function drawGraphBackground(p: p5, VH: number) {
  p.push();
  p.noStroke();
  p.fill(185, 220, 255);
  p.rect((VW / 2) * 0.98, VH / 12, VW / 2.1, VW / 2.4);
  p.fill(255);
  p.rect((VW / 2) * 1.05, VH / 9.5, VW / 2.35, VW / 2.75);
  p.pop();
}

/**
 * 「物質A」「物質B」のラベルテキストを描画する。
 * @param p -
 * @param VH -
 */
function drawObjectLabels(p: p5, VH: number) {
  p.push();
  p.noStroke();
  p.fill(0);
  p.textSize(LABEL_FONT_SIZE);
  p.textAlign(p.LEFT, p.CENTER);
  p.text("物質A", (VW / 2) * 0.2, VW / 10);
  p.text("物質B", (VW / 2) * 0.63, VW / 10);
  p.pop();
}

/**
 * フックバー・吊り下げ線・物質球を描画する。
 * @param p -
 * @param VH -
 */
function drawHooksAndBalls(p: p5, VH: number) {
  p.push();
  p.fill(...HOOK_COLOR);
  p.stroke(...HOOK_COLOR);
  p.strokeWeight(1);
  p.rect(50, HOOK_Y, HOOK_BAR_WIDTH, HOOK_BAR_HEIGHT);
  p.rect(354, HOOK_Y, HOOK_BAR_WIDTH, HOOK_BAR_HEIGHT);
  p.strokeWeight(3);
  p.line(OBJECT_A_X, HOOK_Y, OBJECT_A_X, VH / 3.15 - HOOK_LINE_BOTTOM_OFFSET);
  p.line(OBJECT_B_X, HOOK_Y, OBJECT_B_X, VH / 3.15 - HOOK_LINE_BOTTOM_OFFSET);
  p.pop();

  // 物質A
  const rA = state.massA === 0 ? BALL_RADIUS_LARGE : BALL_RADIUS_SMALL;
  const yA = state.massA === 0 ? VH / 3.4 : VH / 3.15;
  drawMaterialBall(p, OBJECT_A_X, yA, rA, state.materialA);

  // 物質B
  const rB = state.massB === 0 ? BALL_RADIUS_LARGE : BALL_RADIUS_SMALL;
  const yB = state.massB === 0 ? VH / 3.4 : VH / 3.15;
  drawMaterialBall(p, OBJECT_B_X, yB, rB, state.materialB);
}

/**
 * 放射状グラデーションで物質球を描画する。
 * @param p -
 * @param x - 中心x（仮想px）
 * @param y - 中心y（仮想px）
 * @param r - 半径（仮想px）
 * @param type - 物質タイプ（0-4）
 */
function drawMaterialBall(
  p: p5,
  x: number,
  y: number,
  r: number,
  type: number
) {
  const gradColors = [
    ["rgb(245,245,245)", "rgb(180,180,180)"], // アルミ
    ["rgb(200,200,200)", "rgb(80,80,80)"], // 鉄
    ["rgb(255,180,120)", "rgb(140,70,30)"], // 銅
    ["rgb(255,255,255)", "rgb(160,160,160)"], // 銀
    ["rgb(230,230,240)", "rgb(120,120,150)"] // 水銀
  ];
  const [c0, c1] = gradColors[type] ?? gradColors[0];
  const g = p.drawingContext.createRadialGradient(
    x - r * 0.3,
    y - r * 0.3,
    r * 0.1,
    x,
    y,
    r
  );
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);

  p.push();
  p.noStroke();
  p.drawingContext.fillStyle = g;
  p.ellipse(x, y, r * 2, r * 2);
  p.pop();
}

/**
 * T-Qグラフの軸・グラフ線・凡例を描画する。
 * @param p -
 * @param VH -
 */
function drawGraphLines(p: p5, VH: number) {
  const ysize = VW / 2.75; // グラフ内側高さ（px）
  const xsize = VW / 2.35; // グラフ内側幅（px）
  const gx0 = (VW / 2) * 1.05; // グラフ内側左端x
  const gy0 = VH / 9.5; // グラフ内側上端y
  const axBottom = gy0 + ysize; // グラフ下端y（X軸位置）
  const axRight = gx0 + xsize; // グラフ右端x

  // --- Y軸 ---
  p.push();
  p.stroke(0);
  p.strokeWeight(2);
  p.fill(0);
  p.line(gx0, gy0, gx0, axBottom);
  p.noStroke();
  p.triangle((VW / 2) * 1.04, VH / 8, gx0, gy0, (VW / 2) * 1.06, VH / 8);
  p.pop();

  // --- X軸 ---
  p.push();
  p.stroke(0);
  p.strokeWeight(2);
  p.fill(0);
  p.line(axRight, axBottom, gx0, axBottom);
  p.noStroke();
  p.triangle(
    axRight,
    axBottom,
    axRight * 0.986,
    axBottom * 0.99,
    axRight * 0.986,
    axBottom * 1.01
  );
  p.pop();

  // --- 軸ラベル ---
  p.push();
  p.noStroke();
  p.fill(0);
  p.textSize(LABEL_FONT_SIZE);
  p.textAlign(p.CENTER, p.CENTER);
  p.text("加熱時間(加えた熱量(Q))", (VW / 2) * 1.42, VW / 2.55 + VH / 9.5);
  p.text("温", (VW / 2) * 0.99, (VH / 9.5) * 1.3);
  p.text("度", (VW / 2) * 0.99, (VH / 9.5) * 1.6);
  p.text("(K)", (VW / 2) * 0.985, (VH / 9.5) * 1.91);
  p.pop();

  // ΔT = Q / (m × c)  →  lineOriginY から deltaY ピクセル上がる
  const lineOriginY = gy0 + (ysize * 6) / 7;

  // --- 物質A グラフ線（赤）---
  const massA = MASS_VALUES[state.massA];
  const cA = SPECIFIC_HEAT[state.materialA];
  const deltaYA = computeTemperatureChange(HEAT_APPLIED, massA, cA);

  p.push();
  p.stroke(...MATERIAL_A_COLOR);
  p.strokeWeight(1);
  p.line(gx0, lineOriginY, axRight, lineOriginY - deltaYA);
  // 凡例
  const legAy = gy0 + (ysize * 0.5) / 7;
  p.line((VW / 2) * 1.1, legAy, (VW / 2) * 1.2, legAy);
  p.fill(...MATERIAL_A_COLOR);
  p.noStroke();
  p.textSize(LABEL_FONT_SIZE);
  p.textAlign(p.LEFT, p.CENTER);
  p.text("物質A", (VW / 2) * 1.21, gy0 + (ysize * 0.6) / 7);
  p.pop();

  // --- 物質B グラフ線（青）---
  const massB = MASS_VALUES[state.massB];
  const cB = SPECIFIC_HEAT[state.materialB];
  const deltaYB = computeTemperatureChange(HEAT_APPLIED, massB, cB);

  p.push();
  p.stroke(...MATERIAL_B_COLOR);
  p.strokeWeight(1);
  p.line(gx0, lineOriginY, axRight, lineOriginY - deltaYB);
  // 凡例
  const legBy = gy0 + (ysize * 1.2) / 7;
  p.line((VW / 2) * 1.1, legBy, (VW / 2) * 1.2, legBy);
  p.fill(...MATERIAL_B_COLOR);
  p.noStroke();
  p.textSize(LABEL_FONT_SIZE);
  p.textAlign(p.LEFT, p.CENTER);
  p.text("物質B", (VW / 2) * 1.21, gy0 + (ysize * 1.35) / 7);
  p.pop();
}

/**
 * 各物質の比熱値をテキストで表示する。
 * @param p -
 * @param VH -
 */
function drawSpecificHeatLabels(p: p5, VH: number) {
  p.push();
  p.noStroke();
  p.fill(0);
  p.textSize(LABEL_FONT_SIZE);
  p.textAlign(p.LEFT, p.CENTER);
  p.text(
    SPECIFIC_HEAT_LABELS[state.materialA] + " (J/(g·K))",
    VW / 100,
    VH / 4.5
  );
  p.text(
    SPECIFIC_HEAT_LABELS[state.materialB] + " (J/(g·K))",
    VW / 3.3,
    VH / 4.5
  );
  p.pop();
}
