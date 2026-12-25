import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateStars } from '../modules/StarEvaluator';
import type { StarCriteria } from '../types';

const criteria: StarCriteria = {
  oneStar: { condition: 'complete' },
  twoStar: { maxWrong: 3, maxHints: 2 },
  threeStar: { maxWrong: 1, maxHints: 1, maxReferenceViews: 3, parSeconds: 120 },
};

describe('星評門檻', () => {
  it('全數達標給三星', () => {
    const result = evaluateStars(criteria, { misses: 1, refViews: 2, hints: 1, elapsedSec: 90 });
    assert.equal(result.stars, 3);
    assert.ok(result.threeStarOk);
  });

  it('超出容錯或提示僅達二星', () => {
    const result = evaluateStars(criteria, { misses: 2, refViews: 0, hints: 1, elapsedSec: 90 });
    assert.equal(result.stars, 2);
    assert.ok(!result.threeStarOk);
  });

  it('時間超過門檻不給三星', () => {
    const result = evaluateStars(criteria, { misses: 0, refViews: 0, hints: 0, elapsedSec: 150 });
    assert.ok(!result.threeStarOk);
    assert.equal(result.stars, 2);
  });

  it('記憶關 skipReferenceViewGate 略過參考圖用量門檻', () => {
    const memory: StarCriteria = {
      ...criteria,
      memory: { zeroHints: true, skipReferenceViewGate: true },
    };
    const result = evaluateStars(memory, { misses: 0, refViews: 9, hints: 0, elapsedSec: 60 });
    assert.ok(result.threeStarOk);
  });
});
