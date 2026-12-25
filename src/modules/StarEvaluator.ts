import type { StarCriteria } from '../types';

/**
 * 星評評估（純函式）：四指標 misses／refViews／hints／elapsedSec 對照三階段門檻。
 * 記憶關覆寫：zeroHints 要求零提示；skipReferenceViewGate 略過參考圖用量門檻。
 */

export type RunMetrics = {
  misses: number;
  refViews: number;
  hints: number;
  elapsedSec: number;
};

export type StarResult = {
  stars: 0 | 1 | 2 | 3;
  twoStarOk: boolean;
  threeStarOk: boolean;
  reasons: string[];
};

export function evaluateStars(criteria: StarCriteria, metrics: RunMetrics): StarResult {
  const reasons: string[] = [];
  const two = criteria.twoStar;
  const three = criteria.threeStar;

  const twoStarOk = metrics.misses <= two.maxWrong && metrics.hints <= two.maxHints;
  if (!twoStarOk) reasons.push('未達二星容錯門檻');

  const refGateOk =
    three.maxReferenceViews === undefined ||
    criteria.memory?.skipReferenceViewGate ||
    metrics.refViews <= three.maxReferenceViews;

  const memoryZeroHints = criteria.memory?.zeroHints ? metrics.hints === 0 : true;

  const threeStarOk =
    twoStarOk &&
    metrics.misses <= three.maxWrong &&
    metrics.hints <= three.maxHints &&
    refGateOk &&
    metrics.elapsedSec <= three.parSeconds &&
    memoryZeroHints;

  if (!threeStarOk && twoStarOk) reasons.push('未達三星門檻（容錯／提示／參考圖／時間）');

  const stars: 0 | 1 | 2 | 3 = threeStarOk ? 3 : twoStarOk ? 2 : 1;
  return { stars, twoStarOk, threeStarOk, reasons };
}
