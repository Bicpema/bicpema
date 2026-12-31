import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { state } from "./state.js";
import { CAR } from "./car.js";
import {
  CANVAS_HEIGHT,
  CAR_IMAGE_WIDTH,
  ROAD_AREA_HEIGHT,
  RESPONSIVE_BREAKPOINT,
  GRAPH_TOP_OFFSET,
  GRAPH_BUTTON_TOP_OFFSET,
  DEFAULT_SIMULATION_DURATION,
  CAR_TRAJECTORY_DISTANCE_THRESHOLD
} from "./constants.js";
import { graphButtonFunction, onPlayPause } from "./element-function.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";

/**
 * 画像の初期化を行う。
 */
export function imgInit() {
  state.YELLOW_CAR_IMG!.resize(CAR_IMAGE_WIDTH, 0);
  state.RED_CAR_IMAGE!.resize(CAR_IMAGE_WIDTH, 0);
}

/**
 * リセットボタンが押されたときの処理。
 * @param p - p5インスタンス
 */
function onReset(p: p5) {
  state.isPlaying = true;
  state.playButton!.html(iconLabelHtml("pause-fill", "一時停止"));
  initValue(p);
}

/**
 * DOM要素の動的な生成とイベントリスナーの設定を行う。
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  initModal({
    openSelectors: ".js-settings-modal-open",
    modalSelector: "#simulationSettingModal",
    closeSelectors: ".js-modal-close"
  });

  p.select("#graphButton")!.mousePressed(() => graphButtonFunction());

  const { toggleButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    onToggle: onPlayPause,
    /** リセット処理を実行する。 */
    onReset: () => onReset(p)
  });
  state.playButton = toggleButton;
  // 読み込み直後から再生するため、タグの初期表示を差し替える
  state.playButton?.html(iconLabelHtml("pause-fill", "一時停止"));

  p.select("#yellowCarSpeedInput")!.changed(() => initValue(p));
  p.select("#redCarSpeedInput")!.changed(() => initValue(p));
}

/**
 * 速度の入力欄の値を読み取る。空欄や範囲外の値は1〜20へ補正する。
 * @param input - 入力欄
 * @returns 補正後の速度
 */
function commitSpeed(input: p5.Element) {
  const number = parseFloat(String(input.value()));
  if (number >= 1 && number <= 20) return number;
  const clamped = number > 20 ? 20 : 1;
  input.value(clamped);
  return clamped;
}

/**
 * DOM要素の動的に変化する設定を行う。
 * @param p - p5インスタンス
 */
export function elSetting(p: p5) {
  const GRAPH = p.select("#graph")!;
  const GRAPH_BUTTON_PARENT = p.select("#graphButtonParent")!;

  if (p.width <= RESPONSIVE_BREAKPOINT) {
    GRAPH.position(
      (p.windowWidth - p.width) / 2,
      p.height + GRAPH_TOP_OFFSET
    ).size(p.width, p.width);
    GRAPH_BUTTON_PARENT.position(
      (p.windowWidth - p.width) / 2,
      p.height + p.width + GRAPH_BUTTON_TOP_OFFSET
    );
  } else {
    GRAPH.position(
      p.windowWidth / 2 - p.width / 4,
      p.height + GRAPH_TOP_OFFSET
    ).size(p.width / 2, p.width / 2);
    GRAPH_BUTTON_PARENT.position(
      p.windowWidth / 2 - p.width / 4,
      p.height + p.width / 2 + GRAPH_BUTTON_TOP_OFFSET
    );
  }
}

/**
 * 変数やオブジェクトの初期化を行う。
 * @param p - p5インスタンス
 */
export function initValue(p: p5) {
  const yellowInput = p.select("#yellowCarSpeedInput");
  const redInput = p.select("#redCarSpeedInput");
  if (!yellowInput || !redInput) return;

  const YELLOW_CAR_SPEED = commitSpeed(yellowInput);
  const RED_CAR_SPEED = commitSpeed(redInput);
  const minSpeed = Math.min(YELLOW_CAR_SPEED, RED_CAR_SPEED);
  let carNum = DEFAULT_SIMULATION_DURATION;
  if (
    Math.floor(CAR_TRAJECTORY_DISTANCE_THRESHOLD / minSpeed) >
    DEFAULT_SIMULATION_DURATION
  ) {
    carNum = Math.floor(CAR_TRAJECTORY_DISTANCE_THRESHOLD / minSpeed);
  }

  const yellowCar = new CAR(
    0,
    CANVAS_HEIGHT / 2 - state.YELLOW_CAR_IMG!.height - ROAD_AREA_HEIGHT,
    state.YELLOW_CAR_IMG!,
    YELLOW_CAR_SPEED,
    [],
    []
  );
  const redCar = new CAR(
    0,
    CANVAS_HEIGHT - state.RED_CAR_IMAGE!.height - ROAD_AREA_HEIGHT,
    state.RED_CAR_IMAGE!,
    RED_CAR_SPEED,
    [],
    []
  );

  for (let i = 0; i <= carNum; i++) {
    yellowCar.xarr.push({ x: i, y: yellowCar.speed * i });
    redCar.xarr.push({ x: i, y: redCar.speed * i });
    yellowCar.varr.push({ x: i, y: yellowCar.speed });
    redCar.varr.push({ x: i, y: redCar.speed });
  }

  state.YELLOW_CAR = yellowCar;
  state.RED_CAR = redCar;
}
