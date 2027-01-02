// element-function.ts は画面の操作による状態の変更を管理するファイルです。

import {
  ADD_POSITIONS,
  COMPASS_RADIUS,
  DEFAULT_STRENGTH,
  EDGE_MARGIN,
  HANDLE_DISTANCE,
  HANDLE_RADIUS,
  INITIAL_COMPASS,
  MAGNET_LENGTH,
  MAGNET_WIDTH,
  MAX_MAGNETS,
  STRENGTH_MAX,
  STRENGTH_MIN,
  V_H,
  V_W
} from "./constants.js";
import {
  angleTo,
  directionOf,
  normalizeAngle,
  type Magnet,
  type Point
} from "./physics.js";
import { createInitialMagnets, state, type Drag } from "./state.js";

/**
 * 値を範囲内に収める。
 * @param value - 値
 * @param min - 最小値
 * @param max - 最大値
 * @returns 範囲内の値
 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 磁場の再計算と再描画を要求する。 */
function requestFieldUpdate(): void {
  state.fieldDirty = true;
  state.dirty = true;
}

/**
 * 選択中の棒磁石を返す。
 * @returns 棒磁石
 */
export function selectedMagnet(): Magnet {
  return state.magnets[state.selected];
}

/**
 * 回転ハンドルの位置を求める。
 * @param magnet - 棒磁石
 * @returns 回転ハンドルの中心
 */
export function handlePosition(magnet: Magnet): Point {
  const direction = directionOf(magnet.angle);
  return {
    x: magnet.x + direction.x * HANDLE_DISTANCE,
    y: magnet.y + direction.y * HANDLE_DISTANCE
  };
}

/** ほかの棒磁石から最も離れた候補の位置に、棒磁石を追加して選択する。 */
export function addMagnet(): void {
  if (state.magnets.length >= MAX_MAGNETS) return;
  /**
   * 最も近い棒磁石までの距離を求める。
   * @param position - 位置
   * @returns 距離
   */
  const clearance = (position: Point) =>
    Math.min(
      ...state.magnets.map(({ x, y }) =>
        Math.hypot(x - position.x, y - position.y)
      )
    );
  const position = ADD_POSITIONS.reduce((best, candidate) =>
    clearance(candidate) > clearance(best) ? candidate : best
  );
  state.magnets.push({ ...position, angle: 0, strength: DEFAULT_STRENGTH });
  state.selected = state.magnets.length - 1;
  requestFieldUpdate();
}

/** 選択中の棒磁石を削除し、最も手前の棒磁石を選択する。最後の1本は削除しない。 */
export function removeMagnet(): void {
  if (state.magnets.length <= 1) return;
  state.magnets.splice(state.selected, 1);
  state.selected = state.magnets.length - 1;
  requestFieldUpdate();
}

/** 選択中の棒磁石のN極とS極を入れ替える。 */
export function flipMagnet(): void {
  setAngle(selectedMagnet().angle + 180);
}

/**
 * 選択中の棒磁石の向きを変える。
 * @param angle - N極の向き（度）
 */
export function setAngle(angle: number): void {
  if (!Number.isFinite(angle)) return;
  selectedMagnet().angle = normalizeAngle(Math.round(angle));
  requestFieldUpdate();
}

/**
 * 選択中の棒磁石の磁力の強さを変える。
 * @param strength - 磁力の強さ（相対値）
 */
export function setStrength(strength: number): void {
  if (!Number.isFinite(strength)) return;
  selectedMagnet().strength = clamp(
    Math.round(strength),
    STRENGTH_MIN,
    STRENGTH_MAX
  );
  requestFieldUpdate();
}

/**
 * 磁力線の表示を切り替える。
 * @param visible - 表示するか
 */
export function setFieldLinesVisible(visible: boolean): void {
  state.showFieldLines = visible;
  state.dirty = true;
}

