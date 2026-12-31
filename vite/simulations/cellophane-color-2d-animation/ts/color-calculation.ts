// color-calculation.jsは偏光板・セロハンを透過した光の色の計算専用のファイルです。

import type p5 from "p5";
import { readValue } from "./input.js";
import { state } from "./state.js";
import { computePhaseRetardation } from "./physics.js";
import { createLazyImporter } from "@bicpema/lib/utils/lazy-import.js";
import {
  WAVELENGTH_MIN,
  WAVELENGTH_MAX,
  BLANK_IMAGE_GRAY_LEVEL,
  XYZ_TO_SRGB_MATRIX,
  SRGB_LINEAR_THRESHOLD,
  SRGB_LINEAR_SCALE,
  SRGB_GAMMA,
  SRGB_GAMMA_SCALE,
  SRGB_GAMMA_OFFSET,
  SHEET_COUNT_RANGE,
  ROTATE_ANGLE_RANGE,
  OPD_RANGE
} from "./constants.js";
import { r_theta, mai_r_theta, jhons } from "./jones-matrix.js";

// mathjsの動的importをモジュール読み込み時に開始する。p5のpreload()による
// CSV/画像の取得と並行して読み込まれるため、setup()到達時には解決済みになる想定。
const loadMath = createLazyImporter(
  async () => (await import("./mathjs")).math
);
let math: typeof import("./mathjs").math | null = null;
loadMath()
  .then((module) => {
    math = module;
  })
  .catch(() => {
    // 失敗時のエラー報告はbeforeColorCalculate側のcatchに任せ、ここでは
    // unhandled rejectionにならないようにするだけに留める。
  });

/**
 * mathjsの読み込みが完了しているかを返す。
 * @returns 読み込み済みならtrue
 */
export function isMathReady() {
  return math !== null;
}

/**
 * 線形RGBの値をガンマ補正してsRGBの0〜255の値に変換する。
 * @param a - 線形RGBの値
 * @returns 0〜255に丸めたsRGBの値
 */
export function toRGB(a: number) {
  if (a <= SRGB_LINEAR_THRESHOLD) {
    a *= SRGB_LINEAR_SCALE;
  } else {
    a = SRGB_GAMMA_SCALE * a ** (1 / SRGB_GAMMA) - SRGB_GAMMA_OFFSET;
  }
  // 0〜1にクリップ
  a = Math.max(0, Math.min(1, a));
  return Math.round(a * 255);
}

/**
 * 偏光板1枚を透過したときの色を計算する。
 * mathjsが未読み込みの場合は読み込みを待ってから計算する。
 * @param p - p5インスタンス
 * @returns 計算完了時に解決される `Promise`
 */
export async function beforeColorCalculate(p: p5) {
  if (!math) {
    math = await loadMath();
  }
  // XYZ刺激値への変換（等色関数×スペクトル）
  for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
    state.xArrBefore[i - WAVELENGTH_MIN] =
      state.R_all[i - WAVELENGTH_MIN] *
      state.osArrOrigin![i - WAVELENGTH_MIN] *
      state.xLambda![i - WAVELENGTH_MIN];
    state.yArrBefore[i - WAVELENGTH_MIN] =
      state.R_all[i - WAVELENGTH_MIN] *
      state.osArrOrigin![i - WAVELENGTH_MIN] *
      state.yLambda![i - WAVELENGTH_MIN];
    state.zArrBefore[i - WAVELENGTH_MIN] =
      state.R_all[i - WAVELENGTH_MIN] *
      state.osArrOrigin![i - WAVELENGTH_MIN] *
      state.zLambda![i - WAVELENGTH_MIN];
    state.R_os[i - WAVELENGTH_MIN] =
      state.R_all[i - WAVELENGTH_MIN] * state.osArrOrigin![i - WAVELENGTH_MIN];
  }
  state.Intensity_all_now = math.sum(state.R_os);
  for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
    state.speyBox[i - WAVELENGTH_MIN] =
      state.osArrOrigin![i - WAVELENGTH_MIN] *
      state.yLambda![i - WAVELENGTH_MIN] *
      state.R_all[i - WAVELENGTH_MIN];
  }
  state.spey = math.sum(state.speyBox);
  state.K = 1.0 / state.spey; //0.5
  // RGBへの変換
  state.xSumBefore = math.sum(state.xArrBefore) * state.K;
  state.ySumBefore = math.sum(state.yArrBefore) * state.K;
  state.zSumBefore = math.sum(state.zArrBefore) * state.K;
  state.tosRGB = XYZ_TO_SRGB_MATRIX;
  state.rgbBefore = math.multiply(state.tosRGB, [
    state.xSumBefore,
    state.ySumBefore,
    state.zSumBefore
  ]);
  state.rBefore = toRGB(state.rgbBefore[0]);
  state.gBefore = toRGB(state.rgbBefore[1]);
  state.bBefore = toRGB(state.rgbBefore[2]);
  // 要素へのRGBの反映
  const beforeColor = p.select("#beforeColor")!;
  beforeColor.style(
    "background-color:rgb(" +
      p.str(state.rBefore) +
      "," +
      p.str(state.gBefore) +
      "," +
      p.str(state.bBefore) +
      ")"
  );
}

