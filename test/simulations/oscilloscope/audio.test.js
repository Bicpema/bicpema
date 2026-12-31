import { afterEach, describe, expect, it, vi } from "vitest";
import {
  connectMic,
  SAMPLE_COUNT
} from "../../../vite/simulations/oscilloscope/ts/audio.js";

/**
 * getUserMediaと停止できるトラックを持つストリームを差し替える。
 * @returns 差し替えた関数とストリーム
 */
function stubMicrophone() {
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] };
  const getUserMedia = vi.fn().mockResolvedValue(stream);
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  return { track, stream, getUserMedia };
}

describe("connectMic", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("エコー除去を無効にして取得し、解析ノードにだけ接続する", async () => {
    const { stream, getUserMedia, track } = stubMicrophone();
    /** @type {{ fftSize?: number, smoothingTimeConstant?: number }} */
    const analyser = {};
    const source = { connect: vi.fn() };
    const context = {
      createAnalyser: vi.fn(() => analyser),
      createMediaStreamSource: vi.fn(() => source)
    };

    const result = await connectMic(/** @type {any} */ (context));

    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { echoCancellation: false }
    });
    expect(context.createMediaStreamSource).toHaveBeenCalledWith(stream);
    expect(source.connect).toHaveBeenCalledExactlyOnceWith(analyser);
    expect(result).toEqual({ source, analyser });
    expect(analyser.fftSize).toBe(SAMPLE_COUNT * 2);
    expect(analyser.smoothingTimeConstant).toBe(0.8);
    expect(track.stop).not.toHaveBeenCalled();
  });

  it("接続に失敗した場合は、取得したストリームを停止する", async () => {
    const { track } = stubMicrophone();
    const context = {
      createAnalyser: () => ({}),
      createMediaStreamSource: () => {
        throw new Error("接続失敗");
      }
    };

    await expect(connectMic(/** @type {any} */ (context))).rejects.toThrow(
      "接続失敗"
    );
    expect(track.stop).toHaveBeenCalledOnce();
  });
});
