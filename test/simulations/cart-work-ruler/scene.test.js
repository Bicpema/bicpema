import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawCart } from "@bicpema/lib/components/cart.js";
import {
  drawSimulation,
  CART_START_X,
  PM
} from "../../../vite/simulations/cart-work-ruler/ts/logic.js";
import { state } from "../../../vite/simulations/cart-work-ruler/ts/state.js";
import { recorderP5, element } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/cart.js", () => ({ drawCart: vi.fn() }));
vi.mock("@bicpema/lib/components/ground.js", () => ({ drawGround: vi.fn() }));
vi.mock("@bicpema/lib/components/book.js", () => ({ drawBook: vi.fn() }));

const s = /** @type {any} */ (state);

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(s, {
    mass_kg: 0.5,
    v0_ms: 2,
    force_N: 5,
    approachX_px: 100,
    velocity_ms: 2,
    penetration_m: 0,
    criticalExceeded: false,
    phase: "idle",
    isRunning: false,
    bookImage: null,
    playPauseButton: element()
  });
  for (const key of [
    "infoMassEl",
    "infoV0El",
    "infoFEl",
    "infoKe0El",
    "infoDEl",
    "infoWEl",
    "statusCriticalEl",
    "statusStoppedEl",
    "statusRunningEl",
    "statusKe0El",
    "statusKeEl"
  ]) {
    s[key] = element();
  }
});

/** 台車を描いた左端のx座標 */
const cartX = () => vi.mocked(drawCart).mock.calls[0][2];

describe("情報パネル", () => {
  it("はじめの運動エネルギーと仕事を表示する", () => {
    state.penetration_m = 0.2;
    state.phase = "stopped";

    drawSimulation(recorderP5());

    // (1/2)×0.5×2² = 1 J、5 N×0.2 m = 1 J
    expect(s.infoKe0El.html()).toBe("1.000");
    expect(s.infoWEl.html()).toBe("1.000");
    expect(s.infoDEl.html()).toBe("0.200");
  });

  it.each([
    ["contact", false, "statusRunningEl"],
    ["stopped", false, "statusStoppedEl"],
    ["stopped", true, "statusCriticalEl"]
  ])("%s（超過=%s）では %s だけを表示する", (phase, exceeded, visible) => {
    state.phase = /** @type {any} */ (phase);
    state.criticalExceeded = exceeded;

    drawSimulation(recorderP5());

    for (const key of [
      "statusRunningEl",
      "statusStoppedEl",
      "statusCriticalEl"
    ]) {
      expect(s[key].hasClass("hidden")).toBe(key !== visible);
    }
  });
});

describe("フェーズごとの表示", () => {
  it("待機中は開始位置に台車を置き、矢印を描かない", () => {
    drawSimulation(recorderP5());

    expect(cartX()).toBe(CART_START_X);
    expect(drawArrow).not.toHaveBeenCalled();
  });

  it("接近中は速度の矢印だけを表示する", () => {
    state.phase = "approach";
    const p = recorderP5();

    drawSimulation(p);

    expect(cartX()).toBe(100);
    expect(p.texts()).toContain("v = 2.00 m/s");
    expect(drawArrow).toHaveBeenCalledOnce();
  });

  it("接触中は抵抗力を速度と逆向きに描き、めり込み距離を示す", () => {
    state.phase = "contact";
    state.penetration_m = 0.1;
    const p = recorderP5();

    drawSimulation(p);

    const [velocity, force] = vi
      .mocked(drawArrow)
      .mock.calls.map(([, x1, , x2]) => x2 - x1);
    expect(velocity).toBeGreaterThan(0);
    expect(force).toBeLessThan(0);
    expect(p.texts()).toContain("F = 5 N");
    expect(p.texts()).toContain("めり込み距離 d = 0.100 m");
    expect(cartX()).toBe(355 + 0.1 * PM);
  });

  it("再生中は時間を進めてから描画する", () => {
    state.phase = "approach";
    state.isRunning = true;

    drawSimulation(recorderP5());

    expect(state.approachX_px).toBeGreaterThan(100);
  });
});
