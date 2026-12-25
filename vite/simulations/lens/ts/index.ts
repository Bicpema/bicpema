import p5 from "p5";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import { hideLoadingSpinner } from "@bicpema/lib/bicpema-loading-spinner.js";
import { BicpemaCanvasController } from "@bicpema/lib/bicpema-canvas-controller.js";
import "../../../css/tailwind.css";
import {
  computeConvexLensImageDistance,
  computeConcaveLensImageDistance,
  computeMagnification
} from "./physics.js";
import {
  HEADER_HEIGHT,
  WORKBENCH_LENGTH_CM,
  MOUNT_WIDTH,
  MOUNT_HEIGHT,
  GRID_LINE_COLOR,
  FOCUS_MARK_HALF_LENGTH,
  IMAGE_COLOR,
  OBJECT_COLOR,
  SCREEN_INDICATOR_COLOR,
  SCREEN_TICK_COLOR,
  LENS_MOUNT_COLOR,
  TINT_ALPHA_NORMAL,
  TINT_ALPHA_DIM,
  HEAD_TILT_ANGLE_RAD
} from "./constants.js";

const state: {
  headImg: p5.Image | null;
  convexLensImg: p5.Image | null;
  concaveLensImg: p5.Image | null;
  candleImg: p5.Image | null;
  fImg: p5.Image | null;
  ledImg: p5.Image | null;
} = {
  headImg: null,
  convexLensImg: null,
  concaveLensImg: null,
  candleImg: null,
  fImg: null,
  ledImg: null
};

/**
 * p.createSelect()が返すp5.Elementは、実際にはoption()メソッドを
 * 持つが、`@types/p5`の型定義には含まれていないため、ここで補って扱う。
 */
type SelectElement = p5.Element & {
  /**
   * セレクトボックスに選択肢を追加する。
   * @param value - 選択肢の値
   * @param label - 選択肢の表示名（省略時は値を表示）
   * @returns 戻り値（本シミュレーションでは使用しない）
   */
  option(value: string, label?: string): unknown;
};

/**
 * p.createSlider()が返すp5.Elementの value() は `@types/p5` 上
 * `string | number` だが、スライダーの値は実際には常に number である。
 * 算術演算で使用するため、value() の戻り値を number に絞り込んで扱う。
 */
type SliderElement = Omit<p5.Element, "value"> & {
  /**
   * スライダーの現在値を取得する。
   * @returns スライダーの値
   */
  value(): number;
};

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false
  });

  /** 頭部・凸レンズ・凹レンズ・ろうそく・F字・LEDの画像を読み込む。 */
  p.preload = () => {
    state.headImg = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2Fcommon%2FheadImg.png?alt=media&token=60e35b0a-2592-4864-9576-b93f584fadf3"
    );
    state.convexLensImg = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2Fcommon%2FconvexLensImg.png?alt=media&token=f1ead4c8-c3d6-48e5-9ce0-9d58472ddc4e"
    );
    state.concaveLensImg = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2Fcommon%2FconcaveLensImg.png?alt=media&token=532033e6-c0c0-42bd-9233-299598280f91"
    );
    state.candleImg = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2Fcommon%2FcandleImg.png?alt=media&token=bd84d70f-cd4a-4982-ad30-14aa8fc3d623"
    );
    state.fImg = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2Fcommon%2FfImg.png?alt=media&token=11fe7f35-31c9-4c5e-900f-a5f36ecfd2bc"
    );
    state.ledImg = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2Fcommon%2FledImg.png?alt=media&token=b8959687-c7c6-4734-907b-7aedd30bee0f"
    );
  };

  /** キャンバスを生成し、ボタンの作成と初期設定を行う。 */
  p.setup = () => {
    canvasController.fullScreen(p);
    buttonCreation(p);
    initSettings(p);
    buttonSettings(p);
  };

  let isFirstDraw = true;

  /** 毎フレーム、方眼・レンズ・光軸を描画し、選択中の物体に応じて光路・像・スクリーン・焦点を描画する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    gridDraw(p);
    lensDraw(p);
    baseDraw(p);
    if (objectSelect.value() === "F") {
      opticalPathDisplay(p, state.fImg!);
      objectAndVirtualImageDisplay(p, state.fImg!);
      screenDisplay(p, state.fImg!);
      focusDraw(p, state.fImg!);
    } else if (objectSelect.value() === "LED") {
      opticalPathDisplay(p, state.ledImg!);
      objectAndVirtualImageDisplay(p, state.ledImg!);
      screenDisplay(p, state.ledImg!);
      focusDraw(p, state.ledImg!);
    } else if (objectSelect.value() === "ろうそく") {
      opticalPathDisplay(p, state.candleImg!);
      objectAndVirtualImageDisplay(p, state.candleImg!);
      screenDisplay(p, state.candleImg!);
      focusDraw(p, state.candleImg!);
    }
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとボタンの配置を再設定する。 */
  p.windowResized = () => {
    canvasController.resizeScreen(p);
    initSettings(p);
    buttonSettings(p);
  };
};

