import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { registry } from '../data/registry';
import type { Level } from '../types';
import {
  auditItemScramble,
  auditLevelScramble,
  scrambleAxisAngle,
  scrambleDistance,
  SCRAMBLE_MIN_ANGLE_DEG,
  SCRAMBLE_MIN_DISTANCE,
} from '../utils/scramble';
import { makeItem } from './fixtures';

/** 審計函式只讀 level.id，這裡給最小骨架 */
const levelStub = { id: 'test-level' } as Level;

const homePose = { position: { x: 0, y: 0.88, z: -1.2 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: false };

describe('亂局程度審計', () => {
  it('貼近 home 的位置距離低於門檻被標記', () => {
    const item = makeItem({
      size: { tier: 'M', footprint: { w: 0.15, d: 0.04, h: 0.22 } },
      home: homePose,
      scrambled: { position: { x: 0.08, y: 0.88, z: -1.2 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: false },
    });
    assert.ok(scrambleDistance(item) < SCRAMBLE_MIN_DISTANCE.M);
    const issues = auditItemScramble(levelStub, item);
    assert.ok(issues.some((i) => i.kind === 'position'));
  });

  it('明顯拉開的位置通過距離門檻', () => {
    const item = makeItem({
      size: { tier: 'M', footprint: { w: 0.15, d: 0.04, h: 0.22 } },
      home: homePose,
      scrambled: { position: { x: 0.6, y: 0.02, z: 0.8 }, rotation: { yaw: -18, pitch: 0, roll: 0 }, flip: false },
    });
    assert.ok(scrambleDistance(item) >= SCRAMBLE_MIN_DISTANCE.M);
    assert.ok(!auditItemScramble(levelStub, item).some((i) => i.kind === 'position'));
  });

  it('非允許軸上 home／scrambled 不一致被標記', () => {
    const item = makeItem({
      rotationAxis: 'yaw',
      home: homePose,
      scrambled: { position: { x: 0.6, y: 0.02, z: 0.8 }, rotation: { yaw: 12, pitch: 0, roll: 4 }, flip: false },
    });
    const issues = auditItemScramble(levelStub, item);
    assert.ok(issues.some((i) => i.kind === 'axis' && i.message.includes('roll')));
  });

  it('可旋轉件：角度差低於門檻被標記，達門檻則通過', () => {
    const small = makeItem({
      rotatable: true,
      rotationAxis: 'roll',
      home: homePose,
      scrambled: { position: { x: 0.6, y: 0.02, z: 0.8 }, rotation: { yaw: 0, pitch: 0, roll: 5 }, flip: false },
    });
    assert.ok(scrambleAxisAngle(small) < SCRAMBLE_MIN_ANGLE_DEG);
    assert.ok(auditItemScramble(levelStub, small).some((i) => i.kind === 'angle'));

    const ok = makeItem({
      rotatable: true,
      rotationAxis: 'roll',
      home: homePose,
      scrambled: { position: { x: 0.6, y: 0.02, z: 0.8 }, rotation: { yaw: 0, pitch: 0, roll: 12 }, flip: false },
    });
    assert.ok(scrambleAxisAngle(ok) >= SCRAMBLE_MIN_ANGLE_DEG);
    assert.ok(!auditItemScramble(levelStub, ok).some((i) => i.kind === 'angle'));
  });

  it('干擾物與固定件不納入亂局審計', () => {
    const fixed = makeItem({ interactable: false, home: homePose, scrambled: homePose });
    assert.deepEqual(auditItemScramble(levelStub, fixed), []);
    const distractor = makeItem({ distractor: { isDistractor: true }, home: homePose, scrambled: homePose });
    assert.deepEqual(auditItemScramble(levelStub, distractor), []);
  });

  it('書房題庫全部通過亂局審計', () => {
    for (const entry of registry) {
      for (const level of entry.levels) {
        assert.deepEqual(auditLevelScramble(level), [], `${level.id} 不應有亂局問題`);
      }
    }
  });
});