/**
 * セロハンおよび2枚目の偏光板を透過したときの色を計算し、要素に反映する。
 * @param p - p5インスタンス
 */
export function afterColorCalculate(p: p5) {
  // セロハンの組数が1枚以上ある場合
  if (state.colabNum! >= 1) {
    const ls_xArrAfter: number[] = [];
    const ls_yArrAfter: number[] = [];
    const ls_zArrAfter: number[] = [];

    // 計算には1組目のセロハンを基準とした相対角度を使う
    const referenceAngle = p.select("#rotateInput-1")!;
    const a = p.radians(-readValue(referenceAngle, ROTATE_ANGLE_RANGE)); // 一組目のセロハンに対する偏光板一枚目の相対的な回転角
    const firstCellophaneNum = p.select("#numInput-1")!; // セロハン1組目の枚数
    const firstopdInput = p.select("#opdInput")!; // セロハン1組目の光路差
    state.E_1 = [[-p.sin(a)], [p.cos(a)]];

    // それぞれの波長毎に計算
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      const l = i;
      const delta = computePhaseRetardation(
        state.dArr![i - WAVELENGTH_MIN],
        readValue(firstCellophaneNum, SHEET_COUNT_RANGE),
        readValue(firstopdInput, OPD_RANGE),
        l
      );
      const cello = [
        [1, 0],
        [0, math!.exp(math!.complex(0, -delta))]
      ];
      state.E_2 = math!.multiply(cello, state.E_1);

      // セロハンの組数が2組以上の場合、それぞれのセロハンに関する計算を再帰的に行う
      if (state.colabNum! >= 2) {
        for (let n = 2; n <= state.colabNum!; n++) {
          const otherCellophaneNum = p.select("#numInput-" + n)!;
          const otheropdInput = p.select("#opdInput")!;
          const loopDelta = computePhaseRetardation(
            state.dArr![i - WAVELENGTH_MIN],
            readValue(otherCellophaneNum, SHEET_COUNT_RANGE),
            readValue(otheropdInput, OPD_RANGE),
            l
          );
          const loopCello = [
            [1, 0],
            [0, math!.exp(math!.complex(0, -loopDelta))]
          ];
          const targetAngle = p.select("#rotateInput-" + n)!;
          const b = p.radians(
            readValue(targetAngle, ROTATE_ANGLE_RANGE) -
              readValue(referenceAngle, ROTATE_ANGLE_RANGE)
          );
          state.E_2 = math!.multiply(
            r_theta(p, b),
            math!.multiply(
              loopCello,
              math!.multiply(mai_r_theta(p, b), state.E_2)
            )
          );
        }
      }

      let c: number | undefined;
      if (state.polarizerSelect!.value() === "平行ニコル配置") {
        c = p.radians(-readValue(referenceAngle, ROTATE_ANGLE_RANGE));
      } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
        c =
          p.radians(-readValue(referenceAngle, ROTATE_ANGLE_RANGE)) -
          p.radians(90);
      }

      state.E_3 = math!.multiply(jhons(p, c!), state.E_2);
      const relativeStrength = math!.abs(
        Number(math!.abs(math!.multiply(state.E_3[0], state.E_3[0]))) +
          Number(math!.abs(math!.multiply(state.E_3[1], state.E_3[1])))
      );
      state.osArr![i - WAVELENGTH_MIN] =
        relativeStrength *
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN];
      state.xArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.xLambda![i - WAVELENGTH_MIN];
      state.yArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.yLambda![i - WAVELENGTH_MIN];
      state.zArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.zLambda![i - WAVELENGTH_MIN];
      // 明度の表現の為の, 光源スペクトル成分*等色関数*補正関数
      ls_xArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.xLambda![i - WAVELENGTH_MIN];
      ls_yArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.yLambda![i - WAVELENGTH_MIN];
      ls_zArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.zLambda![i - WAVELENGTH_MIN];
    }
    state.Intensity_all_now = math!.sum(state.osArr!);
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      state.speyBox[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.yLambda![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN];
    }
    state.spey = math!.sum(state.speyBox);
    state.K = 1.0 / state.spey;
    state.xSumAfter = math!.sum(state.xArrAfter) * state.K;
    state.ySumAfter = math!.sum(state.yArrAfter) * state.K;
    state.zSumAfter = math!.sum(state.zArrAfter) * state.K;
    state.tosRGB = XYZ_TO_SRGB_MATRIX;
    state.sRGB = math!.multiply(state.tosRGB, [
      state.xSumAfter,
      state.ySumAfter,
      state.zSumAfter
    ]);
    state.rAfter = toRGB(state.sRGB[0]);
    state.gAfter = toRGB(state.sRGB[1]);
    state.bAfter = toRGB(state.sRGB[2]);
  }
  // セロハンの組が0組の場合
  else if (state.polarizerSelect!.value() === "平行ニコル配置") {
    state.rAfter = state.rBefore;
    state.gAfter = state.gBefore;
    state.bAfter = state.bBefore;
  } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
    state.rAfter = 0;
    state.gAfter = 0;
    state.bAfter = 0;
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      state.osArr![i - WAVELENGTH_MIN] = 0;
    }
  }

  // 色を要素に反映
  const afterColor = p.select("#afterColor")!;
  afterColor.style(
    "background-color:rgb(" +
      p.str(state.rAfter) +
      "," +
      p.str(state.gAfter) +
      "," +
      p.str(state.bAfter) +
      ")"
  );
}

