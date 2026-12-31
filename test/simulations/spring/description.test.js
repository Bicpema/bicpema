import { describe, it, expect } from "vitest";
import { describeSprings } from "../../../vite/simulations/spring/ts/description.js";

const upper = { combination: 1, konstant: 1, weight: 2, amplitude: 100 };
const lower = { combination: 3, konstant: 4, weight: 5, amplitude: 50 };

describe("describeSprings", () => {
  it("上下それぞれの設定を伝える", () => {
    const text = describeSprings(upper, lower, false);
    expect(text).toContain("上のばねは単独、ばね定数1、質量2kg");
    expect(text).toContain("下のばねは直列、ばね定数4、質量5kg");
  });

  it("再生状態を伝える", () => {
    expect(describeSprings(upper, lower, false)).toContain("停止しています");
    expect(describeSprings(upper, lower, true)).toContain("振動中");
  });
});
