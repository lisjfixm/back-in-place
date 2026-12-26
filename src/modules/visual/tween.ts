import * as THREE from 'three';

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
  }

  /** 逐幀推進；reduceMotion 開啟時直接套用最終值，不做晃動與呼吸 */
  update(dt: number, reduceMotion: boolean): void {
    this.tracked.forEach((entry) => {
      if (reduceMotion) {
        entry.current = cloneTarget(entry.target);
        entry.elapsed = entry.duration;
        return;
      }
      if (entry.duration <= 0) {
        entry.current = cloneTarget(entry.target);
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
