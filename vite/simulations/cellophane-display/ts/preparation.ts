// preparation.jsは色計算の前準備(配列・背景画像・テープ幅・組数の設定)専用のファイルです。

import type p5 from "p5";
import { readValue } from "./input.js";
import { state } from "./state.js";
import {
  POLARIZER_SIZE,
  CELLOPHANE_THICKNESS,
  INITIAL_PIXEL_COLOR,
  BATCH_SIZE_INITIAL,
  BATCH_SIZE_MIN,
  BATCH_SIZE_MAX,
  BATCH_SIZE_GROWTH_FACTOR,
  BATCH_FPS_THRESHOLD,
  SHEET_COUNT_RANGE,
  ROTATE_ANGLE_RANGE,
  OPD_RANGE
} from "./constants.js";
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
 * normalにおける配列用意や画像の貼り付け, テープ幅の設定, 偏光板の表示など。
 * @param p - p5インスタンス
 */
export function prenormal(p: p5) {
  state.tape_angle = new Array(state.colabNum).fill(0);
  state.tape_angle_cal = new Array(state.colabNum).fill(0); //配列の宣言(1枚目以降) 1,2,3,4,5..colabNum
  state.tape_number_cal = new Array(state.colabNum).fill(0);

  // テープ描画における条件設定(幅)
  state.angle_1 = p.atan2(100, Number(state.slider!.value()));
  state.angle_2 = p.PI - p.atan2(100, Number(state.slider!.value()));
  state.angle_3 = p.PI + p.atan2(100, Number(state.slider!.value()));
  state.angle_4 = 2 * p.PI - p.atan2(100, Number(state.slider!.value()));

  // 回転の設定
  //rotateTime += 0.5
  p.rotateY((180 * p.PI) / 180); //本来回転時はrotateY(rotateTime * PI / 180)
  // 背景色の設定
  p.background(state.rBefore, state.gBefore, state.bBefore);
  p.push();
  p.translate(-100, -100);
  p.image(state.img!, 0, 0);
  p.pop();
  state.img!.loadPixels();

  // 偏光板の描画
  createPolarizer(p, POLARIZER_SIZE, 0, 0, 0, 0);
  state.cellophaneNum = numInputFunction(p);
  if (state.polarizerSelect!.value() === "平行ニコル配置") {
    createPolarizer(
      p,
      POLARIZER_SIZE,
      0,
      0,
      -CELLOPHANE_THICKNESS * state.cellophaneNum,
      0
    );
  }
  if (state.polarizerSelect!.value() === "直交ニコル配置") {
    createPolarizer(
      p,
      POLARIZER_SIZE,
      0,
      0,
      -CELLOPHANE_THICKNESS * state.cellophaneNum,
      1
    );
  }
}

/**
 * normalにおける, 組数1での色計算と配色の処理。
 * @param p - p5インスタンス
 */
