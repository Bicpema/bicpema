import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawBook } from "@bicpema/lib/components/book.js";
import {
  drawSimulation,
  updateAnimation
} from "../../../vite/simulations/action-reaction/ts/logic.js";
import { computeForces } from "../../../vite/simulations/action-reaction/ts/physics.js";
import { state } from "../../../vite/simulations/action-reaction/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/book.js", () => ({ drawBook: vi.fn() }));
vi.mock("@bicpema/lib/components/dashed-line.js", () => ({
  drawDashedLine: vi.fn()
}));

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, {
    bookCount: 2,
    forces: computeForces(2, 1, 10),
    scale: 4,
    isPlaying: false,
    showGravity: true,
    showNormal: true,
    showReaction: true,
    showNumbers: true,
    displayed: new Map(),
    drop: { index: 0, offset: 0 },
    drag: null,
    hoverId: null,
    dirty: true,
    colors: {
      balance: "balance",
      balanceDim: "balanceDim",
      reaction: "reaction",
      reactionDim: "reactionDim"
    },
    bookImage: null
  });
});

describe("力の大きさのアニメーション", () => {
  it("一時停止中は即時に目標値になる", () => {
    state.drop.offset = 90;

    expect(updateAnimation(recorderP5())).toBe(true);

    expect(state.displayed.get("normal-1")).toBe(20);
    expect(state.drop.offset).toBe(0);
    expect(updateAnimation(recorderP5())).toBe(false);
  });

  it("再生中は目標値へ徐々に近づく", () => {
    state.isPlaying = true;
    state.drop.offset = 90;

    updateAnimation(recorderP5({ deltaTime: 16 }));

    const value = state.displayed.get("normal-1") ?? 0;
    expect(value).toBeGreaterThan(0);
    expect(value).toBeLessThan(20);
    expect(state.drop.offset).toBeLessThan(90);
  });
});

describe("力の表示", () => {
  it("力の名前・受け手・大きさを表示する", () => {
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toEqual(
      expect.arrayContaining([
        "机からの垂直抗力（本にはたらく） 20.0 N",
        "下の本からの垂直抗力（本にはたらく） 10.0 N",
        "本が机を押す力（机にはたらく） 20.0 N",
        "2 / 5 冊",
        "本1",
        "本2"
      ])
    );
  });

  it("数値を非表示にすると力の名前だけを表示する", () => {
    state.showNumbers = false;
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toContain("重力（本にはたらく）");
  });

  it("ホバー中の力とペアだけを太くし、他は薄くする", () => {
    state.hoverId = "normal-1";

    drawSimulation(recorderP5());

    // 凡例の2本を除く
    const forces = vi
      .mocked(drawArrow)
      .mock.calls.filter(([, , y1]) => y1 > 120);
    const thick = forces.filter(([, , , , , , style]) => style?.weight === 5.5);
    expect(thick.map(([, , , , , color]) => color)).toEqual([
      "balance",
      "reaction"
    ]);
    expect(
      forces.filter(([, , , , , c]) => String(c).endsWith("Dim"))
    ).toHaveLength(6);
  });

  it("変化がなければ再描画しない", () => {
    drawSimulation(recorderP5());
    const p = recorderP5();

    drawSimulation(p);

    expect(p.calls).toEqual([]);
  });
});

describe("本のドラッグと上限", () => {
  it("5冊積むとパレットを無効表示にする", () => {
    state.bookCount = 5;
    state.bookImage = /** @type {any} */ ({});
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toContain("上限（5冊）");
    expect(drawBook).toHaveBeenCalledTimes(6);
  });

  it.each(["palette", "stack"])(
    "%sからのドラッグ中は、ポインターの位置に本を描く",
    (source) => {
      state.drag = /** @type {any} */ ({
        source,
        x: 600,
        y: 200,
        overDesk: true,
        overTrash: true
      });
      const p = recorderP5();

      drawSimulation(p);

      expect(p.argsOf("rect")).toContainEqual([490, 173, 220, 54, 3]);
    }
  );
});
