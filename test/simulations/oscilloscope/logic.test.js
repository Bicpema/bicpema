import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_COUNT } from "../../../vite/simulations/oscilloscope/ts/audio.js";
import { updateAudioData } from "../../../vite/simulations/oscilloscope/ts/logic.js";
import { state } from "../../../vite/simulations/oscilloscope/ts/state.js";

describe("updateAudioData", () => {
  beforeEach(() => {
    state.audioStarted = true;
    state.paused = false;
    state.displayMode = "waveform";
    state.analyser = /** @type {any} */ ({
      getFloatTimeDomainData: vi.fn(),
      getByteFrequencyData: vi.fn()
    });
    state.waveform = new Float32Array(0);
    state.spectrum = new Uint8Array(0);
  });

  it("表示中のモードのデータだけを取得する", () => {
    updateAudioData();

    expect(state.waveform).toHaveLength(SAMPLE_COUNT);
    expect(state.spectrum).toHaveLength(0);
  });

  it("一時停止中に切り替えた未取得のモードは、空のままにする", () => {
    updateAudioData();
    state.paused = true;
    state.displayMode = "spectrum";

    updateAudioData();

    expect(state.spectrum).toHaveLength(0);
  });
});
