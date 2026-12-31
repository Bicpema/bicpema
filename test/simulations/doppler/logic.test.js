import { describe, it, expect, beforeEach } from "vitest";
import { drawSimulation } from "../../../vite/simulations/doppler/ts/logic.js";
import {
  resetButtonAction,
  startButtonFunction,
  stopButtonFunction
} from "../../../vite/simulations/doppler/ts/element-function.js";
import { state } from "../../../vite/simulations/doppler/ts/state.js";
import { SOUND_SPEED } from "../../../vite/simulations/doppler/ts/constants.js";

/**
 * 指定した値以外の呼び出しを何もしない関数にしたp5のモック
 * @param {Record<string, any>} values - 使う値と関数
 */
function mockP(values) {
  return /** @type {any} */ (
    new Proxy(values, {
      get: (target, key) =>
        key in target ? target[String(key)] : () => undefined
    })
  );
}

const p = mockP({ width: 1000 });

beforeEach(() => {
  resetButtonAction();
  // resetButtonActionは速度を戻さないため、他のテストファイルが変えた値を引き継がないようにする
  state.speedValue = SOUND_SPEED;
});

describe("音波の発生", () => {
  it("再生中は0.1秒ごとに、その時点の音源の位置から音波を出す", () => {
    startButtonFunction();
    for (let i = 0; i < 12; i++) drawSimulation(p);

    expect(state.sounds).toHaveLength(2);
    expect(state.sounds[1].soundx).toBeGreaterThan(state.sounds[0].soundx);
  });

  it("停止中は音波を出さず、音源も動かない", () => {
    stopButtonFunction();
    for (let i = 0; i < 12; i++) drawSimulation(p);

    expect(state.sounds).toHaveLength(0);
    expect(state.count).toBe(0);
  });

  it("リセットすると経過と音波を消して停止する", () => {
    startButtonFunction();
    for (let i = 0; i < 12; i++) drawSimulation(p);
    resetButtonAction();

    expect(state.sounds).toHaveLength(0);
    expect(state.count).toBe(0);
    expect(state.clickedCount).toBe(false);
  });
});
