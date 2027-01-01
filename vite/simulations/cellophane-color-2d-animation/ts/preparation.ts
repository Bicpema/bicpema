// preparation.jsは色計算の前準備(配列・背景画像・テープ幅・組数の設定)専用のファイルです。

import type p5 from "p5";
import { readValue } from "./input.js";
import { state } from "./state.js";
import {
  FPS,
  STAGE_SIZE,
  STAGE_HALF_SIZE,
  SHEET_Z_OFFSET,
  BLANK_IMAGE_GRAY_LEVEL,
  SHEET_COUNT_RANGE,
  ROTATE_ANGLE_RANGE,
  OPD_RANGE
} from "./constants.js";
import { drawHorse } from "@bicpema/lib/components/horse.js";
import {
  afterColorCalculate1,
  afterColorCalculates
} from "./color-calculation.js";
import {
  createPolarizer,
  createCellophane,
  drawTape_1,
  drawTapes
} from "./drawing.js";

/**
 * normalモードにおける配列の用意、画像の貼り付け、テープ幅の設定、偏光板の描画を行う。
 * @param p - p5インスタンス
 */
export function prenormal(p: p5) {
  state.tape_angle = new Array(state.colabNum).fill(0);
  state.tape_angle_cal = new Array(state.colabNum).fill(0); //配列の宣言(1枚目以降) 1,2,3,4,5..colabNum
  state.tape_number_cal = new Array(state.colabNum).fill(0);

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
  state.tape_angle = new Array(state.colabNum).fill(0);
  state.tape_angle_cal = new Array(state.colabNum).fill(0); //配列の宣言(1枚目以降) 1,2,3,4,5..colabNum
  state.tape_number_cal = new Array(state.colabNum).fill(0);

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
      readValue(numInput, SHEET_COUNT_RANGE),
      readValue(rotateInput, ROTATE_ANGLE_RANGE),
      z,
      state.angle_1!
    );
    z += readValue(numInput, SHEET_COUNT_RANGE);
    //tape1枚のみに色を塗る
    afterColorCalculate1(p);
    drawTape_1(
      p,
      state.rAfter1,
      state.gAfter1,
      state.bAfter1,
      readValue(rotateInput, ROTATE_ANGLE_RANGE)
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
      const numInputValue = readValue(
        p.select("#numInput-" + n)!,
        SHEET_COUNT_RANGE
      ); // 数値型に変換
      const rotateInputValue = readValue(
        p.select("#rotateInput-" + n)!,
        ROTATE_ANGLE_RANGE
      ); // 数値型に変換
      const optInputValue = readValue(state.opdInput!, OPD_RANGE); // 数値型に変換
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
        state.Bsize = p.max(25, state.Bsize / 2); // フレームレートが低い場合、Bsizeを小さく
      } else {
        state.Bsize = p.min(1000, state.Bsize * 1.5); // フレームレートが高い場合、Bsizeを大きく
      }

      const start = (state.Bdraw! - 1) * state.Bsize;
      const end = p.min(2 ** state.colabNum!, start + state.Bsize);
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
            readValue(numInput, SHEET_COUNT_RANGE),
            readValue(rotateInput, ROTATE_ANGLE_RANGE),
            z,
            state.angle_1!
          );
          z += readValue(numInput, SHEET_COUNT_RANGE);
          state.tape_angle![i] = readValue(rotateInput, ROTATE_ANGLE_RANGE); //テープの全角度を収納する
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
 * セロハンの総数を数え上げる。
 * @param p - p5インスタンス
 * @returns 全組のセロハンの枚数の合計
 */
export function numInputFunction(p: p5) {
  state.cellophaneNum = 0;
  for (let i = 0; i < state.colabNum!; i++) {
    const num = i + 1;
    const numInput = p.select("#numInput-" + num)!;
    state.cellophaneNum += readValue(numInput, SHEET_COUNT_RANGE);
  }
  return state.cellophaneNum;
}