/**
 * セロハンおよび2枚目の偏光板を透過したときの色を計算する（セロハン1組のみ）。
 * @param p - p5インスタンス
 */
export function afterColorCalculate1(p: p5) {
  // セロハンの組数が1枚以上ある場合
  if (state.colabNum! >= 1) {
    // 計算には1組目のセロハンを基準とした相対角度を使う
    const referenceAngle = p.select("#rotateInput-1")!;
    const a = p.radians(-readValue(referenceAngle, ROTATE_ANGLE_RANGE)); // 一組目のセロハンに対する偏光板一枚目の相対的な回転角
    const firstCellophaneNum = p.select("#numInput-1")!; // セロハン1組目の枚数
    const firstopdInput = p.select("#opdInput")!; // セロハン1組目の光路差
    state.E_1 = [[-p.sin(a)], [p.cos(a)]];

    // それぞれの波長毎に計算
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      const l = i;
      const delta = computePhaseRetardation(
        state.dArr![i - WAVELENGTH_MIN],
        readValue(firstCellophaneNum, SHEET_COUNT_RANGE),
        readValue(firstopdInput, OPD_RANGE),
        l
      );
      const cello = [
        [1, 0],
        [0, math!.exp(math!.complex(0, -delta))]
      ];
      state.E_2 = math!.multiply(cello, state.E_1);
      if (state.polarizerSelect!.value() === "平行ニコル配置") {
        state.c = p.radians(-readValue(referenceAngle, ROTATE_ANGLE_RANGE));
      } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
        state.c =
          p.radians(-readValue(referenceAngle, ROTATE_ANGLE_RANGE)) -
          p.radians(90);
      }

      state.E_3 = math!.multiply(jhons(p, state.c!), state.E_2);
      const relativeStrength = math!.abs(
        Number(math!.abs(math!.multiply(state.E_3[0], state.E_3[0]))) +
          Number(math!.abs(math!.multiply(state.E_3[1], state.E_3[1])))
      );
      state.osArr![i - WAVELENGTH_MIN] =
        relativeStrength *
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN];
      state.xArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.xLambda![i - WAVELENGTH_MIN];
      state.yArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.yLambda![i - WAVELENGTH_MIN];
      state.zArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.zLambda![i - WAVELENGTH_MIN];
      // 明度の表現の為の, 光源スペクトル成分*等色関数*補正関数
      state.ls_xArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.xLambda![i - WAVELENGTH_MIN];
      state.ls_yArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.yLambda![i - WAVELENGTH_MIN];
      state.ls_zArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.zLambda![i - WAVELENGTH_MIN];
    }
    state.Intensity_all_now = math!.sum(state.osArr!);
    state.sum_ls_xArrAfter = math!.sum(state.ls_xArrAfter);
    state.sum_ls_yArrAfter = math!.sum(state.ls_yArrAfter);
    state.sum_ls_zArrAfter = math!.sum(state.ls_zArrAfter);
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      state.speyBox[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.yLambda![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN];
    }
    state.spey = math!.sum(state.speyBox);
    state.K = 1.0 / state.spey;
    state.xSumAfter = math!.sum(state.xArrAfter) * state.K;
    state.ySumAfter = math!.sum(state.yArrAfter) * state.K;
    state.zSumAfter = math!.sum(state.zArrAfter) * state.K;
    state.tosRGB = XYZ_TO_SRGB_MATRIX;
    state.sRGB = math!.multiply(state.tosRGB, [
      state.xSumAfter,
      state.ySumAfter,
      state.zSumAfter
    ]);
    state.rAfter1 = toRGB(state.sRGB[0]);
    state.gAfter1 = toRGB(state.sRGB[1]);
    state.bAfter1 = toRGB(state.sRGB[2]);
  }

  // セロハンの組が0組の場合
  else if (state.polarizerSelect!.value() === "平行ニコル配置") {
    state.rAfter1 = state.rBefore;
    state.gAfter1 = state.gBefore;
    state.bAfter1 = state.bBefore;
  } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
    state.rAfter1 = 0;
    state.gAfter1 = 0;
    state.bAfter1 = 0;
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      state.osArr![i - WAVELENGTH_MIN] = 0;
    }
  }

  //色を要素に反映
  //let afterColor = select("#afterColor")
  //afterColor.style("background-color:rgb(" + str(rAfter1) + "," + str(gAfter1) + "," + str(bAfter1) + ")")
}

