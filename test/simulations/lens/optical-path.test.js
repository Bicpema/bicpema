import { beforeEach, describe, expect, it, vi } from "vitest";
import { opticalPathDisplay } from "../../../vite/simulations/lens/ts/optical-path.js";
import { dashedLine } from "../../../vite/simulations/lens/ts/dashed-line.js";
import { state } from "../../../vite/simulations/lens/ts/state.js";

vi.mock("../../../vite/simulations/lens/ts/dashed-line.js", () => ({
  dashedLine: vi.fn()
}));

const WIDTH = 1280;
const HEIGHT = 720;
const IMG_HEIGHT = 60;
/** 光学台の左端からレンズまでの距離（px）。15cmに相当する */
const LENS_X = (4 * WIDTH) / 10;
const PX_PER_CM = LENS_X / 15;

/**
 * 2点を通る直線の、指定したx座標でのy座標を求める。
 * @param {number[]} line - 2点の座標 [x1, y1, x2, y2]
 * @param {number} x - x座標
 * @returns {number} y座標
 */
const yAt = ([x1, y1, x2, y2], x) => y1 + ((y2 - y1) * (x - x1)) / (x2 - x1);

/**
 * 光線を描画し、描画された線を返す。
 * @param {string} lens - レンズの種類
 * @param {number} focalLengthCm - 焦点距離（cm）
 * @param {number} objectDistanceCm - 物体のレンズからの距離（cm）
 * @returns {{ lines: number[][], dashedLines: number[][] }} 実線と点線の座標
 */
function drawRays(lens, focalLengthCm, objectDistanceCm) {
  const p = {
    width: WIDTH,
    height: HEIGHT,
    atan: Math.atan,
    tan: Math.tan,
    line: vi.fn(),
    rect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn()
  };
  Object.assign(state, {
    headImg: { width: 100 },
    lensSelect: { value: () => lens },
    focusLengthSlider: { value: () => LENS_X - focalLengthCm * PX_PER_CM },
    objectXSlider: { value: () => LENS_X - objectDistanceCm * PX_PER_CM },
    objectY: HEIGHT / 2 - IMG_HEIGHT,
    lensWidth: 50,
    lensHeight: 300
  });
  opticalPathDisplay(
    /** @type {any} */ (p),
    /** @type {any} */ ({ height: IMG_HEIGHT })
  );
  return {
    lines: p.line.mock.calls,
    dashedLines: vi.mocked(dashedLine).mock.calls.map(([, ...line]) => line)
  };
}

describe("opticalPathDisplay", () => {
  beforeEach(() => {
    vi.mocked(dashedLine).mockClear();
  });

  describe.each(["凸レンズ", "半分の凸レンズ"])("%s", (lens) => {
    it.each([
      [10, 5],
      [10, 9],
      [10, 12],
      [5, 3],
      [5, 9],
      [7.5, 5]
    ])(
      "焦点距離%dcm、物体の距離%dcmのとき、光軸に平行な光線が焦点を通る",
      (focalLengthCm, objectDistanceCm) => {
        const { lines } = drawRays(lens, focalLengthCm, objectDistanceCm);
        const refracted = lines.find(
          ([x, y]) => x === WIDTH / 2 && y === state.objectY
        );

        expect(refracted).toBeDefined();
        expect(
          yAt(refracted ?? [], WIDTH / 2 + focalLengthCm * PX_PER_CM)
        ).toBeCloseTo(HEIGHT / 2);
      }
    );

    it.each([
      [10, 5],
      [10, 9],
      [5, 3]
    ])(
      "焦点距離%dcm、物体の距離%dcmのとき、光線を延長した点線が虚像の先端で交わる",
      (focalLengthCm, objectDistanceCm) => {
        const { dashedLines } = drawRays(lens, focalLengthCm, objectDistanceCm);
        const magnification =
          focalLengthCm / (focalLengthCm - objectDistanceCm);
        const tipX = WIDTH / 2 - objectDistanceCm * magnification * PX_PER_CM;

        expect(dashedLines).toHaveLength(2);
        for (const line of dashedLines) {
          expect(yAt(line, tipX)).toBeCloseTo(
            HEIGHT / 2 - IMG_HEIGHT * magnification
          );
        }
      }
    );

    it("物体が焦点の外側にあるとき、点線を描画しない", () => {
      expect(drawRays(lens, 5, 6).dashedLines).toHaveLength(0);
    });
  });
});