new p5(sketch);

//ボタン
let objectXSlider: SliderElement;
let screenXSlider: SliderElement;
let focusLengthSlider: SliderElement;
let lensSelect: SelectElement;
let objectSelect: SelectElement;

/**
 * 物体・スクリーンの位置と焦点距離のスライダー、レンズと物体の種類のセレクトボックスを生成する。
 * @param p - p5インスタンス
 */
function buttonCreation(p: p5) {
  objectXSlider = p.createSlider(0, (4 * p.width) / 10, 0) as SliderElement;
  screenXSlider = p.createSlider(
    0,
    (4 * p.width) / 10,
    (4 * p.width) / 10
  ) as SliderElement;
  focusLengthSlider = p.createSlider(
    0,
    (4 * p.width) / 10,
    (2 * p.width) / 10
  ) as SliderElement;
  lensSelect = p.createSelect() as SelectElement;
  const lensOptionArr = [
    "凸レンズ",
    "凹レンズ",
    "半分の凸レンズ",
    "縞々のスリットの凸レンズ"
  ];
  for (let i = 0; i < lensOptionArr.length; i++) {
    lensSelect.option(lensOptionArr[i]);
  }
  objectSelect = p.createSelect() as SelectElement;
  const objectOptionArr = ["F", "LED", "ろうそく"];
  for (let i = 0; i < objectOptionArr.length; i++) {
    objectSelect.option(objectOptionArr[i]);
  }
}
/**
 * スライダーとセレクトボックスの大きさと位置を設定する。
 * @param p - p5インスタンス
 */
function buttonSettings(p: p5) {
  objectXSlider
    .size((4 * p.width) / 10, 2)
    .position(p.width / 10, HEADER_HEIGHT + (3 * p.height) / 4)
    .attribute("max", String((4 * p.width) / 10));
  screenXSlider
    .size((4 * p.width) / 10, 2)
    .position(p.width / 2, HEADER_HEIGHT + (3 * p.height) / 4)
    .attribute("max", String((4 * p.width) / 10));
  focusLengthSlider
    .size((4 * p.width) / 10, 2)
    .position(p.width / 10, HEADER_HEIGHT + (6 * p.height) / 10)
    .attribute("max", String((4 * p.width) / 10));
  lensSelect
    .size((4 * p.width) / 10, p.height / 16)
    .position(p.width / 10, p.windowHeight - p.height / 16);
  objectSelect
    .size((4 * p.width) / 10, p.height / 16)
    .position(p.width / 2, p.windowHeight - p.height / 16);
}

//変数の設定
let lensWidth: number;
let lensHeight: number;
let screenWidth: number;
let screenHeight: number;
let objectY: number;
let blurValue: number;
let pg: p5.Graphics;

/**
 * レンズ・スクリーンの大きさを決め、画像を画面サイズに合わせてリサイズするなどの初期設定を行う。
 * @param p - p5インスタンス
 */
function initSettings(p: p5) {
  const { headImg, convexLensImg, concaveLensImg, candleImg, fImg, ledImg } =
    state;
  if (
    !headImg ||
    !convexLensImg ||
    !concaveLensImg ||
    !candleImg ||
    !fImg ||
    !ledImg
  ) {
    return;
  }
  lensWidth = p.width / 48;
  lensHeight = 7 * lensWidth;
  screenWidth = lensWidth / 3;
  screenHeight = lensHeight;
  headImg.resize(p.width / 10, 0);
  convexLensImg.resize(lensWidth, lensHeight);
  concaveLensImg.resize(lensWidth, lensHeight);
  candleImg.resize(0, p.height / 8);
  fImg.resize(0, p.height / 8);
  ledImg.resize(0, p.height / 8);
  objectY = p.height / 2 - candleImg.height;
  blurValue = 0;
  if (pg) {
    // 作り直すとフィルター用に内部で保持されるWebGLレイヤーがDOMに残り続けるため、リサイズのみ行う
    pg.resizeCanvas(screenHeight, screenHeight / 2);
  } else {
    pg = p.createGraphics(screenHeight, screenHeight / 2);
  }
  p.noFill();
  p.stroke(255);
  p.strokeWeight(3);
  p.textSize(p.width / 75);
  p.textAlign(p.CENTER, p.CENTER);
}

