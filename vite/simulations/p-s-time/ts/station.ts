// station.ts は観測点の位置と選択を管理するファイルです。

import { HYPOCENTER, SECTION_SIZE, SURFACE_SNAP_DEPTH } from "./constants.js";
import { calculateDistance, type Position } from "./physics.js";
import { state } from "./state.js";

/**
 * 各観測点の震源距離を返す。
 * @returns 震源距離 (km)
 */
export function getDistances() {
  return state.stations.map((station) =>
    calculateDistance(HYPOCENTER, station)
  );
}

/**
 * 位置を断面図の範囲内に収める。地表に近い位置は地表に合わせる。
 * @param position - 位置 (km)
 * @returns 範囲内の位置 (km)
 */
export function clampPosition({ x, depth }: Position): Position {
  return {
    x: Math.min(Math.max(x, 0), SECTION_SIZE.width),
    depth: depth < SURFACE_SNAP_DEPTH ? 0 : Math.min(depth, SECTION_SIZE.depth)
  };
}

/**
 * 指定した位置に最も近い観測点を探す。
 * @param position - 位置 (km)
 * @param radius - 観測点とみなす距離 (km)
 * @returns 観測点の番号。範囲内になければnull
 */
export function findStation(position: Position, radius: number) {
  let nearest: number | null = null;
  let nearestDistance = radius;
  for (const [index, station] of state.stations.entries()) {
    const distance = calculateDistance(position, station);
    if (distance <= nearestDistance) {
      nearest = index;
      nearestDistance = distance;
    }
  }
  return nearest;
}

/**
 * 指定した位置の観測点を選択し、ドラッグを始める。
 * @param position - 位置 (km)
 * @param radius - 観測点とみなす距離 (km)
 * @returns 観測点を選択したか
 */
export function startDrag(position: Position, radius: number) {
  const index = findStation(position, radius);
  if (index === null) return false;
  state.draggingIndex = index;
  state.selectedIndex = index;
  return true;
}

/**
 * ドラッグしている観測点を動かす。
 * @param position - 移動先の位置 (km)
 * @returns 観測点を動かしたか
 */
export function dragStation(position: Position) {
  if (state.draggingIndex === null) return false;
  state.stations[state.draggingIndex] = clampPosition(position);
  return true;
}

/** ドラッグを終える。 */
export function endDrag() {
  state.draggingIndex = null;
}