export function colabNum1_normal(p: p5) {
  if (state.colabNum === 1) {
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
      state.angle_1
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
 * normalにおける, 組数2以上での色計算と配色の処理。
 * @param p - p5インスタンス
 */
export function colabNum2_normal(p: p5) {
  if (state.colabNum >= 2) {
    if (state.count2 === 0) {
      for (let i = 0; i < state.img!.pixels.length; i += 4) {
        state.img!.pixels[i] = INITIAL_PIXEL_COLOR[0];
        state.img!.pixels[i + 1] = INITIAL_PIXEL_COLOR[1];
        state.img!.pixels[i + 2] = INITIAL_PIXEL_COLOR[2];
        state.img!.pixels[i + 3] = INITIAL_PIXEL_COLOR[3]; //7.13までは80
      }
      state.img!.updatePixels();
      state.count2 = 1;
    }

    //組数が変更された際に再度分割計算しなおすためのコマンド
    if (state.colabNum !== state.lastValue) {
      state.BisDead = false;
      state.CisDead = false;
      state.Bcount = 0;
      state.Bdraw = 0;
      state.DrawisDead = false;
      state.drawT = 0;
      state.drawCount = 0;
      state.lastValue = state.colabNum;
      state.calculate = 0;
    }
    state.currentSlider = Number(state.slider!.value());
    let check = 0;
    for (let n = 1; n <= state.colabNum; n++) {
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
      if (numInputValue !== state.last_otherCellophaneNums[n - 1]) {
        check++;
        state.last_otherCellophaneNums[n - 1] = numInputValue;
      }
      if (rotateInputValue !== state.last_targetAngles[n - 1]) {
        check++;
        state.last_targetAngles[n - 1] = rotateInputValue;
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
      state.BisDead = false;
      state.CisDead = false;
      state.Bcount = 0;
      state.Bdraw = 0;
      state.DrawisDead = false;
      state.drawT = 0;
      state.drawCount = 0;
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
      state.Bdraw++;
      if (state.Bcount === 0) {
        // rgbを格納する配列の初期化
        state.rAftera = new Array(2 ** state.colabNum); //2024.6.17 colabNum修正 colabNum-1から
        state.gAftera = new Array(2 ** state.colabNum);
        state.bAftera = new Array(2 ** state.colabNum);
        state.Bcount += 1;
      }
      p.push();
      p.fill(255, 0, 0, 10);
      p.ellipse(0, 0, p.frameRate() * 8, p.frameRate() * 8);
      p.pop();
      if (typeof state.Bsize === "undefined") {
        state.Bsize = BATCH_SIZE_INITIAL;
      }
      if (p.frameRate() < BATCH_FPS_THRESHOLD) {
        state.Bsize = p.max(BATCH_SIZE_MIN, state.Bsize / 2); // フレームレートが低い場合、Bsizeを小さく
      } else {
        state.Bsize = p.min(
          BATCH_SIZE_MAX,
          state.Bsize * BATCH_SIZE_GROWTH_FACTOR
        ); // フレームレートが高い場合、Bsizeを大きく
      }

      const start = (state.Bdraw - 1) * state.Bsize;
      const end = p.min(2 ** state.colabNum, start + state.Bsize);
      for (let i = start; i < end; i++) {
        //その枚数で生み出せる全ての色を生成(2角目以降)
        const binaryString = i.toString(2).padStart(state.colabNum, "0"); // colabNum=2 //00,01,10,11
        afterColorCalculates(p, binaryString);
        state.rAftera[i] = state.rAfter2;
        state.gAftera[i] = state.gAfter2;
        state.bAftera[i] = state.bAfter2;
      }
      if (end === 2 ** state.colabNum) {
        state.BisDead = true;
      }
    }

    if (state.BisDead === true) {
      if (!state.CisDead) {
        let z = 0;
        for (let i = 0; i < state.colabNum; i++) {
          //colabNumが3の場合, 0,1,2 (1,2,3枚)
          const num = i + 1;
          const numInput = p.select("#numInput-" + num)!;
          const rotateInput = p.select("#rotateInput-" + num)!;
          createCellophane(
            p,
            readValue(numInput, SHEET_COUNT_RANGE),
            readValue(rotateInput, ROTATE_ANGLE_RANGE),
            z,
            state.angle_1
          );
          z += readValue(numInput, SHEET_COUNT_RANGE);
          state.tape_angle[i] = readValue(rotateInput, ROTATE_ANGLE_RANGE); //テープの全角度を収納する
        }
        drawTapes(
          p,
          state.tape_angle,
          state.rAftera,
          state.gAftera,
          state.bAftera
        );
        state.img!.updatePixels();
      }
    }
  }
}

/**
 * セロハンの総数の数え上げをする処理。
 * @param p - p5インスタンス
 */
function numInputFunction(p: p5) {
  state.cellophaneNum = 0;
  for (let i = 0; i < state.colabNum; i++) {
    const num = i + 1;
    const numInput = p.select("#numInput-" + num)!;
    state.cellophaneNum += readValue(numInput, SHEET_COUNT_RANGE);
  }
  return state.cellophaneNum;
}