/** 棒磁石、方位磁針、磁力線の表示を初期状態に戻す。 */
export function resetAll(): void {
  state.magnets = createInitialMagnets();
  state.selected = 0;
  state.compass = { ...INITIAL_COMPASS };
  state.showFieldLines = true;
  state.drag = null;
  requestFieldUpdate();
}

/**
 * 位置が棒磁石の上にあるかを判定する。
 * @param magnet - 棒磁石
 * @param point - 位置
 * @param minRadius - つかめる範囲の最小の半径
 * @returns 棒磁石の上にあるなら true
 */
function isOnMagnet(magnet: Magnet, point: Point, minRadius: number): boolean {
  const direction = directionOf(magnet.angle);
  const dx = point.x - magnet.x;
  const dy = point.y - magnet.y;
  const along = Math.abs(dx * direction.x + dy * direction.y);
  const across = Math.abs(dx * direction.y - dy * direction.x);
  return (
    along <= MAGNET_LENGTH / 2 &&
    across <= Math.max(MAGNET_WIDTH / 2, minRadius)
  );
}

/**
 * 指定した位置でつかめる対象を探す。
 * @param point - 位置
 * @param minRadius - つかめる範囲の最小の半径
 * @returns 対象と、棒磁石の番号。何もなければ null
 */
export function findTarget(
  point: Point,
  minRadius: number
): { target: Drag["target"]; index: number } | null {
  const index = state.selected;
  const handle = handlePosition(selectedMagnet());
  /**
   * 円形の対象をつかめる位置かを判定する。
   * @param center - 対象の中心
   * @param radius - 対象の半径
   * @returns つかめるなら true
   */
  const isNear = (center: Point, radius: number) =>
    Math.hypot(point.x - center.x, point.y - center.y) <=
    Math.max(radius, minRadius);

  if (isNear(state.compass, COMPASS_RADIUS)) {
    return { target: "compass", index };
  }
  if (isNear(handle, HANDLE_RADIUS)) return { target: "handle", index };
  for (let i = state.magnets.length - 1; i >= 0; i--) {
    if (isOnMagnet(state.magnets[i], point, minRadius)) {
      return { target: "magnet", index: i };
    }
  }
  return null;
}

/**
 * 指定した位置にある対象のドラッグを始める。棒磁石の場合は選択して最も手前に移す。
 * @param point - 位置
 * @param minRadius - つかめる範囲の最小の半径
 */
export function startDrag(point: Point, minRadius: number): void {
  const found = findTarget(point, minRadius);
  if (!found) return;
  if (found.target === "magnet") {
    const [magnet] = state.magnets.splice(found.index, 1);
    state.magnets.push(magnet);
    state.selected = state.magnets.length - 1;
  }
  const center = {
    magnet: selectedMagnet(),
    handle: handlePosition(selectedMagnet()),
    compass: state.compass
  }[found.target];
  state.drag = {
    target: found.target,
    offsetX: center.x - point.x,
    offsetY: center.y - point.y
  };
  state.dirty = true;
}

/**
 * ドラッグしている対象を動かす。
 * @param point - 位置
 */
export function moveDrag(point: Point): void {
  const { drag } = state;
  if (!drag) return;
  const x = point.x + drag.offsetX;
  const y = point.y + drag.offsetY;
  if (drag.target === "handle") {
    const magnet = selectedMagnet();
    if (x !== magnet.x || y !== magnet.y) setAngle(angleTo(magnet, { x, y }));
    return;
  }
  const moved = drag.target === "compass" ? state.compass : selectedMagnet();
  moved.x = clamp(x, EDGE_MARGIN, V_W - EDGE_MARGIN);
  moved.y = clamp(y, EDGE_MARGIN, V_H - EDGE_MARGIN);
  if (drag.target === "magnet") state.fieldDirty = true;
  state.dirty = true;
}

/** ドラッグを終える。 */
export function endDrag(): void {
  state.drag = null;
}
