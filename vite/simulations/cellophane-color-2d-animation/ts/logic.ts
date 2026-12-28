// logic.jsはシミュレーションの描画処理と物理・色計算専用のファイルです。

import type { ChartConfiguration, ChartOptions } from "chart.js";
import { state } from "./state.js";
import { computePhaseRetardation } from "./physics.js";
import { createLazyImporter } from "@bicpema/lib/utils/lazy-import.js";
import { getCanvasElement } from "@bicpema/lib/utils/dom.js";
import {
  FPS,
  WAVELENGTH_MIN,
  WAVELENGTH_MAX,
  STAGE_SIZE,
  STAGE_HALF_SIZE,
  SHEET_Z_OFFSET,
  TAPE_WIDTH_SLIDER_MIN,
  TAPE_WIDTH_SLIDER_MAX,
  TAPE_WIDTH_SLIDER_DEFAULT,
  BLANK_IMAGE_GRAY_LEVEL,
  XYZ_TO_SRGB_MATRIX,
  SRGB_LINEAR_THRESHOLD,
  SRGB_LINEAR_SCALE,
  SRGB_GAMMA,
  SRGB_GAMMA_SCALE,
  SRGB_GAMMA_OFFSET,
  GRAPH_LABEL_FONT_SIZE,
  GRAPH_TITLE_FONT_SIZE,
  GRAPH_TICK_FONT_SIZE
} from "./constants.js";
import { drawHorse } from "@bicpema/lib/components/horse.js";

// Chart.js・mathjsの動的importをモジュール読み込み時に開始する。p5のpreload()による
// CSV/画像の取得と並行して読み込まれるため、setup()到達時には解決済みになる想定。
const loadChart = createLazyImporter(() =>
  import("chart.js/auto").then((module) => {
    const ChartCtor = module.default;
    // グラフの背景が暗い配色(body: bg-neutral-900)の上に透明で表示されるため、
    // Chart.jsの既定の文字色(#666、白背景向け)のままだとコントラスト不足で見えづらい。
    // 暗い背景でも視認できる明るい色に変更する。
    ChartCtor.defaults.color = "#e5e5e5";
    return ChartCtor;
  })
);
let Chart: typeof import("chart.js").Chart | null = null;
loadChart()
  .then((ChartCtor) => {
    Chart = ChartCtor;
  })
  .catch((error) => {
    // 失敗時はdrawSpectrumGraph等の`if (!Chart) return;`ガードによりグラフ描画のみが
    // スキップされ続けるため、ここではログ出力のみ行いunhandled rejectionを防ぐ。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.error("Chart.jsの読み込みに失敗しました。", error);
  });

const loadMath = createLazyImporter(() => import("mathjs"));
let math: typeof import("mathjs") | null = null;
loadMath()
  .then((module) => {
    math = module;
  })
  .catch(() => {
    // 失敗時のエラー報告はbeforeColorCalculate側のcatchに任せ、ここでは
    // unhandled rejectionにならないようにするだけに留める。
  });

/**
 * draw相当のメイン処理。偏光板・セロハンの描画と色計算、グラフ描画を行う。
 * Chart.js・mathjsの読み込みが完了するまでは描画をスキップする。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  if (!math || !Chart) return;
  state.currentValue = state.optRadio.value();
  state.radius = 111;
  prenormal(p);
  colabNum1_normal(p);
  colabNum2_normal(p);
  if (state.lineradio.value() === "補助線あり") {
    checked(p);
  }
  afterColorCalculate(p);
  document.getElementById("mainSpectrumGraphParent0")!.style.display = "none";
  document.getElementById("mainSpectrumGraphParent")!.style.display = "block";
  // グラフの描画
  drawSpectrumGraph();
  if (state.preValue !== state.currentValue) {
    optChanged();
    p.ellipse(0, 0, 50, 50);
  }
}

/**
 * 補助線（基準線と各組のセロハンの向きを示す線）を描画する。
 * @param p - p5インスタンス
 */
export function checked(p: p5) {
  //基準線(0°)
  p.push();
  p.translate(0, 0, -60);
  p.stroke(255, 0, 0);
  p.line(0, STAGE_HALF_SIZE, 0, -STAGE_HALF_SIZE);
  p.pop();
  for (let i = 0; i < state.colabNum!; i++) {
    //colabNumが3の場合, 0,1,2 (1,2,3枚)
    const num = i + 1;
    const rotateInput = p.select("#rotateInput-" + num)!;
    p.push();
    p.rotateZ((Number(rotateInput.value()) * p.PI) / 180);
    p.stroke(0, 0, 0); //2024.6.14 透明度を50から20へ変更 (157, 204, 224, 0)
    p.push();
    p.translate(0, 0, -60);
    p.line(0, STAGE_HALF_SIZE, 0, -STAGE_HALF_SIZE);
    p.pop();
    p.pop();
  }
}

/**
 * テープの幅のスライダーや、補助線・素材の種類などを選ぶラジオボタンを作成する。
 * @param p - p5インスタンス
 */
export function createSliderandRadio(p: p5) {
  state.slider = p.createSlider(
    TAPE_WIDTH_SLIDER_MIN,
    TAPE_WIDTH_SLIDER_MAX,
    TAPE_WIDTH_SLIDER_DEFAULT
  ); //テープの幅を決定するslider
  state.slider!.position(50, 100);
  state.lastSlider = state.slider!.value();
  state.lineradio = p.createRadio();
  state.lineradio.option("補助線あり");
  state.lineradio.option("補助線なし");
  state.lineradio.selected("補助線なし");
  state.lineradio.position(400, 130);
  state.optRadio = p.createRadio();
  state.optRadio.option("セロハンテープ");
  state.optRadio.option("OPPフィルム");
  state.optRadio.position(400, 100);
  state.optRadio.selected("セロハンテープ");
  state.preValue = state.optRadio.value();
}

