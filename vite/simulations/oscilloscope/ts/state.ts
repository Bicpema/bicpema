export const state = {
  audioStarted: false,
  micError: false,
  micDisconnected: false,
  paused: false,
  displayMode: "waveform",
  context: null as AudioContext | null,
  // 音声の入力元は、参照を保持してガベージコレクションを防ぐ
  source: null as MediaStreamAudioSourceNode | null,
  analyser: null as AnalyserNode | null,
  /** 波形の振幅値（-1〜1） */
  waveform: new Float32Array(0),
  /** スペクトルの強度値（0〜255） */
  spectrum: new Uint8Array(0)
};
