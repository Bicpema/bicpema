// water-model.ts は、回路の状態を3Dの水路の形と水の流れに置き換えるファイルです。p5とDOMには依存しません。
//
// 水路の深さは一定とし、幅を抵抗値に反比例させ、流量（幅 × 流速）を電流に比例させる。
// 水の粒は「通過した水面の面積」で位置を決めるため、細い水路では自然に流れが速くなり、
// 1本の流れの中では流量がどこでも等しくなる。

import type { CircuitState, CircuitType } from "./physics.js";
import type { Point3 } from "./view.js";

/** 水路の1区間。水面の中心線を、水が流れる向きに表す */
export interface Channel {
  from: Point3;
  to: Point3;
  /** 水路の幅 */
  width: number;
}

/** 分岐のない1本の流れ */
export interface Stream {
  /** 流れの順に並べた水路 */
  channels: Channel[];
  /** 流れに対応する電流 (A) */
  current: number;
}

/** 水流モデルの形 */
export interface WaterModel {
  /** 流れ。先頭は電源（ポンプ）を通る流れ */
  streams: Stream[];
  /** 抵抗を表す坂（R1、R2の順） */
  slopes: Channel[];
  /** くみ上げた水面の高さ */
  topY: number;
}

/** 水流モデルを描く領域の大きさ */
export const SCENE = { width: 600, height: 450 } as const;
/** 抵抗以外の水路の幅 */
export const CHANNEL_WIDTH = 40;
/** 電圧0Vに対応する水面の高さ */
export const BASE_Y = 300;
/** 水をくみ上げる管の位置 */
export const LIFT_X = 50;
/** くみ上げる管の奥行きの位置 */
export const LIFT_Z = 26;
/** 右端の位置 */
const RIGHT_X = 550;
/** 手前を通ってポンプへ戻る水路の位置 */
export const RETURN_Z = 150;
/** 並列の水路が分かれる幅の半分 */
const BRANCH_Z = 58;
/** 並列の水路が合流する位置 */
const MERGE_X = 460;
/** 電圧1Vあたりの水面の高さ */
export const HEIGHT_PER_VOLT = 18;
/** 抵抗値と水路の幅の積 */
const WIDTH_RESISTANCE_PRODUCT = 300;
/** 電流1Aが1秒間に運ぶ水面の面積 */
const FLOW_PER_AMPERE = 8000;
/** 水の粒1つが受け持つ水面の面積 */
export const DROP_AREA = 400;

/** 坂の左端・右端と、奥行きの位置 */
const SLOPE_POSITIONS: Record<
  CircuitType,
  { startX: number; endX: number; z: number }[]
> = {
  single: [{ startX: 170, endX: 420, z: 0 }],
  series: [
    { startX: 130, endX: 270, z: 0 },
    { startX: 330, endX: 470, z: 0 }
  ],
  parallel: [
    { startX: 190, endX: 400, z: -BRANCH_Z },
    { startX: 190, endX: 400, z: BRANCH_Z }
  ]
};
/** 並列の水路が分かれる位置 */
const SPLIT_X = 130;

/**
 * 抵抗値に対応する水路の幅を求める。抵抗が大きいほど細い。
 * @param resistance - 抵抗値 (Ω)
 * @returns 水路の幅
 */
export function computeChannelWidth(resistance: number): number {
  return WIDTH_RESISTANCE_PRODUCT / resistance;
}

/**
 * 折れ線に沿う、抵抗以外の水路を作る。
 * @param points - 折れ線の頂点 [x, y, z]
 * @returns 水路
 */
function connect(points: [number, number, number][]): Channel[] {
  const vertices = points.map(([x, y, z]) => ({ x, y, z }));
  return vertices.slice(1).map((to, i) => ({
    from: vertices[i],
    to,
    width: CHANNEL_WIDTH
  }));
}

/**
 * 回路の状態から、水路の形と流れを作る。
 * @param type - 回路の種類
 * @param voltage - 電源の電圧 (V)
 * @param circuit - 回路の状態
 * @returns 水流モデルの形
 */
