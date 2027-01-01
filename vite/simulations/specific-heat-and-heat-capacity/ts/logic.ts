import type p5 from "p5";
import { state } from "./state.js";
import { SPECIFIC_HEAT, SPECIFIC_HEAT_LABELS, MASS_VALUES } from "./init.js";
import { computeTemperatureChange } from "./physics.js";
import { updateHeatGraph } from "./graph.js";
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
  drawObjectLabels(p, VH);
  drawHooksAndBalls(p, VH);
  updateGraph();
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
  const ctx = p.drawingContext as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(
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
  ctx.fillStyle = g;
  p.ellipse(x, y, r * 2, r * 2);
  p.pop();
}

/**
 * 各物質の温度変化を計算してグラフへ反映する。
 */
function updateGraph() {
  // ΔT = Q / (m × c)
  const [deltaA, deltaB] = [
    [state.massA, state.materialA],
    [state.massB, state.materialB]
  ].map(([mass, material]) =>
    computeTemperatureChange(
      HEAT_APPLIED,
      MASS_VALUES[mass],
      SPECIFIC_HEAT[material]
    )
  );
  updateHeatGraph(deltaA, deltaB);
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
