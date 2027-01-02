import { describe, expect, it } from "vitest";
import { solveCircuit } from "../../../vite/simulations/water-flow-model/ts/physics.js";
import {
  BASE_Y,
  buildWaterModel,
  CHANNEL_WIDTH,
  computeChannelWidth,
  computeFlowedArea,
  DROP_AREA,
  forEachDrop,
  HEIGHT_PER_VOLT
} from "../../../vite/simulations/water-flow-model/ts/water-model.js";

/** @typedef {import("../../../vite/simulations/water-flow-model/ts/physics.js").CircuitType} CircuitType */
/** @typedef {import("../../../vite/simulations/water-flow-model/ts/water-model.js").Stream} Stream */

const TYPES = /** @type {const} */ (["single", "series", "parallel"]);

/**
 * @param {CircuitType} type - 回路の種類
 * @param {number} [voltage] - 電源の電圧
 */
function build(type, voltage = 6) {
  return buildWaterModel(type, voltage, solveCircuit(type, voltage, 20, 30));
}

/**
 * @param {Stream} stream - 流れ
 * @param {number} flowedArea - 流れた水の面積
 */
function collectDrops(stream, flowedArea) {
  /** @type {{ x: number, y: number, width: number }[]} */
  const drops = [];
  forEachDrop(stream, flowedArea, (x, y, width) => drops.push({ x, y, width }));
  return drops;
}

/** @param {{ startY: number, endY: number }} slope - 坂 */
const drop = ({ startY, endY }) => endY - startY;

describe("computeChannelWidth", () => {
  it("抵抗が2倍になると幅が半分になり、ほかの水路より細い", () => {
    expect(computeChannelWidth(20)).toBeCloseTo(computeChannelWidth(10) / 2);
    expect(computeChannelWidth(10)).toBeLessThan(CHANNEL_WIDTH);
  });
});

describe("buildWaterModel", () => {
  it.each(TYPES)("くみ上げる高さは電源の電圧に比例する（%s）", (type) => {
    expect(BASE_Y - build(type, 12).topY).toBe(12 * HEIGHT_PER_VOLT);
    expect(BASE_Y - build(type, 6).topY).toBe(6 * HEIGHT_PER_VOLT);
    expect(build(type, 0).topY).toBe(BASE_Y);
  });

  it("直列では、各抵抗の電圧の分だけ2段に分かれて下がる", () => {
    const { slopes, topY } = build("series");
    expect(slopes[0].startY).toBe(topY);
    expect(drop(slopes[0])).toBeCloseTo(2.4 * HEIGHT_PER_VOLT);
    expect(slopes[1].startY).toBe(slopes[0].endY);
    expect(drop(slopes[1])).toBeCloseTo(3.6 * HEIGHT_PER_VOLT);
    expect(slopes[1].endY).toBeCloseTo(BASE_Y);
  });

  it("並列では、どちらの坂も電源の電圧と同じ高低差になる", () => {
    for (const slope of build("parallel").slopes) {
      expect(drop(slope)).toBeCloseTo(6 * HEIGHT_PER_VOLT);
    }
  });

  it("抵抗1つと直列は1本の流れで、並列は分岐した流れの和が全体に等しい", () => {
    expect(build("single").streams).toHaveLength(1);
    expect(build("series").streams).toHaveLength(1);
    const [total, first, second] = build("parallel").streams;
    expect(first.current + second.current).toBeCloseTo(total.current);
  });

  it.each(TYPES)("それぞれの流れの水路は途切れずにつながる（%s）", (type) => {
    for (const { channels } of build(type).streams) {
      channels.slice(1).forEach(({ x1, y1 }, i) => {
        expect(x1).toBe(channels[i].x2);
        expect(y1).toBeCloseTo(channels[i].y2);
      });
    }
  });

  it("並列の分岐した流れは、全体の流れの終わりから始まり、始まりで合流する", () => {
    const [total, ...branches] = build("parallel").streams;
    const split = total.channels[total.channels.length - 1];
    const [merge] = total.channels;
    for (const { channels } of branches) {
      const last = channels[channels.length - 1];
      expect([channels[0].x1, channels[0].y1]).toEqual([split.x2, split.y2]);
      expect([last.x2, last.y2]).toEqual([merge.x1, merge.y1]);
    }
  });
});

describe("computeFlowedArea", () => {
  it("流れる量は電流と時間に比例する", () => {
    expect(computeFlowedArea(0, 1)).toBe(0);
    expect(computeFlowedArea(0.4, 1)).toBeCloseTo(
      computeFlowedArea(0.2, 1) * 2
    );
    expect(computeFlowedArea(0.2, 3)).toBeCloseTo(
      computeFlowedArea(0.2, 1) * 3
    );
  });
});

describe("forEachDrop", () => {
  /**
   * 幅40の水路から幅10の水路へ続く流れ
   * @type {Stream}
   */
  const stream = {
    current: 1,
    channels: [
      { x1: 0, y1: 0, x2: 100, y2: 0, width: 40, closed: false },
      { x1: 100, y1: 0, x2: 500, y2: 0, width: 10, closed: false }
    ]
  };

  it("粒は、面積が等しくなる間隔で並ぶ", () => {
    const drops = collectDrops(stream, 0);
    expect(drops).toHaveLength((100 * 40 + 400 * 10) / DROP_AREA);
    expect(drops[1].x - drops[0].x).toBeCloseTo(DROP_AREA / 40);
    expect(drops[11].x - drops[10].x).toBeCloseTo(DROP_AREA / 10);
  });

  it("幅が1/4の水路では、粒が4倍の速さで進む", () => {
    const before = collectDrops(stream, 0);
    const after = collectDrops(stream, 100);
    expect(after[0].x - before[0].x).toBeCloseTo(100 / 40);
    expect(after[10].x - before[10].x).toBeCloseTo(100 / 10);
  });

  it("粒は水路の幅からはみ出さない", () => {
    for (const area of [0, 150, 12345]) {
      for (const { y, width } of collectDrops(stream, area)) {
        expect(Math.abs(y)).toBeLessThan(width / 2);
      }
    }
  });

  it("粒1つ分流れると、粒は上流からの順番を1つ進めて同じ粒が続く", () => {
    const before = collectDrops(stream, 0);
    const after = collectDrops(stream, DROP_AREA);
    expect(after[1].x).toBeCloseTo(before[1].x);
    expect(after[1].y).toBeCloseTo(before[0].y);
  });
});