/**
 * normalモードにおける配列の用意、画像の貼り付け、テープ幅の設定、偏光板の描画を行う。
 * @param p - p5インスタンス
 */
export function prenormal(p: p5) {
  state.tape_angle = new Array(state.colabNum!).fill(0);
  state.tape_angle_cal = new Array(state.colabNum!).fill(0); //配列の宣言(1枚目以降) 1,2,3,4,5..colabNum
  state.tape_number_cal = new Array(state.colabNum!).fill(0);

  // テープ描画における条件設定(幅)
  state.angle_1 = p.atan2(STAGE_HALF_SIZE, Number(state.slider!.value()));
  state.angle_2 =
    p.PI - p.atan2(STAGE_HALF_SIZE, Number(state.slider!.value()));
  state.angle_3 =
    p.PI + p.atan2(STAGE_HALF_SIZE, Number(state.slider!.value()));
  state.angle_4 =
    2 * p.PI - p.atan2(STAGE_HALF_SIZE, Number(state.slider!.value()));

  // 回転の設定
  //rotateTime += 0.5
  p.rotateY((180 * p.PI) / 180); //本来回転時はrotateY(rotateTime * PI / 180)
  // 背景色の設定
  p.background(state.rBefore, state.gBefore, state.bBefore);
  p.push();
  p.translate(-STAGE_HALF_SIZE, -STAGE_HALF_SIZE);
  p.image(state.img!, 0, 0);
  p.pop();
  state.img!.loadPixels();

  // 偏光板の描画
  createPolarizer(p, STAGE_SIZE, 0, 0, 0, 0);
  state.cellophaneNum = numInputFunction(p);
  if (state.polarizerSelect!.value() === "平行ニコル配置") {
    createPolarizer(
      p,
      STAGE_SIZE,
      0,
      0,
      -SHEET_Z_OFFSET * state.cellophaneNum,
      0
    );
  }
  if (state.polarizerSelect!.value() === "直交ニコル配置") {
    createPolarizer(
      p,
      STAGE_SIZE,
      0,
      0,
      -SHEET_Z_OFFSET * state.cellophaneNum,
      1
    );
  }
}

/**
 * 「画像塗分け」モードにおける配列の用意、画像の貼り付け、テープ幅の設定、偏光板の描画を行う。
 * @param p - p5インスタンス
 */
export function prefilledimage(p: p5) {
  p.frameRate(FPS);
  state.tape_angle = new Array(state.colabNum!).fill(0);
  state.tape_angle_cal = new Array(state.colabNum!).fill(0); //配列の宣言(1枚目以降) 1,2,3,4,5..colabNum
  state.tape_number_cal = new Array(state.colabNum!).fill(0);

  // edige検出の為の処理
  state.thresholds = state.edgieSlider!.value();

  // テープ描画における条件設定(幅)
  state.angle_1 = p.atan2(STAGE_HALF_SIZE, Number(state.slider!.value()));
  state.angle_2 =
    p.PI - p.atan2(STAGE_HALF_SIZE, Number(state.slider!.value()));
  state.angle_3 =
    p.PI + p.atan2(STAGE_HALF_SIZE, Number(state.slider!.value()));
  state.angle_4 =
    2 * p.PI - p.atan2(STAGE_HALF_SIZE, Number(state.slider!.value()));

  // 回転の設定
  p.rotateY((180 * p.PI) / 180);
  // 背景色の設定
  p.background(BLANK_IMAGE_GRAY_LEVEL);
  p.push();
  p.translate(-STAGE_HALF_SIZE, -STAGE_HALF_SIZE);
  drawHorse(p, state.img2!, 0, 0, STAGE_SIZE, STAGE_SIZE); // 画質を良くするために200,200のサイズ宣言は必要.
  p.pop();
  //img2.loadPixels();

  // 偏光板の描画
  createPolarizer(p, STAGE_SIZE, 0, 0, 0, 0);
  state.cellophaneNum = numInputFunction(p);
  if (state.polarizerSelect!.value() === "平行ニコル配置") {
    createPolarizer(
      p,
      STAGE_SIZE,
      0,
      0,
      -SHEET_Z_OFFSET * state.cellophaneNum,
      0
    );
  }
  if (state.polarizerSelect!.value() === "直交ニコル配置") {
    createPolarizer(
      p,
      STAGE_SIZE,
      0,
      0,
      -SHEET_Z_OFFSET * state.cellophaneNum,
      1
    );
  }
}

/**
 * normalモードにおいて、セロハンの組数が1のときの色計算と配色を行う。
 * @param p - p5インスタンス
 */
export function colabNum1_normal(p: p5) {
  if (state.colabNum! === 1) {
    let z = 0;
    const i = 0;
    const num = i + 1;
    const numInput = p.select("#numInput-" + num)!;
    const rotateInput = p.select("#rotateInput-" + num)!;
    createCellophane(
      p,
      Number(numInput.value()),
      Number(rotateInput.value()),
      z,
      state.angle_1!
    );
    z += parseInt(String(numInput.value()), 10);
    //tape1枚のみに色を塗る
    afterColorCalculate1(p);
    drawTape_1(
      p,
      state.rAfter1,
      state.gAfter1,
      state.bAfter1,
      Number(rotateInput.value())
    );
    state.img!.updatePixels();
  }
}