/**
 * 背景、焦点の位置を示す線、方眼を描画する。
 * @param p - p5インスタンス
 */
function gridDraw(p: p5) {
  //背景色
  p.background(0);

  //焦点の線の描画
  p.stroke(255, 255);
  p.line(
    p.width / 2 - ((4 * p.width) / 10 - focusLengthSlider.value()),
    p.height / 2 - FOCUS_MARK_HALF_LENGTH,
    p.width / 2 - ((4 * p.width) / 10 - focusLengthSlider.value()),
    p.height / 2 + FOCUS_MARK_HALF_LENGTH
  );
  p.line(
    p.width / 2 + ((4 * p.width) / 10 - focusLengthSlider.value()),
    p.height / 2 - FOCUS_MARK_HALF_LENGTH,
    p.width / 2 + ((4 * p.width) / 10 - focusLengthSlider.value()),
    p.height / 2 + FOCUS_MARK_HALF_LENGTH
  );

  //背景方眼の描画
  p.strokeWeight(3);
  //水平方向の軸
  p.line(p.width / 10, p.height / 2, (9 * p.width) / 10, p.height / 2);
  //垂直方向の軸
  p.line(p.width / 10, p.height / 4, p.width / 10, p.height / 2);

  //水平方向の方眼
  for (let i = 0; i <= 75; i++) {
    if (i % 5 === 0) {
      p.noStroke();
      p.text(
        WORKBENCH_LENGTH_CM - i / 5,
        ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 10,
        p.height / 2 + p.width / 75
      );
      p.text(
        i / 5,
        ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 2,
        p.height / 2 + p.width / 75
      );
      p.stroke(...GRID_LINE_COLOR);
      p.strokeWeight(1);
    } else {
      p.strokeWeight(0.5);
    }
    p.line(
      ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 10,
      p.height / 4,
      ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 10,
      p.height / 2
    );
    p.line(
      ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 2,
      p.height / 4,
      ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 2,
      p.height / 2
    );
  }

  //垂直方向の方眼
  for (let i = 0; i <= 20; i++) {
    if (i % 5 === 0) {
      p.noStroke();
      p.text(
        i / 5,
        p.width / 10 - p.width / 75,
        p.height / 2 - ((p.height / 4) * i) / 20
      );
      p.stroke(...GRID_LINE_COLOR);
      p.strokeWeight(1);
    } else {
      p.strokeWeight(0.5);
    }
    p.line(
      p.width / 10,
      p.height / 2 - ((p.height / 4) * i) / 20,
      (9 * p.width) / 10,
      p.height / 2 - ((p.height / 4) * i) / 20
    );
  }
  p.stroke(255, 255);
}

/**
 * 選択されたレンズの種類に応じたレンズの画像を描画する。
 * @param p - p5インスタンス
 */
function lensDraw(p: p5) {
  if (lensSelect.value() === "凸レンズ") {
    p.image(
      state.convexLensImg!,
      p.width / 2 - lensWidth / 2,
      p.height / 2 - lensHeight / 2
    );
  } else if (lensSelect.value() === "凹レンズ") {
    p.image(
      state.concaveLensImg!,
      p.width / 2 - lensWidth / 2,
      p.height / 2 - lensHeight / 2
    );
  } else if (lensSelect.value() === "半分の凸レンズ") {
    p.image(
      state.convexLensImg!,
      p.width / 2 - lensWidth / 2,
      p.height / 2 - lensHeight / 2
    );
  } else if (lensSelect.value() === "縞々のスリットの凸レンズ") {
    p.image(
      state.convexLensImg!,
      p.width / 2 - lensWidth / 2,
      p.height / 2 - lensHeight / 2
    );
  }
}

/**
 * 光学台の土台と物体を載せる台を描画する。
 * @param p - p5インスタンス
 */
function baseDraw(p: p5) {
  p.fill(0);
  p.rect(p.width / 10, (3 * p.height) / 4, (4 * p.width) / 5, p.height / 4);
  p.line(
    objectXSlider.value() + p.width / 10,
    p.height / 2,
    objectXSlider.value() + p.width / 10,
    (3 * p.height) / 4
  );
  p.rect(
    objectXSlider.value() - MOUNT_WIDTH / 2 + p.width / 10,
    (3 * p.height) / 4 - MOUNT_HEIGHT,
    MOUNT_WIDTH,
    MOUNT_HEIGHT
  );
}

/** 点線の色（白。初回描画時に生成して使い回す） */
let dashedLineColor: p5.Color | null = null;

