// water-model.ts は、回路の状態を水路の形と水の流れに置き換えるファイルです。p5とDOMには依存しません。
//
// 水路の幅を抵抗値に反比例させ、流量（幅 × 流速）を電流に比例させる。
// 水の粒は「通過した面積」で位置を決めるため、細い水路では自然に流れが速くなり、
// 1本の流れの中では流量がどこでも等しくなる。

import type { CircuitState, CircuitType } from "./physics.js";

/** 水路の1区間。水は (x1, y1) から (x2, y2) へ流れる */
export interface Channel {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 水路の幅 */
  width: number;
  /** trueなら、水面のない閉じた管 */
  closed: boolean;
}

/** 分岐のない1本の流れ */
export interface Stream {
  /** 流れの順に並べた水路 */
  channels: Channel[];
  /** 流れに対応する電流 (A) */
  current: number;
}

/** 抵抗を表す坂の位置 */
export interface Slope {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

/** 水流モデルの形 */
export interface WaterModel {
  /** 流れ。先頭は電源（ポンプ）を通る流れ */
  streams: Stream[];
  /** 抵抗を表す坂（R1、R2の順） */
  slopes: Slope[];
  /** くみ上げた水路の中心の高さ */
  topY: number;
}

/** 水流モデルを描く領域の大きさ */
export const SCENE = { width: 600, height: 450 } as const;
/** 抵抗以外の水路の幅 */
export const CHANNEL_WIDTH = 40;
/** 電圧0Vに対応する水路の中心の高さ */
export const BASE_Y = 310;
/** ポンプへ戻る管の中心の高さ */
export const RETURN_Y = 420;
/** ポンプの管の位置 */
export const PUMP_X = 50;
/** 水路の右端の位置 */
export const RIGHT_X = 550;
/** 電圧1Vあたりの水面の高さ */
export const HEIGHT_PER_VOLT = 20;
/** 抵抗値と水路の幅の積 */
const WIDTH_RESISTANCE_PRODUCT = 300;
/** 電流1Aが1秒間に運ぶ水の面積 */
const FLOW_PER_AMPERE = 8000;
/** 水の粒1つが受け持つ面積 */
export const DROP_AREA = 400;

/** 坂の左端と右端の位置 */
const SLOPE_X: Record<CircuitType, [number, number][]> = {
  single: [[200, 400]],
  series: [
    [150, 270],
    [350, 470]
  ],
  parallel: [
    [150, 270],
    [370, 490]
  ]
};

/**
 * 抵抗値に対応する水路の幅を求める。抵抗が大きいほど細い。
 * @param resistance - 抵抗値 (Ω)
 * @returns 水路の幅
 */
export function computeChannelWidth(resistance: number): number {
  return WIDTH_RESISTANCE_PRODUCT / resistance;
}

/**
 * 折れ線に沿う水路を作る。
 * @param points - 折れ線の頂点
 * @param width - 水路の幅
 * @param closed - 閉じた管ならtrue
 * @returns 水路
 */
function connect(
  points: [number, number][],
  width = CHANNEL_WIDTH,
  closed = false
): Channel[] {
  return points.slice(1).map(([x2, y2], i) => {
    const [x1, y1] = points[i];
    return { x1, y1, x2, y2, width, closed };
  });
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
  const slopes = SLOPE_X[type].map(([startX, endX], i) => {
    const startY = type === "parallel" ? topY : level;
    const endY = startY + resistors[i].voltage * HEIGHT_PER_VOLT;
    level = endY;
    return { startX, startY, endX, endY };
  });
  const narrow = slopes.map(({ startX, startY, endX, endY }, i) =>
    connect(
      [
        [startX, startY],
        [endX, endY]
      ],
      computeChannelWidth(resistors[i].resistance)
    )
  );
  const [first] = slopes;
  const last = slopes[slopes.length - 1];

  // 最後の坂の下から、戻りの管とポンプを通って最初の坂の上まで
  const supply = [
    ...connect([
      [last.endX, BASE_Y],
      [RIGHT_X, BASE_Y]
    ]),
    ...connect(
      [
        [RIGHT_X, BASE_Y],
        [RIGHT_X, RETURN_Y],
        [PUMP_X, RETURN_Y],
        [PUMP_X, topY]
      ],
      CHANNEL_WIDTH,
      true
    ),
    ...connect([
      [PUMP_X, topY],
      [first.startX, topY]
    ])
  ];

  if (type === "parallel") {
    return {
      topY,
      slopes,
      streams: [
        { channels: supply, current: totalCurrent },
        {
          channels: [
            ...narrow[0],
            ...connect([
              [first.endX, BASE_Y],
              [last.endX, BASE_Y]
            ])
          ],
          current: resistors[0].current
        },
        {
          channels: [
            ...connect([
              [first.startX, topY],
              [last.startX, topY]
            ]),
            ...narrow[1]
          ],
          current: resistors[1].current
        }
      ]
    };
  }

  const descent =
    type === "series"
      ? [
          ...narrow[0],
          ...connect([
            [first.endX, first.endY],
            [last.startX, last.startY]
          ]),
          ...narrow[1]
        ]
      : narrow[0];
  return {
    topY,
    slopes,
    streams: [{ channels: [...supply, ...descent], current: totalCurrent }]
  };
}

/**
 * 電流に対応する、一定時間に流れる水の面積を求める。
 * @param current - 電流 (A)
 * @param seconds - 時間 (s)
 * @returns 流れた水の面積
 */
export function computeFlowedArea(current: number, seconds: number): number {
  return current * FLOW_PER_AMPERE * seconds;
}

/**
 * 流れの中の水の粒の位置を、上流から順に渡す。
 * @param stream - 流れ
 * @param flowedArea - これまでに流れた水の面積
 * @param visit - 粒の位置と、粒がある水路の幅を受け取る関数
 */
export function forEachDrop(
  { channels }: Stream,
  flowedArea: number,
  visit: (x: number, y: number, width: number) => void
): void {
  const passed = Math.floor(flowedArea / DROP_AREA);
  let area = flowedArea - passed * DROP_AREA;
  let index = -passed;
  for (const { x1, y1, x2, y2, width } of channels) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const channelArea = length * width;
    while (area < channelArea) {
      const ratio = area / channelArea;
      // 粒が一列に並ばないよう、粒ごとに決まった量だけ流れと垂直にずらす
      const scatter = (((index * 0.618) % 1) + 1) % 1;
      const offset = ((scatter - 0.5) * 0.7 * width) / length;
      visit(
        x1 + (x2 - x1) * ratio - (y2 - y1) * offset,
        y1 + (y2 - y1) * ratio + (x2 - x1) * offset,
        width
      );
      area += DROP_AREA;
      index++;
    }
    area -= channelArea;
  }
}
