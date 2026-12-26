import * as THREE from 'three';
import type { Euler, Vec3 } from '../../types';

/**
 * rAF 補間狀態機（GDD 6.5／13.5）。
 * 每個受追蹤物件保留 position／rotation／scale 的目前值與目標值，
 * update(dt) 逐幀按指定緩動曲線補間；拖拽座標走 linear 即時跟隨。
 */

export type MotionState = 'idle' | 'hover' | 'press' | 'drag' | 'snap' | 'locked' | 'bounce';

export type Easing = 'linear' | 'easeOut' | 'easeInOut';

export type MotionTarget = {
  position: { x: number; y: number; z: number };
  rotation: { yaw: number; pitch: number; roll: number };
  scale: number;
};

/** 補間常數（GDD 6.5 時長與縮放規格） */
export const MOTION = {
  hoverScale: 1.06,
  hoverLift: 0.03,
  hoverDuration: 0.12,
  pressScale: 0.98,
  pressDuration: 0.06,
  dragScale: 1.1,
  dragLift: 0.15,
  snapScale: 1.08,
  lockedScale: 1.0,
  lockedDuration: 0.22,
  bounceDuration: 0.18,
  /** bounce 軌道前段位置抖動振幅（公尺，GDD 6.5 短震動 ±0.03m，隨軌道遞減） */
  bounceShake: 0.03,
  /** bounce 錯誤紅邊閃現窗口（秒，GDD 6.5 約 200ms 內收束） */
  bounceFlash: 0.2,
  /** 狀態件面板補間時長（秒，GDD 6.5 區間 120–180ms，取 150ms） */
  panelDuration: 0.15,
  /** reduceMotion 開啟時的壓縮縮放 */
  reducedHoverScale: 1.04,
  reducedDragScale: 1.04,
  reducedPressScale: 0.99,
  /** 提示呼吸週期：600ms × 2 */
  breathPeriod: 1.2,
} as const;

type TrackedMotion = {
  anchor: 'base' | 'center';
  state: MotionState;
  from: MotionTarget;
  current: MotionTarget;
  target: MotionTarget;
  easing: Easing;
  duration: number;
  elapsed: number;
  /** 是否正在 bounce 彈回軌道（抖動疊加用） */
  bouncing: boolean;
};

/** ease-out：快速到位、緩慢收尾 */
export function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/** ease-in-out：兩端平緩、中段加速 */
export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function applyEasing(easing: Easing, t: number): number {
  if (easing === 'easeOut') return easeOut(t);
  if (easing === 'easeInOut') return easeInOut(t);
  return t;
}

function cloneTarget(t: MotionTarget): MotionTarget {
  return {
    position: { ...t.position },
    rotation: { ...t.rotation },
    scale: t.scale,
  };
}

/**
 * 補間控制器：管理所有物件的動畫狀態；切關時 clear 釋放。
 */
export class MotionController {
  private tracked = new Map<string, TrackedMotion>();

  /** 註冊物件並給定初始變換 */
  track(id: string, anchor: 'base' | 'center', initial: MotionTarget): void {
    this.tracked.set(id, {
      anchor,
      state: 'idle',
      from: cloneTarget(initial),
      current: cloneTarget(initial),
      target: cloneTarget(initial),
      easing: 'easeOut',
      duration: MOTION.hoverDuration,
      elapsed: 0,
      bouncing: false,
    });
  }

  has(id: string): boolean {
    return this.tracked.has(id);
  }

  get(id: string): TrackedMotion | undefined {
    return this.tracked.get(id);
  }

  /** 設定新目標與動畫狀態；duration 為 0 時直接套用 */
  push(id: string, target: MotionTarget, opts: { state: MotionState; easing: Easing; duration: number }): void {
    const entry = this.tracked.get(id);
    if (!entry) return;
    entry.from = cloneTarget(entry.current);
    entry.target = cloneTarget(target);
    entry.state = opts.state;
    entry.easing = opts.easing;
    entry.duration = opts.duration;
    entry.elapsed = 0;
    entry.bouncing = false;
  }

  /**
   * 彈回軌道（GDD 6.5 bounce-back）：起點為目前位置，補間回拖拽前座標；
   * 180ms ease-in-out，前段疊加遞減位置抖動。與 locked 軌道各自獨立，
   * 不更動縮放目標。reduceMotion 下由 update 直設最終值。
   */
  playBounce(id: string, restore: { position: Vec3; rotation: Euler }): void {
    const entry = this.tracked.get(id);
    if (!entry) return;
    entry.from = cloneTarget(entry.current);
    entry.target = {
      position: { ...restore.position },
      rotation: { ...restore.rotation },
      scale: entry.target.scale,
    };
    entry.state = 'bounce';
    entry.easing = 'easeInOut';
    entry.duration = MOTION.bounceDuration;
    entry.elapsed = 0;
    entry.bouncing = true;
  }

  /** 該物件是否仍在彈回軌道上 */
  isBouncing(id: string): boolean {
    return this.tracked.get(id)?.bouncing ?? false;
  }

  /** 逐幀推進；reduceMotion 開啟時直接套用最終值，不做晃動與呼吸 */
  update(dt: number, reduceMotion: boolean): void {
    this.tracked.forEach((entry) => {
      if (reduceMotion) {
        entry.current = cloneTarget(entry.target);
        entry.elapsed = entry.duration;
        entry.bouncing = false;
        return;
      }
      if (entry.duration <= 0) {
        entry.current = cloneTarget(entry.target);
        entry.bouncing = false;
        return;
      }
      entry.elapsed += dt;
      const t = Math.min(1, entry.elapsed / entry.duration);
      const k = applyEasing(entry.easing, t);
      const { from, to } = { from: entry.from, to: entry.target };
      entry.current.position.x = THREE.MathUtils.lerp(from.position.x, to.position.x, k);
      entry.current.position.y = THREE.MathUtils.lerp(from.position.y, to.position.y, k);
      entry.current.position.z = THREE.MathUtils.lerp(from.position.z, to.position.z, k);
      entry.current.rotation.yaw = THREE.MathUtils.lerp(from.rotation.yaw, to.rotation.yaw, k);
      entry.current.rotation.pitch = THREE.MathUtils.lerp(from.rotation.pitch, to.rotation.pitch, k);
      entry.current.rotation.roll = THREE.MathUtils.lerp(from.rotation.roll, to.rotation.roll, k);
      entry.current.scale = THREE.MathUtils.lerp(from.scale, to.scale, k);

      // bounce 軌道前段：±0.03m 位置抖動，振幅隨軌道進度遞減至 0
      if (entry.bouncing) {
        const amp = MOTION.bounceShake * (1 - t);
        entry.current.position.x += amp * Math.sin(entry.elapsed * 55);
        entry.current.position.z += amp * Math.cos(entry.elapsed * 47);
        if (t >= 1) entry.bouncing = false;
      }
    });
  }

  /** 逐筆走訪受追蹤物件（渲染器回寫目前變換用） */
  forEach(callback: (id: string, entry: TrackedMotion) => void): void {
    this.tracked.forEach((entry, id) => callback(id, entry));
  }

  remove(id: string): void {
    this.tracked.delete(id);
  }

  clear(): void {
    this.tracked.clear();
  }
}

/**
 * 提示呼吸因子：0–1 正弦循環；reduceMotion 開啟時回固定中間值，取消呼吸。
 */
export function breathFactor(timeSec: number, reduceMotion: boolean): number {
  if (reduceMotion) return 0.5;
  const phase = (timeSec % MOTION.breathPeriod) / MOTION.breathPeriod;
  return 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
}
