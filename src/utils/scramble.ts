import type { Item, Level, RotationAxis, SizeTier } from '../types';
import { POSITION_TOLERANCE } from './constants';
import { angleDiffDeg, distance3 } from './tolerance';

/**
 * 亂局程度審計（資料層）：開局 scrambled 相對 home 的位置距離與角度差不得貼近正解，
 * 避免玩家幾乎無需移動／旋轉即歸位。供離線掃描（scan）與可玩性測試複用。
 */

/** 亂局位置距離下限：吸附容差的 3 倍（公尺），依尺寸分級 */
export const SCRAMBLE_MIN_DISTANCE: Record<SizeTier, number> = {
  S: POSITION_TOLERANCE.S * 3,
  M: POSITION_TOLERANCE.M * 3,
  L: POSITION_TOLERANCE.L * 3,
};

/** 可旋轉件亂局角度下限（度）：允許軸上 home／scrambled 角度差不得小於此值 */
export const SCRAMBLE_MIN_ANGLE_DEG = 10;

export type ScrambleIssueKind = 'position' | 'angle' | 'axis';

export type ScrambleIssue = {
  levelId: string;
  itemId: string;
  kind: ScrambleIssueKind;
  message: string;
};

/** 納入亂局審計的件：可互動且非干擾物（與歸位判定同過濾條件） */
function isAuditable(item: Item): boolean {
  return item.interactable && !item.distractor?.isDistractor;
}

/** home↔scrambled 位置距離（公尺） */
export function scrambleDistance(item: Item): number {
  return distance3(item.home.position, item.scrambled.position);
}

/** 允許軸向上 home↔scrambled 角度差（度，絕對值） */
export function scrambleAxisAngle(item: Item): number {
  const axis: RotationAxis = item.rotationAxis ?? 'yaw';
  return Math.abs(angleDiffDeg(item.scrambled.rotation[axis], item.home.rotation[axis]));
}

/** 單件亂局審計：位置下限、非允許軸一致性、可旋轉件角度下限 */
export function auditItemScramble(level: Level, item: Item): ScrambleIssue[] {
  const issues: ScrambleIssue[] = [];
  if (!isAuditable(item)) return issues;

  const tier = item.size?.tier ?? 'M';
  const minDist = SCRAMBLE_MIN_DISTANCE[tier];
  const dist = scrambleDistance(item);
  if (dist < minDist) {
    issues.push({
      levelId: level.id,
      itemId: item.id,
      kind: 'position',
      message: `位置亂局距離 ${dist.toFixed(2)} m 低於下限 ${minDist.toFixed(2)} m（${tier}）`,
    });
  }

  const axis = item.rotationAxis ?? 'yaw';
  for (const key of ['yaw', 'pitch', 'roll'] as const) {
    if (key === axis) continue;
    if (angleDiffDeg(item.scrambled.rotation[key], item.home.rotation[key]) !== 0) {
      issues.push({
        levelId: level.id,
        itemId: item.id,
        kind: 'axis',
        message: `非允許軸 ${key} home／scrambled 不一致`,
      });
    }
  }

  if (item.rotatable) {
    const angle = scrambleAxisAngle(item);
    if (angle < SCRAMBLE_MIN_ANGLE_DEG) {
      issues.push({
        levelId: level.id,
        itemId: item.id,
        kind: 'angle',
        message: `旋轉軸向角度差 ${angle.toFixed(1)}° 低於下限 ${SCRAMBLE_MIN_ANGLE_DEG}°`,
      });
    }
  }

  return issues;
}

/** 整關亂局審計：回傳全部問題（空陣列＝通過） */
export function auditLevelScramble(level: Level): ScrambleIssue[] {
  return level.items.flatMap((item) => auditItemScramble(level, item));
}