/**
 * normalモードにおいて、セロハンの組数が2以上のときの色計算と配色を行う。
 * @param p - p5インスタンス
 */
export function colabNum2_normal(p: p5) {
  if (state.colabNum! >= 2) {
    if (state.count2 === 0) {
      for (let i = 0; i < state.img!.pixels.length; i += 4) {
        state.img!.pixels[i] = BLANK_IMAGE_GRAY_LEVEL;
        state.img!.pixels[i + 1] = BLANK_IMAGE_GRAY_LEVEL;
        state.img!.pixels[i + 2] = BLANK_IMAGE_GRAY_LEVEL;
        state.img!.pixels[i + 3] = 255; //7.13までは80
      }
      state.img!.updatePixels();
      state.count2 = 1;
    }

    //組数が変更された際に再度分割計算しなおすためのコマンド
    if (state.colabNum! !== state.lastValue) {
      state.BisDead = false;
      state.CisDead = false;
      state.Bcount = 0;
      state.Bdraw = 0;
      state.DrawisDead = false;
      state.drawT = 0;
      state.drawCount = 0;
      state.lastValue = state.colabNum!;
      state.calculate = 0;
    }
    state.currentSlider = state.slider!.value();
    let check = 0;
    for (let n = 1; n <= state.colabNum!; n++) {
      //1でなく2では..?
      const numInputValue = parseInt(
        String(p.select("#numInput-" + n)!.value()),
        10
      ); // 数値型に変換
      const rotateInputValue = parseFloat(
        String(p.select("#rotateInput-" + n)!.value())
      ); // 数値型に変換
      const optInputValue = state.opdInput!.value(); // 数値型に変換
      const nowpolarizer = state.polarizerSelect!.value();
      if (numInputValue !== state.last_otherCellophaneNums[n - 2]) {
        check++;
        state.last_otherCellophaneNums[n - 2] = numInputValue;
      }
      if (rotateInputValue !== state.last_targetAngles[n - 2]) {
        check++;
        state.last_targetAngles[n - 2] = rotateInputValue;
      }
      if (optInputValue !== state.last_opt1) {
        check++;
        state.last_opt1 = optInputValue;
      }
      if (nowpolarizer !== state.last_polarizer) {
        check++;
        state.last_polarizer = nowpolarizer;
      }
    }
    if (state.lastSlider !== state.currentSlider) {
      state.lastSlider = state.currentSlider;
      state.Cluster1isDead = false;
      state.BisDead = false;
      state.CisDead = false;
      state.Bcount = 0;
      state.Bdraw = 0;
      state.DrawisDead = false;
      state.drawT = 0;
      state.drawCount = 0;
      state.changeisDead = false;
    }
    if (check >= 1) {
      state.BisDead = false;
      state.CisDead = false;
      state.Bcount = 0;
      state.Bdraw = 0;
      state.DrawisDead = false;
      state.drawT = 0;
      state.drawCount = 0;
      state.calculate = 0;
    }

    //枚数や角度が変更された際に再度分割計算しなおすためのコマンド(取り敢えずボタン?) //上にfunction(key..の用意)

    if (!state.BisDead) {
      state.Bdraw!++;
      if (state.Bcount === 0) {
        // rgbを格納する配列の初期化
        state.rAftera = new Array(2 ** state.colabNum!); //2024.6.17 colabNum修正 colabNum-1から
        state.gAftera = new Array(2 ** state.colabNum!);
        state.bAftera = new Array(2 ** state.colabNum!);
        state.Bcount += 1;
      }
      //if(colabNum<=15){
      //Bsize = Math.pow(colabNum,2);s
      p.push();
      p.fill(255, 0, 0, 10);
      p.ellipse(0, 0, p.frameRate() * 8, p.frameRate() * 8);
      p.pop();
      if (typeof state.Bsize! === "undefined") {
        state.Bsize = 100;
      }
      if (p.frameRate() < 30) {
        state.Bsize = p.max(25, state.Bsize! / 2); // フレームレートが低い場合、Bsizeを小さく
      } else {
        state.Bsize = p.min(1000, state.Bsize! * 1.5); // フレームレートが高い場合、Bsizeを大きく
      }

      const start = (state.Bdraw! - 1) * state.Bsize!;
      const end = p.min(2 ** state.colabNum!, start + state.Bsize!);
      for (let i = start; i < end; i++) {
        //その枚数で生み出せる全ての色を生成(2角目以降)
        let binaryString = "";
        binaryString = i.toString(2).padStart(state.colabNum!, "0"); // colabNum=2 //00,01,10,11
        afterColorCalculates(p, binaryString);
        state.rAftera![i] = state.rAfter2;
        state.gAftera![i] = state.gAfter2;
        state.bAftera![i] = state.bAfter2;
      }
      if (end === 2 ** state.colabNum!) {
        state.BisDead = true;
      }
    }

    if (state.BisDead === true) {
      if (!state.CisDead) {
        let z = 0;
        for (let i = 0; i < state.colabNum!; i++) {
          //colabNumが3の場合, 0,1,2 (1,2,3枚)
          const num = i + 1;
          const numInput = p.select("#numInput-" + num)!;
          const rotateInput = p.select("#rotateInput-" + num)!;
          createCellophane(
            p,
            Number(numInput.value()),
            Number(rotateInput.value()),
            z,
            state.angle_1!
          );
          z += parseInt(String(numInput.value()), 10);
          state.tape_angle![i] = Number(rotateInput.value()); //テープの全角度を収納する
        }
        drawTapes(
          p,
          state.tape_angle!,
          state.rAftera!,
          state.gAftera!,
          state.bAftera!
        );
      }
    }
  }
}