/**
 * セロハンおよび2枚目の偏光板を透過したときの色を、テープの重なり方ごとに計算する。
 * @param p - p5インスタンス
 * @param binaryString - 各組のテープの重なりを表す2進数の文字列（0: テープあり、1: テープなし）
 */
export function afterColorCalculates(p: p5, binaryString: string) {
  let bi = 0;
  let tape_sum = 0;
  let numStart = 0;
  let firstCellophaneNum: p5.Element | null | undefined;
  let referenceAngle: p5.Element | null | undefined;
  let a;
  const bit = new Array(binaryString.length).fill(0); //配列の宣言-バイナリの要素を指定する配列
  for (let j = 0; j < binaryString.length; j++) {
    bit[j] = parseInt(binaryString[j], 10);
    if (bit[j] === 0) {
      tape_sum += 1;
    }
  }

  if (bit[0] === 0) {
    //colabNum2: 00,01
    // 計算には1組目のセロハンを基準とした相対角度を使う
    referenceAngle = p.select("#rotateInput-1");
    a = p.radians(-readValue(referenceAngle!, ROTATE_ANGLE_RANGE)); // 一組目のセロハンに対する偏光板一枚目の相対的な回転角
    firstCellophaneNum = p.select("#numInput-1"); // セロハン1組目の枚数
    state.E_1 = [[-p.sin(a)], [p.cos(a)]];
    numStart = 1;
  } else {
    //colabNum:10,11
    for (let j = 0; j < binaryString.length - 1; j++) {
      //10等の小さい数でも探索できるように，0から探索開始 2024.6.21
      if (bit[j] === 0) {
        numStart = j; //10について, 1
        bi = 1;
        break;
      }
    }
    if (bi === 0) {
      //全て1であった場合
      if (bit[binaryString.length - 1] === 0) {
        numStart = binaryString.length - 1;
      } else {
        numStart = 0;
      }
    }
    if (numStart !== 0) {
      const numS = numStart + 1;
      referenceAngle = p.select("#rotateInput-" + numS);
      a = p.radians(-readValue(referenceAngle!, ROTATE_ANGLE_RANGE)); // 一組目のセロハンに対する偏光板一枚目の相対的な回転角
      firstCellophaneNum = p.select("#numInput-" + numS); // セロハン1組目の枚数
      state.E_1 = [[-p.sin(a)], [p.cos(a)]];
    }
  }

  if (numStart !== 0) {
    // それぞれの波長毎に計算
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      const l = i;
      const firstopdInput = p.select("#opdInput"); // セロハン1組目の光路差
      const delta = computePhaseRetardation(
        state.dArr![i - WAVELENGTH_MIN],
        readValue(firstCellophaneNum!, SHEET_COUNT_RANGE),
        readValue(firstopdInput!, OPD_RANGE),
        l
      ); //2024.6.22 firstCellophaneの値をvalueで数値化しないとだめだった!
      const cello = [
        [1, 0],
        [0, math!.exp(math!.complex(0, -delta))]
      ];
      state.E_2 = math!.multiply(cello, state.E_1);

      if (bit[0] === 0) {
        for (let j = 1; j < state.colabNum!; j++) {
          //2角組目以降..
          const n = j + 1;
          const otherCellophaneNum = p.select("#numInput-" + n);
          const otheropdInput = p.select("#opdInput");
          const loopDelta = computePhaseRetardation(
            state.dArr![i - WAVELENGTH_MIN],
            readValue(otherCellophaneNum!, SHEET_COUNT_RANGE),
            readValue(otheropdInput!, OPD_RANGE),
            l
          );
          const loopCello = [
            [1, 0],
            [0, math!.exp(math!.complex(0, -loopDelta))]
          ];
          const targetAngle = p.select("#rotateInput-" + n);
          const b = p.radians(
            readValue(targetAngle!, ROTATE_ANGLE_RANGE) -
              readValue(referenceAngle!, ROTATE_ANGLE_RANGE)
          );
          if (bit[j] === 0) {
            state.E_2 = math!.multiply(
              r_theta(p, b),
              math!.multiply(
                loopCello,
                math!.multiply(mai_r_theta(p, b), state.E_2)
              )
            );
          }
        }
      } else if (tape_sum > 1) {
        for (let k = numStart + 1; k < binaryString.length; k++) {
          //2024.6.19 n=numStartから+1?
          const num = k + 1;
          const otherCellophaneNum = p.select("#numInput-" + num);
          const otheropdInput = p.select("#opdInput");
          const loopDelta = computePhaseRetardation(
            state.dArr![i - WAVELENGTH_MIN],
            readValue(otherCellophaneNum!, SHEET_COUNT_RANGE),
            readValue(otheropdInput!, OPD_RANGE),
            l
          );
          const loopCello = [
            [1, 0],
            [0, math!.exp(math!.complex(0, -loopDelta))]
          ];
          const targetAngle = p.select("#rotateInput-" + num);
          const b = p.radians(
            readValue(targetAngle!, ROTATE_ANGLE_RANGE) -
              readValue(referenceAngle!, ROTATE_ANGLE_RANGE)
          );
          if (bit[k] === 0) {
            state.E_2 = math!.multiply(
              r_theta(p, b),
              math!.multiply(
                loopCello,
                math!.multiply(mai_r_theta(p, b), state.E_2)
              )
            ); //2024.6.21 ここでバグが生じる
          }
        }
      }

      let c: number | undefined;
      if (state.polarizerSelect!.value() === "平行ニコル配置") {
        c = p.radians(-readValue(referenceAngle!, ROTATE_ANGLE_RANGE));
      } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
        c =
          p.radians(-readValue(referenceAngle!, ROTATE_ANGLE_RANGE)) -
          p.radians(90);
      }

      state.E_3 = math!.multiply(jhons(p, c!), state.E_2);
      const relativeStrength = math!.abs(
        Number(math!.abs(math!.multiply(state.E_3[0], state.E_3[0]))) +
          Number(math!.abs(math!.multiply(state.E_3[1], state.E_3[1])))
      );
      state.osArr![i - WAVELENGTH_MIN] =
        relativeStrength *
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN];
      state.xArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.xLambda![i - WAVELENGTH_MIN];
      state.yArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.yLambda![i - WAVELENGTH_MIN];
      state.zArrAfter[i - WAVELENGTH_MIN] =
        state.osArr![i - WAVELENGTH_MIN] * state.zLambda![i - WAVELENGTH_MIN];
      // 明度の表現の為の, 光源スペクトル成分*等色関数*補正関数
      state.ls_xArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.xLambda![i - WAVELENGTH_MIN];
      state.ls_yArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.yLambda![i - WAVELENGTH_MIN];
      state.ls_zArrAfter[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN] *
        state.zLambda![i - WAVELENGTH_MIN];
    }
    state.Intensity_all_now = math!.sum(state.osArr!);
    state.sum_ls_xArrAfter = math!.sum(state.ls_xArrAfter);
    state.sum_ls_yArrAfter = math!.sum(state.ls_yArrAfter);
    state.sum_ls_zArrAfter = math!.sum(state.ls_zArrAfter);
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      state.speyBox[i - WAVELENGTH_MIN] =
        state.osArrOrigin![i - WAVELENGTH_MIN] *
        state.yLambda![i - WAVELENGTH_MIN] *
        state.R_all[i - WAVELENGTH_MIN];
    }
    state.spey = math!.sum(state.speyBox);
    state.K = 1.0 / state.spey;
    state.xSumAfter = math!.sum(state.xArrAfter) * state.K;
    state.ySumAfter = math!.sum(state.yArrAfter) * state.K;
    state.zSumAfter = math!.sum(state.zArrAfter) * state.K;
    state.tosRGB = XYZ_TO_SRGB_MATRIX;
    state.sRGB = math!.multiply(state.tosRGB, [
      state.xSumAfter,
      state.ySumAfter,
      state.zSumAfter
    ]);
    state.rAfter2 = toRGB(state.sRGB[0]);
    state.gAfter2 = toRGB(state.sRGB[1]);
    state.bAfter2 = toRGB(state.sRGB[2]);
  } else if (state.polarizerSelect!.value() === "平行ニコル配置") {
    state.rAfter2 = BLANK_IMAGE_GRAY_LEVEL;
    state.gAfter2 = BLANK_IMAGE_GRAY_LEVEL;
    state.bAfter2 = BLANK_IMAGE_GRAY_LEVEL;
  } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
    state.rAfter2 = 0;
    state.gAfter2 = 0;
    state.bAfter2 = 0;
  }

  // 色を要素に反映
  //let afterColor = select("#afterColor")
  //afterColor.style("background-color:rgb(" + str(rAfter) + "," + str(gAfter) + "," + str(bAfter) + ")")

  //rAfter2 = 255-50*tape_sum
}

/**
 * 光源の強度の合計値を算出する。
 * @returns 全波長の光源強度の合計
 */
export function intensity_max() {
  for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
    state.Intensity_all_box[i - WAVELENGTH_MIN] =
      state.osArrOrigin![i - WAVELENGTH_MIN];
  }
  state.Intensity_all = math!.sum(state.Intensity_all_box);
  return state.Intensity_all;
}