/**
 * 2点間に点線を描画する。
 * @param p - p5インスタンス
 * @param aX - 始点のx座標
 * @param aY - 始点のy座標
 * @param bX - 終点のx座標
 * @param bY - 終点のy座標
 */
function dashedLine(p: p5, aX: number, aY: number, bX: number, bY: number) {
  dashedLineColor ??= p.color(255);
  drawDashedLine(p, aX, aY, bX, bY, dashedLineColor, {
    weight: 1,
    dashLength: 5,
    gapLength: 5
  });
}

/**
 * レンズの種類と物体の位置に応じた光線を描画する。
 * @param p - p5インスタンス
 * @param img - 物体の画像
 */
function opticalPathDisplay(p: p5, img: p5.Image) {
  const { headImg } = state;
  if (!headImg) return;
  //変数の設定
  const a = (4 * p.width) / 10 - objectXSlider.value();
  let b;
  let m;
  let theta_1;
  let theta_2;

  //凸レンズの場合
  if (lensSelect.value() === "凸レンズ") {
    if (a > (4 * p.width) / 10 - focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
        (a - ((4 * p.width) / 10 - focusLengthSlider.value()));
      m = b / a;
      theta_1 = p.atan((img.height * m + img.height) / b);
      theta_2 = p.atan(img.height / a);
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY
      );
      p.line(
        p.width / 2,
        objectY,
        p.width - headImg.width,
        objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      const theta_3 = p.atan((img.height / 2 + img.height * m) / b);
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY + img.height / 2
      );
      p.line(
        p.width / 2,
        objectY + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_3) +
          objectY +
          img.height / 2
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width - headImg.width,
        objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
      const theta_4 = p.atan((img.height * m - img.height / 2) / b);
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        p.height / 2 + img.height / 2
      );
      p.line(
        p.width / 2,
        p.height / 2 + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_4) +
          p.height / 2 +
          img.height / 2
      );
      if (img.height * m < lensHeight / 2) {
        p.line(
          objectXSlider.value() + p.width / 10,
          objectY,
          p.width / 2,
          p.height / 2 + img.height * m
        );
        p.line(
          p.width / 2,
          p.height / 2 + img.height * m,
          p.width - headImg.width,
          p.height / 2 + img.height * m
        );
      }
    }
    if (a <= (4 * p.width) / 10 - focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
        ((4 * p.width) / 10 - focusLengthSlider.value() - a);
      m = b / a;
      theta_1 = p.atan(
        img.height / ((4 * p.width) / 10 - focusLengthSlider.value())
      );
      theta_2 = p.atan(img.height / a);
      dashedLine(
        p,
        headImg.width,
        p.height / 2 -
          (p.width / 2 - headImg.width) * p.tan(theta_1) -
          img.height,
        p.width / 2,
        objectY
      );
      dashedLine(
        p,
        headImg.width,
        p.height / 2 - (p.width / 2 - headImg.width) * p.tan(theta_2),
        objectXSlider.value() + p.width / 10,
        objectY
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY
      );
      p.line(
        p.width / 2,
        objectY,
        p.width - headImg.width,
        objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width - headImg.width,
        objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
    }
  }

  //凹レンズの場合
  if (lensSelect.value() === "凹レンズ") {
    b =
      (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
      (a + ((4 * p.width) / 10 - focusLengthSlider.value()));
    m = b / a;
    theta_1 = p.atan(
      img.height / ((4 * p.width) / 10 - focusLengthSlider.value())
    );
    theta_2 = p.atan(
      (img.height * m) / ((4 * p.width) / 10 - focusLengthSlider.value())
    );
    p.line(objectXSlider.value() + p.width / 10, objectY, p.width / 2, objectY);
    dashedLine(
      p,
      p.width / 2 - ((4 * p.width) / 10 - focusLengthSlider.value()),
      p.height / 2,
      p.width / 2,
      p.height / 2 -
        ((4 * p.width) / 10 - focusLengthSlider.value()) * p.tan(theta_1)
    );
    p.line(
      p.width / 2,
      objectY,
      p.width - headImg.width,
      p.height / 2 - (p.width / 2 - headImg.width) * p.tan(theta_1) - img.height
    );
    p.line(
      objectXSlider.value() + p.width / 10,
      objectY,
      p.width / 2,
      p.height / 2 - img.height * m
    );
    p.line(
      p.width / 2,
      p.height / 2 - img.height * m,
      p.width - headImg.width,
      p.height / 2 - img.height * m
    );
    dashedLine(
      p,
      p.width / 2 - b,
      p.height / 2 - img.height * m,
      p.width / 2,
      p.height / 2 - img.height * m
    );
    dashedLine(
      p,
      p.width / 2,
      p.height / 2 - img.height * m,
      p.width - headImg.width,
      p.height / 2 +
        (p.width / 2 - headImg.width) * p.tan(theta_2) -
        img.height * m
    );
    const theta_3 = p.atan(img.height / a);
    p.line(
      objectXSlider.value() + p.width / 10,
      objectY,
      p.width - headImg.width,
      p.height / 2 + (p.width / 2 - headImg.width) * p.tan(theta_3)
    );
  }

  //半分の凸レンズの場合
  if (lensSelect.value() === "半分の凸レンズ") {
    if (a > focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
        (a - ((4 * p.width) / 10 - focusLengthSlider.value()));
      m = b / a;
      theta_1 = p.atan((img.height * m + img.height) / b);
      theta_2 = p.atan(img.height / a);
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY
      );
      p.line(
        p.width / 2,
        objectY,
        p.width - headImg.width,
        objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      const theta_3 = p.atan((img.height / 2 + img.height * m) / b);
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY + img.height / 2
      );
      p.line(
        p.width / 2,
        objectY + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_3) +
          objectY +
          img.height / 2
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width - headImg.width,
        objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        p.height / 2 + img.height / 2
      );
      if (img.height * m < lensHeight / 2) {
        p.line(
          objectXSlider.value() + p.width / 10,
          objectY,
          p.width / 2,
          p.height / 2 + img.height * m
        );
      }
    }
    if (a <= focusLengthSlider.value()) {
      b = (a * focusLengthSlider.value()) / (focusLengthSlider.value() - a);
      m = b / a;
      theta_1 = p.atan(img.height / focusLengthSlider.value());
      theta_2 = p.atan(img.height / a);
      dashedLine(
        p,
        headImg.width,
        p.height / 2 -
          (p.width / 2 - headImg.width) * p.tan(theta_1) -
          img.height,
        p.width / 2,
        objectY
      );
      dashedLine(
        p,
        headImg.width,
        p.height / 2 - (p.width / 2 - headImg.width) * p.tan(theta_2),
        objectXSlider.value() + p.width / 10,
        objectY
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY
      );
      p.line(
        p.width / 2,
        objectY,
        p.width - headImg.width,
        objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width - headImg.width,
        objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
    }
    p.fill(LENS_MOUNT_COLOR);
    p.stroke(LENS_MOUNT_COLOR);
    p.rect(
      p.width / 2 - lensWidth / 2,
      p.height / 2,
      lensWidth / 2,
      lensHeight / 2
    );
    p.stroke(255);
  }

  //縞々のスリットを入れた凸レンズの場合
  if (lensSelect.value() === "縞々のスリットの凸レンズ") {
    if (a > (4 * p.width) / 10 - focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
        (a - ((4 * p.width) / 10 - focusLengthSlider.value()));
      m = b / a;
      theta_1 = p.atan((img.height * m + img.height) / b);
      theta_2 = p.atan(img.height / a);
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY
      );
      const theta_3 = p.atan((img.height / 2 + img.height * m) / b);
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY + img.height / 2
      );
      p.line(
        p.width / 2,
        objectY + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_3) +
          objectY +
          img.height / 2
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        p.height / 2
      );
      const theta_4 = p.atan((img.height * m - img.height / 2) / b);
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        p.height / 2 + img.height / 2
      );
      p.line(
        p.width / 2,
        p.height / 2 + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_4) +
          p.height / 2 +
          img.height / 2
      );
      if (img.height * m < lensHeight / 2) {
        p.line(
          objectXSlider.value() + p.width / 10,
          objectY,
          p.width / 2,
          p.height / 2 + img.height * m
        );
        if (
          state.candleImg &&
          (p.height / 2 + img.height * m <
            p.height / 2 + state.candleImg.height - lensHeight / 12 ||
            p.height / 2 + img.height * m >
              p.height / 2 + state.candleImg.height + lensHeight / 12)
        ) {
          p.line(
            p.width / 2,
            p.height / 2 + img.height * m,
            p.width - headImg.width,
            p.height / 2 + img.height * m
          );
        }
      }
    }
    if (a <= (4 * p.width) / 10 - focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
        ((4 * p.width) / 10 - focusLengthSlider.value() - a);
      m = b / a;
      theta_1 = p.atan(
        img.height / ((4 * p.width) / 10 - focusLengthSlider.value())
      );
      theta_2 = p.atan(img.height / a);
      dashedLine(
        p,
        headImg.width,
        p.height / 2 -
          (p.width / 2 - headImg.width) * p.tan(theta_1) -
          img.height,
        p.width / 2,
        objectY
      );
      dashedLine(
        p,
        headImg.width,
        p.height / 2 - (p.width / 2 - headImg.width) * p.tan(theta_2),
        objectXSlider.value() + p.width / 10,
        objectY
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width / 2,
        objectY
      );
      p.line(
        p.width / 2,
        objectY,
        p.width - headImg.width,
        objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      p.line(
        objectXSlider.value() + p.width / 10,
        objectY,
        p.width - headImg.width,
        objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
    }
    p.fill(LENS_MOUNT_COLOR);
    p.stroke(LENS_MOUNT_COLOR);
    p.rect(
      p.width / 2 - lensWidth / 2,
      p.height / 2 - lensHeight / 12,
      lensWidth / 2,
      lensHeight / 6
    );
    if (state.candleImg) {
      p.rect(
        p.width / 2 - lensWidth / 2,
        p.height / 2 - state.candleImg.height - lensHeight / 12,
        lensWidth / 2,
        lensHeight / 6
      );
      p.rect(
        p.width / 2 - lensWidth / 2,
        p.height / 2 + state.candleImg.height - lensHeight / 12,
        lensWidth / 2,
        lensHeight / 6
      );
    }
    p.stroke(255);
  }
}