export function buildWaterModel(
  type: CircuitType,
  voltage: number,
  { totalCurrent, resistors }: CircuitState
): WaterModel {
  const topY = BASE_Y - voltage * HEIGHT_PER_VOLT;

  let level = topY;
  const slopes = SLOPE_POSITIONS[type].map(({ startX, endX, z }, i) => {
    const startY = type === "parallel" ? topY : level;
    level = startY + resistors[i].voltage * HEIGHT_PER_VOLT;
    return {
      from: { x: startX, y: startY, z },
      to: { x: endX, y: level, z },
      width: computeChannelWidth(resistors[i].resistance)
    };
  });

  const isParallel = type === "parallel";
  const last = slopes[slopes.length - 1];
  // 低い水面から、手前の水路を通ってポンプへ戻り、高い位置までくみ上げられる流れ
  const supply = connect([
    [isParallel ? MERGE_X : last.to.x, BASE_Y, 0],
    [RIGHT_X, BASE_Y, 0],
    [RIGHT_X, BASE_Y, RETURN_Z],
    [LIFT_X, BASE_Y, RETURN_Z],
    [LIFT_X, BASE_Y, LIFT_Z],
    [LIFT_X, topY, LIFT_Z],
    [LIFT_X, topY, 0],
    [isParallel ? SPLIT_X : slopes[0].from.x, topY, 0]
  ]);

  if (isParallel) {
    return {
      topY,
      slopes,
      streams: [
        { channels: supply, current: totalCurrent },
        ...slopes.map((slope, i) => ({
          channels: [
            ...connect([
              [SPLIT_X, topY, 0],
              [SPLIT_X, topY, slope.from.z],
              [slope.from.x, topY, slope.from.z]
            ]),
            slope,
            ...connect([
              [slope.to.x, BASE_Y, slope.to.z],
              [MERGE_X, BASE_Y, slope.to.z],
              [MERGE_X, BASE_Y, 0]
            ])
          ],
          current: resistors[i].current
        }))
      ]
    };
  }

  const descent = slopes.flatMap((slope, i) => {
    const next = slopes[i + 1];
    if (!next) return [slope];
    return [slope, { from: slope.to, to: next.from, width: CHANNEL_WIDTH }];
  });
  return {
    topY,
    slopes,
    streams: [{ channels: [...supply, ...descent], current: totalCurrent }]
  };
}

/**
 * 電流に対応する、一定時間に流れる水面の面積を求める。
 * @param current - 電流 (A)
 * @param seconds - 時間 (s)
 * @returns 流れた水面の面積
 */
export function computeFlowedArea(current: number, seconds: number): number {
  return current * FLOW_PER_AMPERE * seconds;
}

/**
 * 流れの中の水の粒の位置を、上流から順に渡す。
 * @param stream - 流れ
 * @param flowedArea - これまでに流れた水面の面積
 * @param visit - 粒の位置と、粒がある水路の幅を受け取る関数
 */
export function forEachDrop(
  { channels }: Stream,
  flowedArea: number,
  visit: (x: number, y: number, z: number, width: number) => void
): void {
  const passed = Math.floor(flowedArea / DROP_AREA);
  let area = flowedArea - passed * DROP_AREA;
  let index = -passed;
  for (const { from, to, width } of channels) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dz = to.z - from.z;
    const horizontal = Math.hypot(dx, dz);
    const channelArea = Math.hypot(horizontal, dy) * width;
    // 水面に沿って、流れと垂直な向き。くみ上げる水では左右の向き
    const sideX = horizontal === 0 ? 1 : -dz / horizontal;
    const sideZ = horizontal === 0 ? 0 : dx / horizontal;
    while (area < channelArea) {
      const ratio = area / channelArea;
      // 粒が一列に並ばないよう、粒ごとに決まった量だけ流れと垂直にずらす
      const scatter = (((index * 0.618) % 1) + 1) % 1;
      const offset = (scatter - 0.5) * 0.7 * width;
      visit(
        from.x + dx * ratio + sideX * offset,
        from.y + dy * ratio,
        from.z + dz * ratio + sideZ * offset,
        width
      );
      area += DROP_AREA;
      index++;
    }
    area -= channelArea;
  }
}