/**
 * セロハンの組数分の矩形を固定色で描画する。
 * @param p - p5インスタンス
 */
export function colorRect(p: p5) {
  for (let i = 0; i < state.colabNum!; i++) {
    const size = 50;
    const r = 50; //rAfterak[i]
    const g = 40; // gAfterak[i]
    const b = 0; //bAfterak[i]
    p.push();
    p.fill(r, g, b);
    p.rect(150 + i * size, 150, size, (size / 3) * 2);
    p.pop();
  }
}

/**
 * 白画像を定位置に配置し、pixelsの色を初期値にする。入力画像のサイズを設定する。
 */
export function createStartimg() {
  state.img!.resize(STAGE_SIZE, STAGE_SIZE);
  state.centerX = STAGE_HALF_SIZE;
  state.centerY = STAGE_HALF_SIZE;
  state.img!.loadPixels();
  for (let i = 0; i < state.img!.pixels.length; i += 4) {
    state.img!.pixels[i] = BLANK_IMAGE_GRAY_LEVEL;
    state.img!.pixels[i + 1] = BLANK_IMAGE_GRAY_LEVEL;
    state.img!.pixels[i + 2] = BLANK_IMAGE_GRAY_LEVEL;
    state.img!.pixels[i + 3] = 255; // 7.13までは80
  }
  state.img!.updatePixels();
  //img2.resize(200, 200);
}

/**
 * 偏光板を描画する。
 * @param p - p5インスタンス
 * @param size - 偏光板の一辺の長さ
 * @param x - 中心のx座標
 * @param y - 中心のy座標
 * @param z - 中心のz座標
 * @param pattern - 偏光方向を表す線の向き（0: 縦、1: 横）
 */
export function createPolarizer(
  p: p5,
  size: number,
  x: number,
  y: number,
  z: number,
  pattern: 0 | 1
) {
  p.push();
  p.translate(x, y, z);
  p.noFill();
  p.strokeWeight(0.1);
  p.stroke(0, 200);
  p.box(size, size, 0);
  if (pattern === 0) {
    for (let i = 0; i < size; i += 5) {
      p.line(-size / 2 + i, size / 2, 0, -size / 2 + i, -size / 2, 0);
    }
  } else {
    for (let i = 0; i < size; i += 5) {
      p.line(-size / 2, -size / 2 + i, 0, size / 2, -size / 2 + i, 0);
    }
  }
  p.pop();
}

/**
 * セロハンを描画する。
 * @param p - p5インスタンス
 * @param n - セロハンの枚数
 * @param rAfter - セロハンの回転角（度）
 * @param a - 奥行き方向の配置を開始する枚数目
 * @param angle_1 - テープの幅を決める角度（ラジアン）
 */
export function createCellophane(
  p: p5,
  n: number,
  rAfter: number,
  a: number,
  angle_1: number
) {
  // noStroke()
  p.push();
  p.rotateZ((rAfter * p.PI) / 180);
  p.fill(255, 255, 255, 0); //2024.6.14 透明度を50から20へ変更 (157, 204, 224, 0)
  for (let i = 0; i < n; i++) {
    p.push();
    p.translate(-0, 0, -SHEET_Z_OFFSET * (i + a));
    p.box(
      2 * state.radius! * p.cos(angle_1),
      2 * state.radius! * p.sin(angle_1),
      0.1
    );
    p.pop();
  }
  p.pop();
}

/**
 * 回転行列R(theta)を返す。
 * @param p - p5インスタンス
 * @param theta - 回転角（ラジアン）
 * @returns 2×2の回転行列
 */
export function r_theta(p: p5, theta: number) {
  return [
    [p.cos(theta), -p.sin(theta)],
    [p.sin(theta), p.cos(theta)]
  ];
}

/**
 * 回転行列R(-theta)を返す。
 * @param p - p5インスタンス
 * @param theta - 回転角（ラジアン）
 * @returns 2×2の回転行列
 */
export function mai_r_theta(p: p5, theta: number) {
  return [
    [p.cos(theta), p.sin(theta)],
    [-p.sin(theta), p.cos(theta)]
  ];
}

/**
 * 偏光板のジョーンズマトリクスを返す。
 * @param p - p5インスタンス
 * @param theta - 偏光板の角度（ラジアン）
 * @returns 2×2のジョーンズマトリクス
 */
