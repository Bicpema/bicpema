// physics.ts は磁場と磁力線の計算を定義するファイルです。p5とDOMには依存しません。
// 棒磁石を、両端付近に置いた強さの等しいN極とS極（点磁荷）とみなします。

import { LINES_PER_STRENGTH, POLE_DISTANCE, V_H, V_W } from "./constants.js";

/** 位置やベクトル（y軸は下向き） */
export interface Point {
  x: number;
  y: number;
}

/** 棒磁石 */
export interface Magnet extends Point {
  /** S極からN極への向き（度）。右向きが0で、反時計回りが正 */
  angle: number;
  /** 磁力の強さ（相対値） */
  strength: number;
}

/** 磁極。強さはN極が正、S極が負 */
export interface Pole extends Point {
  strength: number;
}

/** 磁力線。点の並びは磁場の向きと同じ */
export type FieldLine = Point[];

/** 磁力線の始点・終点と磁極との距離 */
const POLE_RADIUS = 6;
/** 磁力線をたどる1歩の、最も近い磁極までの距離に対する割合 */
const STEP_RATIO = 0.1;
/** 1歩の最小値と、画面内での最大値 */
const MIN_STEP = 2;
const MAX_STEP = 14;
/** 1歩の途中で向きが変わってよい範囲（角度の余弦） */
const MIN_TURN_COSINE = 0.995;
/** 1本の磁力線をたどる歩数の上限 */
const MAX_STEPS = 1500;
/** 画面の端からこの距離を超えて離れたら、たどるのをやめる */
const OUTSIDE_LIMIT = 1500;
/** 磁場が0とみなす大きさ */
const ZERO_FIELD = 1e-9;

/**
 * 角度を0以上360未満にそろえる。
 * @param angle - 角度（度）
 * @returns 0以上360未満の角度（度）
 */
export function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

/**
 * 角度が表す向きの単位ベクトルを求める。
 * @param angle - 角度（度）。右向きが0で、反時計回りが正
 * @returns 単位ベクトル
 */
export function directionOf(angle: number): Point {
  const radian = (angle * Math.PI) / 180;
  return { x: Math.cos(radian), y: -Math.sin(radian) };
}

/**
 * 始点から終点への向きを角度で求める。
 * @param from - 始点
 * @param to - 終点
 * @returns 角度（度）。右向きが0で、反時計回りが正
 */
export function angleTo(from: Point, to: Point): number {
  return normalizeAngle(
    (Math.atan2(from.y - to.y, to.x - from.x) * 180) / Math.PI
  );
}

/**
 * 棒磁石の磁極を、N極、S極の順に並べて求める。
 * @param magnets - 棒磁石
 * @returns 磁極
 */
export function polesOf(magnets: Magnet[]): Pole[] {
  return magnets.flatMap(({ x, y, angle, strength }) => {
    const direction = directionOf(angle);
    const dx = direction.x * POLE_DISTANCE;
    const dy = direction.y * POLE_DISTANCE;
    return [
      { x: x + dx, y: y + dy, strength },
      { x: x - dx, y: y - dy, strength: -strength }
    ];
  });
}

/**
 * すべての磁極がつくる磁場を合成する。1つの磁極の磁場は距離の2乗に反比例する。
 * @param poles - 磁極
 * @param x - X座標
 * @param y - Y座標
 * @returns 磁場（相対値）。磁極と同じ位置では、その磁極の磁場を除く
 */
export function computeField(poles: Pole[], x: number, y: number): Point {
  let fieldX = 0;
  let fieldY = 0;
  for (const pole of poles) {
    const dx = x - pole.x;
    const dy = y - pole.y;
    const squared = dx * dx + dy * dy;
    const factor =
      squared === 0 ? 0 : pole.strength / (squared * Math.sqrt(squared));
    fieldX += dx * factor;
    fieldY += dy * factor;
  }
  return { x: fieldX, y: fieldY };
}

/**
 * 磁場の向きを角度で求める。
 * @param poles - 磁極
 * @param point - 位置
 * @returns 角度（度）。磁場が0で向きが決まらない場合はnull
 */
export function computeFieldAngle(poles: Pole[], point: Point): number | null {
  const field = computeField(poles, point.x, point.y);
  if (Math.hypot(field.x, field.y) < ZERO_FIELD) return null;
  return angleTo({ x: 0, y: 0 }, field);
}

/**
 * 磁場の向き、または逆向きに1歩進んだ位置を求める（中点法）。
 * @param poles - 磁極
 * @param from - 現在の位置
 * @param step - 進む距離。負の値なら磁場と逆向きに進む
 * @returns 次の位置。磁場が0で進めない場合はnull
 */
