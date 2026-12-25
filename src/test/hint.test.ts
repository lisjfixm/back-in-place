import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HintSystem, revealToStage } from '../modules/HintSystem';
import type { HintConfig } from '../types';

const config: HintConfig = {
  freeHints: 2,
  levels: [
    { wrongStreak: 2, reveal: 'glow' },
    { idleSeconds: 60, reveal: 'slot-outline' },
    { wrongStreak: 5, reveal: 'local-snapshot' },
  ],
};

test('雙軌觸發：連續答錯或閒置達門檻給對應階段', () => {
  const system = new HintSystem(config);
  assert.equal(system.evaluateTrigger(1, 0), null);
  const byWrong = system.evaluateTrigger(2, 0);
  assert.equal(byWrong?.stage, 'glow');
  const byIdle = system.evaluateTrigger(0, 60);
  assert.equal(byIdle?.stage, 'outline');
  const byHigh = system.evaluateTrigger(5, 0);
  assert.equal(byHigh?.stage, 'thumbnail');
});

test('主動提示：次數遞減，用盡拒絕', () => {
  const system = new HintSystem(config);
  assert.equal(system.remaining, 2);
  assert.equal(system.requestHint()?.stage, 'glow');
  assert.equal(system.remaining, 1);
  assert.equal(system.requestHint()?.stage, 'glow');
  assert.equal(system.remaining, 0);
  assert.equal(system.requestHint(), null);
});

test('reveal 對應三階段', () => {
  assert.equal(revealToStage('glow'), 'glow');
  assert.equal(revealToStage('shake'), 'glow');
  assert.equal(revealToStage('slot-outline'), 'outline');
  assert.equal(revealToStage('local-snapshot'), 'thumbnail');
});
