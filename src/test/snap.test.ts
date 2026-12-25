import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveSnap } from '../modules/SnapResolver';
import { makeItem } from './fixtures';

const slots = [
  {
    id: 'slot-1',
    position: { x: 0, y: 0.88, z: -1.2 },
    normal: { x: 0, y: 1, z: 0 },
    accept: { itemTags: ['book'], maxItems: 1 },
    snapRadius: 0.1,
  },
  {
    id: 'slot-2',
    position: { x: 1.5, y: 0.88, z: -1.2 },
    normal: { x: 0, y: 1, z: 0 },
    accept: { itemTags: ['stationery'], maxItems: 1 },
    snapRadius: 0.1,
  },
];

describe('吸附判定', () => {
  it('命中可容納且在吸附球內的槽位', () => {
    const item = makeItem({ tags: ['book'] });
    const result = resolveSnap(item, { x: 0.02, y: 0.88, z: -1.2 }, slots, 0.1);
    assert.equal(result.reason, 'accepted');
    assert.equal(result.slot?.id, 'slot-1');
  });

  it('標籤不匹配時回傳 not-accepted', () => {
    const item = makeItem({ tags: ['decor'] });
    const result = resolveSnap(item, { x: 0.02, y: 0.88, z: -1.2 }, slots, 0.1);
    assert.equal(result.reason, 'not-accepted');
    assert.equal(result.slot, null);
  });

  it('超出吸附半徑時回傳 out-of-radius', () => {
    const item = makeItem({ tags: ['book'] });
    const result = resolveSnap(item, { x: 0.5, y: 0.88, z: -1.2 }, slots, 0.1);
    assert.equal(result.reason, 'out-of-radius');
  });
});
