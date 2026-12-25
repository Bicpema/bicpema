// rapier-pendulum.tsは、rapier2dによる単振り子の物理計算を行うファイルです。

import type RAPIER from "@dimforge/rapier2d-compat";

type Rapier2D = typeof RAPIER;

/** 1ステップあたりの時間(s) */
export const TIME_STEP = 1 / 60;
/** 1ステップあたりのソルバー反復（サブステップ）数。エネルギー誤差の抑制に使う */
const SUBSTEPS = 8;
/** おもりの質量(kg)。単振り子の運動は質量に依存しない */
const BALL_MASS = 1;
/** おもりの衝突判定用の半径(m)。ジョイントのみで拘束するため運動には影響しない */
const BALL_COLLIDER_RADIUS = 0.005;

/**
 * rapier2dのロープジョイントで支点につないだ単振り子（紐は伸びず、たるみは許す）。
 * 座標系はy軸下向きで、支点を原点とする（長さの単位はメートル）。
 */
export class RapierPendulum {
  private world: RAPIER.World;
  private ball: RAPIER.RigidBody;
  private lengthM: number;

  /**
   * @param rapier - 初期化済みのrapier2dモジュール
   * @param lengthM - 振り子の長さ(m)
   * @param theta0Rad - 初期の振れ角(ラジアン)。鉛直下向きからの角度
   * @param gravity - 重力加速度(m/s^2)
   */
  constructor(
    rapier: Rapier2D,
    lengthM: number,
    theta0Rad: number,
    gravity: number
  ) {
    this.lengthM = lengthM;
    this.world = new rapier.World({ x: 0, y: gravity });
    this.world.timestep = TIME_STEP / SUBSTEPS;

    const pivot = this.world.createRigidBody(rapier.RigidBodyDesc.fixed());
    this.ball = this.world.createRigidBody(
      rapier.RigidBodyDesc.dynamic()
        .setTranslation(
          lengthM * Math.sin(theta0Rad),
          lengthM * Math.cos(theta0Rad)
        )
        // 折り返し点で速度が0付近になるとスリープして止まってしまうため無効にする
        .setCanSleep(false)
    );
    this.world.createCollider(
      rapier.ColliderDesc.ball(BALL_COLLIDER_RADIUS).setMass(BALL_MASS),
      this.ball
    );
    // ロープジョイント: 支点とおもりの中心の距離を紐の長さ以下に保つ（たるみを許す）
    this.world.createImpulseJoint(
      rapier.JointData.rope(lengthM, { x: 0, y: 0 }, { x: 0, y: 0 }),
      pivot,
      this.ball,
      true
    );
  }

  /**
   * おもりを指定した振れ角の位置へ移動し、速度を0にする。
   * @param theta - 鉛直下向きからの角度(ラジアン)。右向きが正
   */
  setAngle(theta: number) {
    this.setPosition(
      this.lengthM * Math.sin(theta),
      this.lengthM * Math.cos(theta)
    );
  }

  /** TIME_STEP 分だけ物理演算を進める。 */
  step() {
    for (let i = 0; i < SUBSTEPS; i++) this.world.step();
  }

  /**
   * おもりの中心の位置を返す。
   * @returns 支点を原点とする座標(m)。x軸は右向き、y軸は下向きが正
   */
  get position() {
    return this.ball.translation();
  }

  /**
   * おもりを指定した位置へ移動し、速度を0にする。
   * 支点からの距離が紐の長さを超える場合は、紐が張る位置へ補正する。紐の長さ未満ならたるむ。
   * @param x - 支点を原点とするx座標(m)
   * @param y - 支点を原点とするy座標(m)
   */
  setPosition(x: number, y: number) {
    const distance = Math.hypot(x, y);
    const k = distance > this.lengthM ? this.lengthM / distance : 1;
    this.ball.setTranslation({ x: x * k, y: y * k }, true);
    this.ball.setLinvel({ x: 0, y: 0 }, true);
    this.ball.setAngvel(0, true);
  }

  /**
   * 現在の振れ角を返す。
   * @returns 鉛直下向きからの角度(ラジアン)。右向きが正
   */
  get angle() {
    const { x, y } = this.ball.translation();
    return Math.atan2(x, y);
  }

  /** 物理世界を破棄してWASM側のメモリを解放する。 */
  dispose() {
    this.world.free();
  }
}