/**
 * 物体と、レンズによってできる虚像を描画する。
 * @param p - p5インスタンス
 * @param img - 物体の画像
 */
function objectAndVirtualImageDisplay(p: p5, img: p5.Image) {
  const { headImg } = state;
  if (!headImg) return;
  //変数の設定
  const a = (4 * p.width) / 10 - objectXSlider.value();
  let b;
  let m;

  //物体の描画
  p.noFill();
  p.image(img, objectXSlider.value() - img.width / 2 + p.width / 10, objectY);
  p.stroke(...OBJECT_COLOR);
  p.rect(
    objectXSlider.value() - img.width / 2 + p.width / 10,
    objectY,
    img.width,
    img.height
  );
  p.noStroke();
  p.fill(255);
  p.text(
    "レンズからの距離:" +
      p.str(
        (
          WORKBENCH_LENGTH_CM *
          (1 - objectXSlider.value() / ((4 * p.width) / 10))
        ).toFixed(1)
      ) +
      " cm",
    objectXSlider.value() + p.width / 10,
    (3 * p.height) / 4 + (1.5 * p.width) / 75
  );
  p.stroke(255);
  p.noFill();

  //虚像の描画

  //凸レンズの場合
  if (lensSelect.value() === "凸レンズ") {
    if (a <= (4 * p.width) / 10 - focusLengthSlider.value()) {
      b = computeConvexLensImageDistance(
        a,
        (4 * p.width) / 10 - focusLengthSlider.value()
      );
      m = computeMagnification(b, a);
      p.image(
        img,
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(...IMAGE_COLOR);
      p.rect(
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(255);
      p.push();
      p.translate(
        p.width - headImg.width,
        p.height / 2 -
          img.height +
          (p.width / 2 - headImg.width) *
            p.tan(
              p.atan(
                img.height / ((4 * p.width) / 10 - focusLengthSlider.value())
              )
            )
      );
      p.rotate(HEAD_TILT_ANGLE_RAD);
      p.image(headImg, 0, 0);
      p.pop();
    }
  }

  //凹レンズの場合
  if (lensSelect.value() === "凹レンズ") {
    b = computeConcaveLensImageDistance(
      a,
      (4 * p.width) / 10 - focusLengthSlider.value()
    );
    m = computeMagnification(b, a);
    p.image(
      img,
      p.width / 2 - b - (img.width * m) / 2,
      p.height / 2 - img.height * m,
      img.width * m,
      img.height * m
    );
    p.stroke(...IMAGE_COLOR);
    p.rect(
      p.width / 2 - b - (img.width * m) / 2,
      p.height / 2 - img.height * m,
      img.width * m,
      img.height * m
    );
    p.stroke(255);
    p.push();
    p.translate(
      p.width - headImg.width,
      p.height / 2 -
        (p.width / 2 - headImg.width) *
          p.tan(
            p.atan(
              img.height / ((4 * p.width) / 10 - focusLengthSlider.value())
            )
          ) -
        img.height
    );
    p.rotate(-HEAD_TILT_ANGLE_RAD);
    p.image(headImg, 0, 0);
    p.pop();
  }

  //半分の凸レンズの場合
  if (lensSelect.value() === "半分の凸レンズ") {
    if (a <= (4 * p.width) / 10 - focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
        ((4 * p.width) / 10 - focusLengthSlider.value() - a);
      m = b / a;
      p.image(
        img,
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(...IMAGE_COLOR);
      p.rect(
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(255);
      p.push();
      p.translate(
        p.width - headImg.width,
        p.height / 2 -
          img.height +
          (p.width / 2 - headImg.width) *
            p.tan(
              p.atan(
                img.height / ((4 * p.width) / 10 - focusLengthSlider.value())
              )
            )
      );
      p.rotate(HEAD_TILT_ANGLE_RAD);
      p.image(headImg, 0, 0);
      p.pop();
    }
  }

  //縞々の凸レンズの場合
  if (lensSelect.value() === "縞々のスリットの凸レンズ") {
    if (a <= (4 * p.width) / 10 - focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
        ((4 * p.width) / 10 - focusLengthSlider.value() - a);
      m = b / a;
      p.image(
        img,
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(...IMAGE_COLOR);
      p.rect(
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(255);
      p.push();
      p.translate(
        p.width - headImg.width,
        p.height / 2 -
          img.height +
          (p.width / 2 - headImg.width) *
            p.tan(
              p.atan(
                img.height / ((4 * p.width) / 10 - focusLengthSlider.value())
              )
            )
      );
      p.rotate(HEAD_TILT_ANGLE_RAD);
      p.image(headImg, 0, 0);
      p.pop();
    }
  }
}

/**
 * スクリーンとスクリーンに映る実像を描画する。
 * @param p - p5インスタンス
 * @param img - 物体の画像
 */
function screenDisplay(p: p5, img: p5.Image) {
  const a = (4 * p.width) / 10 - objectXSlider.value();
  const b =
    (a * ((4 * p.width) / 10 - focusLengthSlider.value())) /
    (a - ((4 * p.width) / 10 - focusLengthSlider.value()));
  const m = b / a;
  p.fill(255);
  p.noStroke();
  p.text(
    "レンズからの距離:" +
      p.str(
        (
          WORKBENCH_LENGTH_CM *
          (screenXSlider.value() / ((4 * p.width) / 10))
        ).toFixed(1)
      ) +
      " cm",
    screenXSlider.value() + (5 * p.width) / 10,
    (3 * p.height) / 4 + (1.5 * p.width) / 75
  );
  p.stroke(255);
  if (lensSelect.value() !== "凹レンズ") {
    if (a > (4 * p.width) / 10 - focusLengthSlider.value()) {
      blurValue = p.map(
        p.abs(b - screenXSlider.value()),
        screenXSlider.value(),
        0,
        10,
        0
      );
      if (p.abs(blurValue) > 10) {
        blurValue = 10;
      }
      // beginDraw() and endDraw() is not supportet in p5.js, and or often not needed;
      pg.background(0);
      pg.push();
      pg.translate(screenHeight / 2 - (img.width * m) / 2, 0);
      pg.scale(-1, -1);
      if (lensSelect.value() === "半分の凸レンズ") {
        pg.tint(255, TINT_ALPHA_NORMAL);
      }
      if (lensSelect.value() === "縞々のスリットの凸レンズ") {
        pg.tint(255, TINT_ALPHA_DIM);
        if (
          state.candleImg &&
          (p.height / 2 + img.height * m <
            p.height / 2 + state.candleImg.height - lensHeight / 12 ||
            p.height / 2 + img.height * m >
              p.height / 2 + state.candleImg.height + lensHeight / 12)
        ) {
          pg.tint(255, TINT_ALPHA_NORMAL);
        }
      }
      pg.image(
        img,
        -img.width * m,
        -img.height * m,
        img.width * m,
        img.height * m
      );
      pg.tint(255, 255);
      pg.pop();
      pg.filter(p.BLUR, p.abs(blurValue));
      // beginDraw() and endDraw() is not supportet in p5.js, and or often not needed;
      p.image(
        pg,
        screenXSlider.value() +
          p.width / 2 -
          screenHeight / 2 +
          screenWidth / 2,
        p.height / 2 - screenHeight - 10
      );
      p.noFill();
      p.stroke(...SCREEN_INDICATOR_COLOR);
      p.rect(
        screenXSlider.value() +
          p.width / 2 -
          screenHeight / 2 +
          screenWidth / 2,
        p.height / 2 - (3 * screenHeight) / 2 - 10,
        screenHeight,
        screenHeight
      );
      p.stroke(255);
      dashedLine(
        p,
        screenXSlider.value() +
          p.width / 2 -
          screenHeight / 2 +
          screenWidth / 2,
        p.height / 2 - screenHeight - 10,
        screenXSlider.value() +
          p.width / 2 +
          screenHeight / 2 +
          screenWidth / 2,
        p.height / 2 - screenHeight - 10
      );
      p.fill(255, 150);
      p.rect(
        screenXSlider.value() + p.width / 2,
        p.height / 2 - screenHeight / 2,
        screenWidth,
        screenHeight
      );
      p.stroke(...SCREEN_INDICATOR_COLOR);
      p.line(
        screenXSlider.value() + p.width / 2,
        p.height / 2 - screenHeight / 2,
        screenXSlider.value() + p.width / 2,
        p.height / 2 + screenHeight / 2
      );
      p.stroke(255);
      p.line(
        screenXSlider.value() + p.width / 2,
        p.height / 2 + lensHeight / 2,
        screenXSlider.value() + p.width / 2,
        (3 * p.height) / 4
      );
      p.fill(100);
      p.rect(
        screenXSlider.value() + p.width / 2 - MOUNT_WIDTH / 2,
        (3 * p.height) / 4 - MOUNT_HEIGHT,
        MOUNT_WIDTH,
        MOUNT_HEIGHT
      );
      p.strokeWeight(1);
      p.fill(255);
      for (let i = 0; i <= screenHeight / 2 / (p.height / (4 * 20)); i++) {
        if (i % 5 === 0) {
          p.stroke(255, 255);
          p.line(
            screenXSlider.value() +
              p.width / 2 -
              screenHeight / 2 +
              screenWidth / 2,
            p.height / 2 - screenHeight + (p.height / (4 * 20)) * i - 10,
            screenXSlider.value() +
              p.width / 2 +
              screenHeight / 2 +
              screenWidth / 2 +
              7,
            p.height / 2 - screenHeight + +(p.height / (4 * 20)) * i - 10
          );
          p.stroke(...SCREEN_TICK_COLOR);
          p.line(
            screenXSlider.value() +
              p.width / 2 -
              screenHeight / 2 +
              screenWidth / 2,
            p.height / 2 - screenHeight + (p.height / (4 * 20)) * i - 10,
            screenXSlider.value() +
              p.width / 2 +
              screenHeight / 2 +
              screenWidth / 2,
            p.height / 2 - screenHeight + (p.height / (4 * 20)) * i - 10
          );
          p.text(
            i / 5,
            // スライダー最大値でも目盛りラベルがcanvas右端をはみ出さないよう、
            // 右端からの余白(p.width/70)を狭くしている
            screenXSlider.value() +
              p.width / 2 +
              screenHeight / 2 +
              screenWidth / 2 +
              p.width / 70,
            p.height / 2 - screenHeight + (p.height / (4 * 20)) * i - 10
          );
        }
        p.stroke(...SCREEN_TICK_COLOR);
        p.line(
          screenXSlider.value() +
            p.width / 2 -
            screenHeight / 2 +
            screenWidth / 2,
          p.height / 2 - screenHeight + (p.height / (4 * 20)) * i - 10,
          screenXSlider.value() +
            p.width / 2 +
            screenHeight / 2 +
            screenWidth / 2,
          p.height / 2 - screenHeight + (p.height / (4 * 20)) * i - 10
        );
      }
      p.strokeWeight(3);
      p.stroke(...OBJECT_COLOR);
      p.noFill();
      p.rect(
        screenXSlider.value() + p.width / 2 + screenWidth / 2 - img.width / 2,
        p.height / 2 - screenHeight - 10,
        img.width,
        img.height
      );
      p.stroke(255, 255);
    }
  }
}

/**
 * 焦点の位置のラベルと焦点距離を描画する。
 * @param p - p5インスタンス
 * @param img - 物体の画像（本関数では使用しない）
 */
function focusDraw(p: p5, img: p5.Image) {
  p.tint(255, 255);
  p.fill(255, 255);
  p.noStroke();
  p.text(
    "focus",
    p.width / 2 - ((4 * p.width) / 10 - focusLengthSlider.value()),
    p.height / 2 + p.width / 50 + (1.5 * p.width) / 75
  );
  p.text(
    "焦点距離:" +
      p.str(
        p
          .map(
            (4 * p.width) / 10 - focusLengthSlider.value(),
            (4 * p.width) / 10,
            0,
            WORKBENCH_LENGTH_CM,
            0
          )
          .toFixed(1)
      ) +
      " cm",
    p.width / 2 - ((4 * p.width) / 10 - focusLengthSlider.value()),
    (6 * p.height) / 10 + (1.5 * p.width) / 75
  );
  p.stroke(255);
}
