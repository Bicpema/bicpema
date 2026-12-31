/** FFTのサイズ。波形とスペクトルは、この半分の点数を表示する */
const FFT_SIZE = 2048;

/** 波形・スペクトルで取得するサンプル数 */
export const SAMPLE_COUNT = FFT_SIZE / 2;

/** スペクトルの時間方向の平滑化の度合い（0〜1） */
const SMOOTHING = 0.8;

/**
 * マイク入力をAnalyserNodeに接続する。
 * 出力先（スピーカー）には接続しないため、ハウリングは起きない。
 * 接続に失敗した場合は、取得済みのストリームを停止して例外を送出する。
 * @param context - 音声の処理に使うAudioContext
 * @returns マイクの入力元と解析ノード
 */
export async function connectMic(context: AudioContext) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false }
  });
  try {
    const analyser = context.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    analyser.smoothingTimeConstant = SMOOTHING;
    const source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    return { source, analyser };
  } catch (error) {
    stream.getTracks().forEach((track) => track.stop());
    throw error;
  }
}
