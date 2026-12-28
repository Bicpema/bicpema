import p5 from "p5";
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
  state.paused = false;
  state.displayMode = "waveform";
  state.waveform = [];
  state.spectrum = [];
}

/**
 * マイク入力とFFTを生成する。取得に失敗した場合は、開始ボタンでやり直せる状態に戻す。
 */
function startMicInput() {
  const mic = new p5.AudioIn();
  state.mic = mic;
  state.micError = false;

  /** 失敗を画面に反映し、取得済みのストリームを解放してマイク入力を破棄する。 */
  const handleError = (error: unknown) => {
    // oxlint-disable-next-line no-console -- 原因を調査できるようにエラー内容を出力する
    console.error("マイク入力の開始に失敗しました。", error);
    // AudioContextへの接続で失敗した場合はストリームが残るため停止する
    (mic as { stream?: MediaStream }).stream
      ?.getTracks()
      .forEach((track) => track.stop());
    state.mic = null;
    state.fft = null;
    state.micError = true;
  };

  state.fft = new p5.FFT();
  state.fft.setInput(mic);

  // HTTPで開いた場合などマイクを利用できない環境では、startが同期的に例外を投げる
  try {
    mic.start(() => {
      state.audioStarted = true;
    }, handleError);
  } catch (error) {
    handleError(error);
  }
}

/**
 * 開始・一時停止・再開ボタンと表示モードの選択要素にイベントを登録する。
 * 開始時にはマイク入力とFFTを初期化する。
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
    /** 音声入力を開始し、初回はマイク入力とFFTを生成する。 */
    onStart: () => {
      p.userStartAudio();
      if (!state.mic) startMicInput();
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
