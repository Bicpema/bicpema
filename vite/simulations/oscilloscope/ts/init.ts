import type p5 from "p5";
import { connectMic } from "./audio.js";
import { state } from "./state.js";
import { bindStartStopControls } from "@bicpema/lib/ui/play-controls.js";

export const FPS = 30;

/**
 * フレームレートを設定する。
 * @param p - p5インスタンス
 */
export function settingInit(p: p5) {
  p.frameRate(FPS);
}

/**
 * 表示モードの選択要素を取得する。
 * @returns 表示モードの選択要素を含むオブジェクト
 */
export function elementSelectInit() {
  return {
    modeSelect: document.querySelector("#modeSelect")
  };
}

/**
 * DOM要素の位置を初期化する（再配置が必要な要素はないため処理は行わない）。
 */
export function elementPositionInit() {}

/**
 * 音声入力の状態・一時停止状態・表示モード・波形とスペクトルのデータを初期化する。
 */
export function valueInit() {
  state.audioStarted = false;
  state.micError = false;
  state.micDisconnected = false;
  state.paused = false;
  state.displayMode = "waveform";
  state.waveform = new Float32Array(0);
  state.spectrum = new Uint8Array(0);
}

/** マイクの取得中かどうか。許可の確認中に重ねて取得しないようにする */
let isStarting = false;

/**
 * マイクが切断された場合に入力を破棄し、開始ボタンで再取得できる状態に戻す。
 * 信号が止まった波形は、入力中と誤解されないように消去する。
 */
function handleMicDisconnected() {
  state.source?.disconnect();
  state.source = null;
  state.analyser = null;
  state.audioStarted = false;
  state.micDisconnected = true;
  state.waveform = new Float32Array(0);
  state.spectrum = new Uint8Array(0);
}

/**
 * マイク入力を開始する。失敗した場合は、開始ボタンでやり直せる状態に戻す。
 * AudioContextはユーザー操作の中で再開する必要があるため、開始ボタンの処理から呼び出す。
 */
async function startMicInput() {
  if (isStarting) return;
  state.micError = false;
  state.micDisconnected = false;
  try {
    // HTTPで開いた場合などマイクを利用できない環境でも、例外はここで扱う
    state.context ??= new AudioContext();
    void state.context.resume();
    if (state.analyser) return;

    isStarting = true;
    const { source, analyser } = await connectMic(state.context);
    state.source = source;
    state.analyser = analyser;
    state.audioStarted = true;
    // 切断前の一時停止が残っていると、再取得しても波形が表示されないため解除する
    state.paused = false;
    // USBマイクを抜くなどで入力元が失われると、トラックにendedが通知される
    source.mediaStream
      .getAudioTracks()[0]
      .addEventListener("ended", handleMicDisconnected, { once: true });
  } catch (error) {
    // oxlint-disable-next-line no-console -- 原因を調査できるようにエラー内容を出力する
    console.error("マイク入力の開始に失敗しました。", error);
    state.micError = true;
  } finally {
    isStarting = false;
  }
}

/**
 * 開始・一時停止・再開ボタンと表示モードの選択要素にイベントを登録する。
 * 開始時にはマイク入力を初期化する。
 * @param p - p5インスタンス
 * @param elements - `elementSelectInit` で取得したDOM要素
 */
export function setupControls(
  p: p5,
  elements: ReturnType<typeof elementSelectInit>
) {
  bindStartStopControls(p, {
    startSelector: "#startButton",
    stopSelector: "#stopButton",
    resetSelector: "#restartButton",
    /** 音声入力を開始し、初回はマイク入力を取得する。 */
    onStart: () => {
      void startMicInput();
    },
    /** 表示を一時停止する。 */
    onStop: () => {
      state.paused = true;
    },
    /** 一時停止を解除する。 */
    onReset: () => {
      state.paused = false;
    },
    startAriaLabel: "音の入力開始",
    resetAriaLabel: "再開"
  });
  elements.modeSelect!.addEventListener("change", (event: Event) => {
    state.displayMode = (event.target as HTMLSelectElement).value;
  });
}