export function jhons(p: p5, theta: number) {
  return [
    [p.sin(theta) ** 2, -p.sin(theta) * p.cos(theta)],
    [-p.sin(theta) * p.cos(theta), p.cos(theta) ** 2]
  ];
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
 * セロハンの総数を数え上げる。
 * @param p - p5インスタンス
 * @returns 全組のセロハンの枚数の合計
 */
export function numInputFunction(p: p5) {
  state.cellophaneNum = 0;
  for (let i = 0; i < state.colabNum!; i++) {
    const num = i + 1;
    const numInput = p.select("#numInput-" + num)!;
    state.cellophaneNum += p.int(numInput.value());
  }
  return state.cellophaneNum;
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
  state.Intensity_all_now = math!.sum(state.R_os);
  for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
    state.speyBox[i - WAVELENGTH_MIN] =
      state.osArrOrigin![i - WAVELENGTH_MIN] *
      state.yLambda![i - WAVELENGTH_MIN] *
      state.R_all[i - WAVELENGTH_MIN];
  }
  state.spey = math!.sum(state.speyBox);
  state.K = 1.0 / state.spey; //0.5
  // RGBへの変換
  state.xSumBefore = math!.sum(state.xArrBefore) * state.K;
  state.ySumBefore = math!.sum(state.yArrBefore) * state.K;
  state.zSumBefore = math!.sum(state.zArrBefore) * state.K;
  state.tosRGB = XYZ_TO_SRGB_MATRIX;
  state.rgbBefore = math!.multiply(state.tosRGB, [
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
  // セロハンの組数が１枚以上ある場合
  if (state.colabNum! >= 1) {
    const ls_xArrAfter: number[] = [];
    const ls_yArrAfter: number[] = [];
    const ls_zArrAfter: number[] = [];

    // 計算には１組目のセロハンを基準とした相対角度を使う
    const referenceAngle = p.select("#rotateInput-1")!;
    const a = p.radians(-Number(referenceAngle.value())); // 一組目のセロハンに対する偏光板一枚目の相対的な回転角
    const firstCellophaneNum = p.select("#numInput-1")!; // セロハン１組目の枚数
    const firstopdInput = p.select("#opdInput")!; // セロハン1組目の光路差
    state.E_1 = [[-p.sin(a)], [p.cos(a)]];

    // それぞれの波長毎に計算
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      const l = i;
      const delta = computePhaseRetardation(
        state.dArr![i - WAVELENGTH_MIN],
        Number(firstCellophaneNum.value()),
        Number(firstopdInput.value()),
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
            Number(otherCellophaneNum.value()),
            Number(otheropdInput.value()),
            l
          );
          const loopCello = [
            [1, 0],
            [0, math!.exp(math!.complex(0, -loopDelta))]
          ];
          const targetAngle = p.select("#rotateInput-" + n)!;
          const b = p.radians(
            Number(targetAngle.value()) - Number(referenceAngle.value())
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

      let c;
      if (state.polarizerSelect!.value() === "平行ニコル配置") {
        c = p.radians(-Number(referenceAngle.value()));
      } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
        c = p.radians(-Number(referenceAngle.value())) - p.radians(90);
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
  // セロハンの組数が１枚以上ある場合
  if (state.colabNum! >= 1) {
    // 計算には１組目のセロハンを基準とした相対角度を使う
    const referenceAngle = p.select("#rotateInput-1")!;
    const a = p.radians(-Number(referenceAngle.value())); // 一組目のセロハンに対する偏光板一枚目の相対的な回転角
    const firstCellophaneNum = p.select("#numInput-1")!; // セロハン１組目の枚数
    const firstopdInput = p.select("#opdInput")!; // セロハン1組目の光路差
    state.E_1 = [[-p.sin(a)], [p.cos(a)]];

    // それぞれの波長毎に計算
    for (let i = WAVELENGTH_MIN; i <= WAVELENGTH_MAX; i++) {
      const l = i;
      const delta = computePhaseRetardation(
        state.dArr![i - WAVELENGTH_MIN],
        Number(firstCellophaneNum.value()),
        Number(firstopdInput.value()),
        l
      );
      const cello = [
        [1, 0],
        [0, math!.exp(math!.complex(0, -delta))]
      ];
      state.E_2 = math!.multiply(cello, state.E_1);
      if (state.polarizerSelect!.value() === "平行ニコル配置") {
        state.c = p.radians(-Number(referenceAngle.value()));
      } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
        state.c = p.radians(-Number(referenceAngle.value())) - p.radians(90);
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
  let firstCellophaneNum;
  let referenceAngle;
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
    // 計算には１組目のセロハンを基準とした相対角度を使う
    referenceAngle = p.select("#rotateInput-1");
    a = p.radians(-Number(referenceAngle!.value())); // 一組目のセロハンに対する偏光板一枚目の相対的な回転角
    firstCellophaneNum = p.select("#numInput-1"); // セロハン１組目の枚数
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
      a = p.radians(-Number(referenceAngle!.value())); // 一組目のセロハンに対する偏光板一枚目の相対的な回転角
      firstCellophaneNum = p.select("#numInput-" + numS); // セロハン１組目の枚数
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
        Number(firstCellophaneNum!.value()),
        Number(firstopdInput!.value()),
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
            Number(otherCellophaneNum!.value()),
            Number(otheropdInput!.value()),
            l
          );
          const loopCello = [
            [1, 0],
            [0, math!.exp(math!.complex(0, -loopDelta))]
          ];
          const targetAngle = p.select("#rotateInput-" + n);
          const b = p.radians(
            Number(targetAngle!.value()) - Number(referenceAngle!.value())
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
            Number(otherCellophaneNum!.value()),
            Number(otheropdInput!.value()),
            l
          );
          const loopCello = [
            [1, 0],
            [0, math!.exp(math!.complex(0, -loopDelta))]
          ];
          const targetAngle = p.select("#rotateInput-" + num);
          const b = p.radians(
            Number(targetAngle!.value()) - Number(referenceAngle!.value())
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

      let c;
      if (state.polarizerSelect!.value() === "平行ニコル配置") {
        c = p.radians(-Number(referenceAngle!.value()));
      } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
        c = p.radians(-Number(referenceAngle!.value())) - p.radians(90);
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
 * 1組目のテープの内部のみに色を塗り、それ以外は偏光板の配置に応じた色にする。
 * @param p - p5インスタンス
 * @param rAfter1 - テープ内部の赤成分
 * @param gAfter1 - テープ内部の緑成分
 * @param bAfter1 - テープ内部の青成分
 * @param rotateInput - テープの回転角（度）
 */
export function drawTape_1(
  p: p5,
  rAfter1: number,
  gAfter1: number,
  bAfter1: number,
  rotateInput: number
) {
  state.tape_angle_get = ((rotateInput - 90) * p.PI) / 180;
  getrectPoint(p, state.tape_angle_get);
  for (let i = 0; i < state.img!.pixels.length; i += 4) {
    if (checkA(i / 4)) {
      state.img!.pixels[i + 0] = rAfter1;
      state.img!.pixels[i + 1] = gAfter1;
      state.img!.pixels[i + 2] = bAfter1;
    } else if (state.polarizerSelect!.value() === "平行ニコル配置") {
      state.img!.pixels[i + 0] = BLANK_IMAGE_GRAY_LEVEL;
      state.img!.pixels[i + 1] = BLANK_IMAGE_GRAY_LEVEL;
      state.img!.pixels[i + 2] = BLANK_IMAGE_GRAY_LEVEL;
    } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
      state.img!.pixels[i + 0] = 0;
      state.img!.pixels[i + 1] = 0;
      state.img!.pixels[i + 2] = 0;
    }
  }
}

/**
 * テープが2組以上ある場合に、テープの重なり方に応じて画像を分割しながら塗りつぶす。
 * @param p - p5インスタンス
 * @param tape_angle - 各組のテープの回転角（度）
 * @param rAftera - 重なり方ごとの赤成分
 * @param gAftera - 重なり方ごとの緑成分
 * @param bAftera - 重なり方ごとの青成分
 */
export function drawTapes(
  p: p5,
  tape_angle: number[],
  rAftera: number[],
  gAftera: number[],
  bAftera: number[]
) {
  if (!state.DrawisDead) {
    state.drawT!++;
    if (state.drawCount === 0) {
      state.tape_array = new Array(state.img!.pixels.length / 4).fill("");
      state.tape_arraySum = new Array(state.img!.pixels.length / 4).fill("");
      state.drawCount++;
    }
    state.drawSize = p.floor(state.img!.height / state.colabNum!);
    const startYT = (state.drawT! - 1) * state.drawSize!;
    const endYT = p.min(state.img!.height, startYT + state.drawSize!);
    state.img!.loadPixels();
    for (let t = 0; t < state.colabNum!; t++) {
      //colabNumが3の場合 t=0,1,2
      state.tape_angle_get = ((tape_angle[t] - 90) * p.PI) / 180;
      getrectPoint(p, state.tape_angle_get);

      for (
        let i = startYT * state.img!.width;
        i < endYT * state.img!.width;
        i++
      ) {
        if (checkA(i)) {
          state.tape_array![i] = "0";
        } else {
          state.tape_array![i] = "1";
        }
        state.tape_arraySum![i] += state.tape_array![i];
      }
    }

    for (
      let i = startYT * state.img!.width;
      i < endYT * state.img!.width;
      i++
    ) {
      state.zz = parseInt(state.tape_arraySum![i], 2); //"0"又は"1"からなるバイナリ数を数字化
      const index = i * 4;
      state.img!.pixels[index] = rAftera[state.zz];
      state.img!.pixels[index + 1] = gAftera[state.zz];
      state.img!.pixels[index + 2] = bAftera[state.zz];
    }
    if (state.drawT! >= state.colabNum!) {
      state.DrawisDead = true;
    }
    state.img!.updatePixels();
  } else {
    state.CisDead = true;
  }
}

/**
 * ある角度におけるテープの4隅の点の座標を計算し、状態に保存する。
 * @param p - p5インスタンス
 * @param tape_angle - テープの回転角（ラジアン）
 */
export function getrectPoint(p: p5, tape_angle: number) {
  p.push();
  p.translate(-STAGE_HALF_SIZE, -STAGE_HALF_SIZE);
  const sinValues = [
    p.sin(state.angle_1! + tape_angle - p.PI / 2),
    p.sin(state.angle_2! + tape_angle - p.PI / 2),
    p.sin(state.angle_3! + tape_angle - p.PI / 2),
    p.sin(state.angle_4! + tape_angle - p.PI / 2)
  ];
  const cosValues = [
    p.cos(state.angle_1! + tape_angle - p.PI / 2),
    p.cos(state.angle_2! + tape_angle - p.PI / 2),
    p.cos(state.angle_3! + tape_angle - p.PI / 2),
    p.cos(state.angle_4! + tape_angle - p.PI / 2)
  ];

  state.x1 = state.centerX! + cosValues[0] * state.radius!;
  state.y1 = state.centerY! + sinValues[0] * state.radius!;
  state.x2 = state.centerX! + cosValues[1] * state.radius!;
  state.y2 = state.centerY! + sinValues[1] * state.radius!;
  state.x3 = state.centerX! + cosValues[2] * state.radius!;
  state.y3 = state.centerY! + sinValues[2] * state.radius!;
  state.x4 = state.centerX! + cosValues[3] * state.radius!;
  state.y4 = state.centerY! + sinValues[3] * state.radius!;

  p.push();
  p.fill(255, 0, 0);
  //ellipse(x1, y1, 10, 10);
  //ellipse(x2, y2, 10, 10);
  //ellipse(x3, y3, 10, 10);
  //ellipse(x4, y4, 10, 10);
  p.pop();
  p.line(state.x1, state.y1, state.x2, state.y2);
  p.line(state.x2, state.y2, state.x3, state.y3);
  p.line(state.x3, state.y3, state.x4, state.y4);
  p.line(state.x4, state.y4, state.x1, state.y1);
  p.pop();
}

/**
 * そのピクセルがテープの内部にあるかを判定する。
 * @param i - ピクセルの番号
 * @returns テープの内部にある場合は `true`
 */
export function checkA(i: number) {
  const x = i % state.img!.width;
  const y = (i - x) / state.img!.width;
  const P0 = { x, y };
  const P1 = { x: state.x1!, y: state.y1! };
  const P2 = { x: state.x2!, y: state.y2! };
  const P3 = { x: state.x3!, y: state.y3! };
  const P4 = { x: state.x4!, y: state.y4! };

  const c1 = crossProduct(P0, P1, P2);
  const c2 = crossProduct(P0, P2, P3);
  const c3 = crossProduct(P0, P3, P4);
  const c4 = crossProduct(P0, P4, P1);

  return (
    (c1 > 0 && c2 > 0 && c3 > 0 && c4 > 0) ||
    (c1 < 0 && c2 < 0 && c3 < 0 && c4 < 0)
  );
}

/**
 * テープの内部にあることを判定するための外積を計算する。
 * @param P - 判定する点
 * @param A - 辺の始点
 * @param B - 辺の終点
 * @returns ベクトルABとAPの外積
 */
export function crossProduct(
  P: { x: number; y: number },
  A: { x: number; y: number },
  B: { x: number; y: number }
) {
  const AB = { x: B.x - A.x, y: B.y - A.y };
  const AP = { x: P.x - A.x, y: P.y - A.y };
  return AB.x * AP.y - AB.y * AP.x;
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

/**
 * 素材の選択に応じて、セロハンテープまたはOPPフィルムの厚さのデータに切り替える。
 */
export function optChanged() {
  if (state.optRadio.value() === "セロハンテープ") {
    state.dArr = state.dTable!.getColumn("d");
    state.dRowNum = state.dTable!.getRowCount();
    state.preValue = state.optRadio.value();
  }
  if (state.optRadio.value() === "OPPフィルム") {
    state.dArr = state.dTableOPP!.getColumn("d");
    state.dRowNum = state.dTableOPP!.getRowCount();
    state.preValue = state.optRadio.value();
  }
}

/**
 * HSV色空間分布の場合について、スペクトルのグラフを描画する。
 * Chart.jsの読み込みが完了するまでは描画をスキップする。
 */
export function drawSpectrumGraph() {
  if (!Chart) return;
  if (typeof state.mainChartObj !== "undefined" && state.mainChartObj) {
    state.mainChartObj.destroy();
  }
  //データ
  const mainData = {
    labels: state.waveLengthArr!,
    datasets: [
      {
        label: "シミュレーションのスペクトル", //options.legend で凡例の表示・非表示を設定できる
        data: state.osArr!,
        backgroundColor:
          "rgba(" +
          state.rAfter +
          "," +
          state.gAfter +
          "," +
          state.bAfter +
          ",0.5)", //点の色
        borderColor:
          "rgba(" +
          state.rAfter +
          "," +
          state.gAfter +
          "," +
          state.bAfter +
          ",1)",
        pointRadius: 0,
        fill: "start",
        showLine: true
      },
      {
        label: "１枚目の偏光板を透過した時のスペクトル", //options.legend で凡例の表示・非表示を設定できる
        data: state.osArrOrigin!,
        backgroundColor:
          "rgba(" +
          state.rBefore +
          "," +
          state.gBefore +
          "," +
          state.bBefore +
          ",0.5)", //点の色
        borderColor:
          "rgba(" +
          state.rBefore +
          "," +
          state.gBefore +
          "," +
          state.bBefore +
          ",1)",
        pointRadius: 0,
        fill: "start",
        showLine: true
      }
    ]
  };

  //グラフの表示設定
  const mainOptions: ChartOptions<"scatter"> = {
    plugins: {
      legend: {
        labels: {
          font: {
            size: GRAPH_LABEL_FONT_SIZE
          }
        }
      },
      title: {
        display: true,
        text: "１枚目の偏光板を透過した後とシミュレーションのスペクトルの比較",
        font: {
          size: GRAPH_TITLE_FONT_SIZE
        }
      }
    },
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: "波長(nm)",
          font: {
            size: GRAPH_LABEL_FONT_SIZE
          }
        },
        max: WAVELENGTH_MAX,
        min: WAVELENGTH_MIN,
        ticks: {
          font: {
            size: GRAPH_TICK_FONT_SIZE
          }
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: "強度(a.u.)",
          font: {
            size: GRAPH_LABEL_FONT_SIZE
          }
        },
        max: 1,
        min: 0,
        ticks: {
          font: {
            size: GRAPH_TICK_FONT_SIZE
          }
        }
      }
    }
  };

  const mainChartsetup: ChartConfiguration<"scatter"> = {
    type: "scatter",
    data: mainData,
    options: mainOptions
  };

  //canvasにグラフを描画
  //Chart.Scatter() で散布図になる
  const mainCtx = getCanvasElement("mainSpectrumGraph");
  state.mainChartObj = new Chart(mainCtx!, mainChartsetup);
}

/**
 * 色相・彩度の平面上に1点をプロットしたグラフを描画する。
 * Chart.jsの読み込みが完了するまでは描画をスキップする。
 * @param x1 - プロットする点のx座標
 * @param y1 - プロットする点のy座標
 */
export function drawGraph2_1(x1: number, y1: number) {
  if (!Chart) return;
  if (typeof state.mainChartObj !== "undefined" && state.mainChartObj) {
    state.mainChartObj.destroy();
  }

  // 2次元データを格納する配列
  // 2次元データの例（x, y のペア）
  const osArr: { x: number; y: number }[] = [{ x: x1, y: y1 }]; // 実際のデータに置き換えてください

  // 円のデータを作成（360分割）
  const circleArr: { x: number; y: number }[] = [];
  for (let theta = 0; theta < 2 * Math.PI; theta += Math.PI / 180) {
    // 1度刻み
    circleArr.push({ x: Math.cos(theta), y: Math.sin(theta) });
  }

  // データ設定
  const mainData = {
    datasets: [
      {
        label: "各層の色座標(円の外側程鮮やかS=1)",
        data: osArr,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        borderColor: "rgba(200, 200, 200, 1)",
        pointRadius: 5,
        showLine: false
      },
      {
        label: "HSV色空間の境界",
        data: circleArr,
        borderColor: "red",
        borderWidth: 2,
        showLine: true, // 線として描画
        fill: false,
        pointRadius: 0 // 点を非表示
      }
    ]
  };

  // グラフのオプション設定
  const mainOptions: ChartOptions<"scatter"> = {
    plugins: {
      legend: { labels: { font: { size: GRAPH_LABEL_FONT_SIZE } } },
      title: {
        display: true,
        text: "HSV色空間上での各層の色",
        font: { size: GRAPH_TITLE_FONT_SIZE }
      }
    },
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: "x",
          font: { size: GRAPH_LABEL_FONT_SIZE }
        },
        max: 1,
        min: -1,
        ticks: { font: { size: GRAPH_TICK_FONT_SIZE }, stepSize: 0.1 }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: "y",
          font: { size: GRAPH_LABEL_FONT_SIZE }
        },
        max: 1,
        min: -1,
        ticks: { font: { size: GRAPH_TICK_FONT_SIZE }, stepSize: 0.1 }
      }
    }
  };

  const mainChartsetup: ChartConfiguration<"scatter"> = {
    type: "scatter",
    data: mainData,
    options: mainOptions
  };

  const mainCtx = getCanvasElement("mainSpectrumGraph0");
  state.mainChartObj = new Chart(mainCtx!, mainChartsetup);
}

