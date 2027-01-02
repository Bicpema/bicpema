// physics.ts は波の変位を計算するファイルです。p5とDOMに依存しません。

/** 水面上の位置（水面の中央を原点とする。cm） */
export interface Point {
  x: number;
  y: number;
}

/** 2つの波の設定 */
export interface WaveSettings {
  /** 波1の振幅 (cm) */
  amplitude1: number;
  /** 波2の振幅 (cm) */
  amplitude2: number;
  /** 波長 (cm) */
  wavelength: number;
  /** 振動数 (Hz) */
  frequency: number;
  /** 2つの波源の間隔 (cm) */
  separation: number;
}

/** 表示する波。波1のみ、波2のみ、合成波のいずれか */
export type WaveView = "wave1" | "wave2" | "sum";

/** ある位置での変位 (cm) */
export interface Displacements {
  wave1: number;
  wave2: number;
  sum: number;
}

/**
 * 波源から出た正弦波の、ある位置での変位を求める。波が届くまでは0とする。
 * @param amplitude - 振幅 (cm)
 * @param distance - 波源からの距離 (cm)
 * @param time - 波源が振動を始めてからの時間 (s)
 * @param settings - 波長と振動数
 * @returns 変位 (cm)
 */
export function calculateDisplacement(
  amplitude: number,
  distance: number,
  time: number,
  { wavelength, frequency }: Pick<WaveSettings, "wavelength" | "frequency">
): number {
  /** 波源が始めてから、この位置に届いた振動の回数 */
  const cycles = frequency * time - distance / wavelength;
  return cycles > 0 ? amplitude * Math.sin(2 * Math.PI * cycles) : 0;
}

/**
 * ある位置の、2つの波源からの距離を求める。波源は原点から左右に等しく離れている。
 * @param point - 位置 (cm)
 * @param separation - 波源の間隔 (cm)
 * @returns 波源1（左）と波源2（右）からの距離 (cm)
 */
export function calculateDistances(
  { x, y }: Point,
  separation: number
): [number, number] {
  return [Math.hypot(x + separation / 2, y), Math.hypot(x - separation / 2, y)];
}

/**
 * ある位置での、波1・波2・合成波の変位を求める。合成波の変位は、2つの波の変位の和になる。
 * @param point - 位置 (cm)
 * @param time - 時間 (s)
 * @param settings - 波の設定
 * @returns 変位 (cm)
 */
export function calculateDisplacements(
  point: Point,
  time: number,
  settings: WaveSettings
): Displacements {
  const [distance1, distance2] = calculateDistances(point, settings.separation);
  const wave1 = calculateDisplacement(
    settings.amplitude1,
    distance1,
    time,
    settings
  );
  const wave2 = calculateDisplacement(
    settings.amplitude2,
    distance2,
    time,
    settings
  );
  return { wave1, wave2, sum: wave1 + wave2 };
}

/**
 * 2つの波源からの距離の差が、波長の何倍かを求める。
 * 整数に近いほど強め合い、整数と0.5に近いほど弱め合う。
 * @param point - 位置 (cm)
 * @param settings - 波源の間隔と波長
 * @returns 距離の差を波長で割った値
 */
export function calculatePathDifferenceRatio(
  point: Point,
  { separation, wavelength }: Pick<WaveSettings, "separation" | "wavelength">
): number {
  const [distance1, distance2] = calculateDistances(point, separation);
  return Math.abs(distance1 - distance2) / wavelength;
}

/**
 * 表示用に丸めた変位を求める。丸めた値どうしでも、合成波が2つの波の和になるようにする。
 * @param displacements - 変位 (cm)
 * @returns 小数第2位までの文字列
 */
export function formatDisplacements({
  wave1,
  wave2
}: Displacements): Record<WaveView, string> {
  const hundredths1 = Math.round(wave1 * 100);
  const hundredths2 = Math.round(wave2 * 100);
  /**
   * 0.01cm単位の整数を文字列にする。「-0.00」にならないよう、0を足して符号を除く。
   * @param value - 0.01cm単位の変位
   * @returns 文字列
   */
  const format = (value: number) => ((value + 0) / 100).toFixed(2);
  return {
    wave1: format(hundredths1),
    wave2: format(hundredths2),
    sum: format(hundredths1 + hundredths2)
  };
}
