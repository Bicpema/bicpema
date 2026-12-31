import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawFlame } from "@bicpema/lib/components/flame.js";
import { drawIce } from "@bicpema/lib/components/ice.js";
import { drawWeight } from "@bicpema/lib/components/weight.js";
import { drawChamber } from "../../../vite/simulations/heat-engine/ts/logic.js";
import { state } from "../../../vite/simulations/heat-engine/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/flame.js", () => ({ drawFlame: vi.fn() }));
vi.mock("@bicpema/lib/components/ice.js", () => ({ drawIce: vi.fn() }));
vi.mock("@bicpema/lib/components/weight.js", () => ({ drawWeight: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, { stage: 0, weightOn: true, pistonY: 250 });
});

describe("熱機関の各段階の表示", () => {
  it.each([
    [0, true, "①", "加熱"],
    [1, true, "②", "加熱"],
    [2, false, "③", "冷却"],
    [3, false, "④", "冷却"]
  ])("段階%iでは説明と熱源を切り替える", (stage, weightOn, head, source) => {
    state.stage = stage;
    state.weightOn = weightOn;
    const p = recorderP5();

    drawChamber(p);

    expect(p.texts()).toHaveLength(1);
    expect(p.texts()[0].startsWith(head)).toBe(true);
    expect(vi.mocked(drawFlame).mock.calls.length).toBe(
      source === "加熱" ? 1 : 0
    );
    expect(vi.mocked(drawIce).mock.calls.length).toBe(
      source === "冷却" ? 1 : 0
    );
    expect(vi.mocked(drawWeight).mock.calls.length).toBe(weightOn ? 1 : 0);
  });
});