/**
 * 各組の色相・彩度を平面上にプロットしたグラフを描画する。
 * Chart.jsの読み込みが完了するまでは描画をスキップする。
 */
export function drawGraph2() {
  if (!Chart) return;
  if (typeof state.mainChartObj !== "undefined" && state.mainChartObj) {
    state.mainChartObj.destroy();
  }

  // 2次元データを格納する配列
  const osArr: { x: number; y: number }[] = [];
  for (let i = 0; i < state.colabNum!; i++) {
    const x2 = state.sAfterak![i] * Math.cos(state.hAfterak![i]);
    const y2 = state.sAfterak![i] * Math.sin(state.hAfterak![i]);

    osArr.push({ x: x2, y: y2 });
  }

  // 円のデータを作成（360分割）
  const circleArr: { x: number; y: number }[] = [];
  for (let theta = 0; theta < 2 * Math.PI; theta += Math.PI / 180) {
    // 1度刻み
    circleArr.push({ x: Math.cos(theta), y: Math.sin(theta) });
  }

  // データ設定
  const mainData = {
    datasets: [
      {
        label: "各層の色座標(円の外側程鮮やかS=1)",
        data: osArr,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        borderColor: "rgba(200, 200, 200, 1)",
        pointRadius: 5,
        showLine: false
      },
      {
        label: "HSV色空間の境界",
        data: circleArr,
        borderColor: "red",
        borderWidth: 2,
        showLine: true, // 線として描画
        fill: false,
        pointRadius: 0 // 点を非表示
      }
    ]
  };

  // グラフのオプション設定
  const mainOptions: ChartOptions<"scatter"> = {
    plugins: {
      legend: { labels: { font: { size: GRAPH_LABEL_FONT_SIZE } } },
      title: {
        display: true,
        text: "HSV色空間上での各層の色",
        font: { size: GRAPH_TITLE_FONT_SIZE }
      }
    },
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: "x",
          font: { size: GRAPH_LABEL_FONT_SIZE }
        },
        max: 1,
        min: -1,
        ticks: { font: { size: GRAPH_TICK_FONT_SIZE }, stepSize: 0.1 }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: "y",
          font: { size: GRAPH_LABEL_FONT_SIZE }
        },
        max: 1,
        min: -1,
        ticks: { font: { size: GRAPH_TICK_FONT_SIZE }, stepSize: 0.1 }
      }
    }
  };

  const mainChartsetup: ChartConfiguration<"scatter"> = {
    type: "scatter",
    data: mainData,
    options: mainOptions
  };

  const mainCtx = getCanvasElement("mainSpectrumGraph0");
  state.mainChartObj = new Chart(mainCtx!, mainChartsetup);
}