function advance(poles: Pole[], from: Point, step: number): Point | null {
  const first = computeField(poles, from.x, from.y);
  const firstSize = Math.hypot(first.x, first.y);
  if (firstSize < ZERO_FIELD) return null;
  const middle = computeField(
    poles,
    from.x + (first.x / firstSize) * (step / 2),
    from.y + (first.y / firstSize) * (step / 2)
  );
  const middleSize = Math.hypot(middle.x, middle.y);
  if (middleSize < ZERO_FIELD) return null;
  // 磁場が0の点の近くなど、向きが急に変わる場所では歩幅を縮めて、折れ線に見えないようにする
  const cosine =
    (first.x * middle.x + first.y * middle.y) / (firstSize * middleSize);
  if (cosine < MIN_TURN_COSINE && Math.abs(step) > MIN_STEP) {
    return advance(poles, from, step / 2);
  }
  return {
    x: from.x + (middle.x / middleSize) * step,
    y: from.y + (middle.y / middleSize) * step
  };
}

/**
 * 画面の外にどれだけ離れているかを求める。
 * @param point - 位置
 * @returns 画面の端からの距離。画面内では0以下
 */
function distanceOutside({ x, y }: Point): number {
  return Math.max(-x, x - V_W, -y, y - V_H);
}

/**
 * 磁極の近くから磁力線をたどる。N極からは磁場の向きに、S極からは逆向きに進む。
 * @param poles - 磁極
 * @param startPole - 始点の磁極
 * @param angle - 磁極から出る角度（度）
 * @returns 通過した点と、到達した磁極（到達しなかった場合はnull）
 */
function traceLine(
  poles: Pole[],
  startPole: Pole,
  angle: number
): { points: Point[]; end: Pole | null } {
  const sign = Math.sign(startPole.strength);
  const direction = directionOf(angle);
  let point: Point = {
    x: startPole.x + direction.x * POLE_RADIUS,
    y: startPole.y + direction.y * POLE_RADIUS
  };
  const points = [point];

  for (let i = 0; i < MAX_STEPS; i++) {
    let nearest = Infinity;
    for (const pole of poles) {
      const distance = Math.hypot(point.x - pole.x, point.y - pole.y);
      if (distance <= POLE_RADIUS && Math.sign(pole.strength) === -sign) {
        return { points, end: pole };
      }
      nearest = Math.min(nearest, distance);
    }
    const outside = distanceOutside(point);
    if (outside > OUTSIDE_LIMIT) break;

    const limit = outside > 0 ? Infinity : MAX_STEP;
    const step = Math.min(limit, Math.max(MIN_STEP, nearest * STEP_RATIO));
    const next = advance(poles, point, step * sign);
    if (!next) break;
    point = next;
    points.push(point);
  }
  return { points, end: null };
}

/**
 * 磁極のまわりで磁力線が少ない方向に、等間隔になるように補う角度を求める。
 * @param angles - すでに磁力線がある角度（度）
 * @param count - 磁極に必要な磁力線の本数
 * @returns 補う角度（度）
 */
export function fillAngles(angles: number[], count: number): number[] {
  const spacing = 360 / count;
  if (angles.length === 0) {
    return Array.from({ length: count }, (_, i) => (i + 0.5) * spacing);
  }
  const sorted = angles.map(normalizeAngle).sort((a, b) => a - b);
  return sorted.flatMap((angle, i) => {
    const next = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + 360;
    const sections = Math.max(1, Math.round((next - angle) / spacing));
    return Array.from({ length: sections - 1 }, (_, k) =>
      normalizeAngle(angle + ((next - angle) * (k + 1)) / sections)
    );
  });
}

/**
 * すべての棒磁石の合成磁場の磁力線を求める。
 * 各N極から磁力の強さに比例した本数を引き、S極に届く磁力線が少ない方向は、S極から逆向きにたどって補う。
 * @param magnets - 棒磁石
 * @returns 磁力線
 */
export function computeFieldLines(magnets: Magnet[]): FieldLine[] {
  const poles = polesOf(magnets);
  const lines: FieldLine[] = [];
  const arrivals = new Map<Pole, number[]>();

  magnets.forEach((magnet, index) => {
    const north = poles[index * 2];
    const count = magnet.strength * LINES_PER_STRENGTH;
    for (let i = 0; i < count; i++) {
      const angle = magnet.angle + ((i + 0.5) * 360) / count;
      const { points, end } = traceLine(poles, north, angle);
      lines.push(points);
      if (end) {
        const arrivalAngles = arrivals.get(end) ?? [];
        arrivalAngles.push(angleTo(end, points[points.length - 1]));
        arrivals.set(end, arrivalAngles);
      }
    }
  });

  magnets.forEach((magnet, index) => {
    const south = poles[index * 2 + 1];
    const count = magnet.strength * LINES_PER_STRENGTH;
    for (const angle of fillAngles(arrivals.get(south) ?? [], count)) {
      lines.push(traceLine(poles, south, angle).points.reverse());
    }
  });
  return lines;
}
