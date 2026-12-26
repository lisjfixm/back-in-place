import type { Euler, Item, RotationAxis, SizeTier, Vec3 } from '../types';
import {
  FREE_ANGLE_TOLERANCE,
  POSITION_TOLERANCE,
  SNAP_ANGLES,
  TOUCH_TOLERANCE_MULTIPLIER,
} from './constants';

/**
 * 歸位容差判定（純函式，對齊 GDD 4.5／12.4）。位置、角度、翻轉、開合狀態分開判定。
 */

export function distance3(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** 角度差，正規化到 [-180, 180] 度 */
export function angleDiffDeg(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/** 取最接近的步進角度 */
export function nearestSnapAngle(angle: number): number {
  let best: number = SNAP_ANGLES[0];
  let bestDiff = Infinity;
  for (const candidate of SNAP_ANGLES) {
    const diff = Math.abs(angleDiffDeg(angle, candidate));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = candidate;
    }
  }
  return best;
}

export type PositionCheck = { ok: boolean; distance: number; tolerance: number };

export function checkPosition(
  home: Vec3,
  current: Vec3,
  tier: SizeTier | undefined,
  toleranceOverride?: number,
  isTouch = false,
): PositionCheck {
  const base = toleranceOverride ?? POSITION_TOLERANCE[tier ?? 'M'];
  const tolerance = base * (isTouch ? TOUCH_TOLERANCE_MULTIPLIER : 1);
  const distance = distance3(home, current);
  return { ok: distance <= tolerance, distance, tolerance };
}

export type RotationCheck = { ok: boolean; diff: number; tolerance: number; snapped: boolean };

/**
 * 軸向感知的旋轉判定：只比對指定軸 home／current 的角度差，其餘兩軸不參與判定。
 * 步進件（rotationSnap 存在）維持只認 SNAP_ANGLES 合法步進；軸向省略預設 yaw。
 */
export function checkRotation(
  home: Euler,
  current: Euler,
  rotationSnap: number | undefined,
  angleTol: number,
  axis: RotationAxis = 'yaw',
): RotationCheck {
  const homeVal = home[axis];
  const target = rotationSnap !== undefined ? nearestSnapAngle(homeVal) : homeVal;
  const diff = Math.abs(angleDiffDeg(current[axis], target));
  const tolerance = rotationSnap !== undefined ? FREE_ANGLE_TOLERANCE : angleTol;
  return { ok: diff <= tolerance, diff, tolerance, snapped: rotationSnap !== undefined };
}

export type ItemEvaluation = {
  itemId: string;
  positionOk: boolean;
  rotationOk: boolean;
  flipOk: boolean;
  stateOk: boolean;
  overall: boolean;
  reasons: string[];
};

export type EvaluationTolerance = {
  position: number;
  rotation: number;
  flip: boolean;
  state: boolean;
};

/**
 * 逐件比對目前狀態與 home 正解。干擾物不應進入此判定。
 */
export function evaluateItem(
  item: Item,
  current: { position: Vec3; rotation: Euler; flip?: boolean; state?: string },
  tolerance: EvaluationTolerance,
  isTouch = false,
): ItemEvaluation {
  const reasons: string[] = [];
  const tier = item.size?.tier;

  const position = checkPosition(item.home.position, current.position, tier, item.validation?.snapRadius, isTouch);
  if (!position.ok) reasons.push(`位置偏差 ${position.distance.toFixed(2)} m`);

  const rotation = checkRotation(
    item.home.rotation,
    current.rotation,
    item.rotationSnap,
    tolerance.rotation,
    item.rotationAxis ?? 'yaw',
  );
  if (!rotation.ok) reasons.push(`角度偏差 ${rotation.diff.toFixed(1)}°`);

  const flipOk = tolerance.flip ? (current.flip ?? false) === (item.home.flip ?? false) : true;
  if (!flipOk) reasons.push('翻轉方向不符');

  const stateOk = tolerance.state
    ? (current.state ?? null) === (item.home.state ?? null)
    : true;
  if (!stateOk) reasons.push('開合狀態不符');

  return {
    itemId: item.id,
    positionOk: position.ok,
    rotationOk: rotation.ok,
    flipOk,
    stateOk,
    overall: position.ok && rotation.ok && flipOk && stateOk,
    reasons,
  };
}

/** 關卡整體判定：全部可互動且非干擾物的物件皆歸位 */
export function evaluateLevel(
  items: Item[],
  current: Record<string, { position: Vec3; rotation: Euler; flip?: boolean; state?: string }>,
  tolerance: EvaluationTolerance,
  isTouch = false,
): { results: ItemEvaluation[]; cleared: boolean } {
  const results = items
    .filter((item) => item.interactable && !item.distractor?.isDistractor)
    .map((item) => evaluateItem(item, current[item.id] ?? item.scrambled, tolerance, isTouch));
  return { results, cleared: results.length > 0 && results.every((r) => r.overall) };
}
