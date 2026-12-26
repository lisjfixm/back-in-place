import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveSnap, resolvePreviewSlot } from '../modules/SnapResolver';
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
  {
    id: 'slot-3',
    position: { x: 0.25, y: 0.88, z: -1.2 },
    normal: { x: 0, y: 1, z: 0 },
    accept: { itemTags: ['book'], maxItems: 1 },
    snapRadius: 0.2,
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

describe('吸附預覽候選', () => {
  it('唯一最近候選：落在可容納槽內時回傳該槽', () => {
    const item = makeItem({ tags: ['book'] });
    const result = resolvePreviewSlot(item, { x: 0.02, y: 0.88, z: -1.2 }, slots, 0.1);
    assert.equal(result.reason, 'accepted');
    assert.equal(result.slot?.id, 'slot-1');
  });

  it('標籤不符時回傳 not-accepted', () => {
    const item = makeItem({ tags: ['decor'] });
    const result = resolvePreviewSlot(item, { x: 0.02, y: 0.88, z: -1.2 }, slots, 0.1);
    assert.equal(result.reason, 'not-accepted');
    assert.equal(result.slot, null);
  });

  it('超出半徑時回傳 out-of-radius', () => {
    const item = makeItem({ tags: ['book'] });
    const result = resolvePreviewSlot(item, { x: 0.6, y: 0.88, z: -1.2 }, slots, 0.1);
    assert.equal(result.reason, 'out-of-radius');
    assert.equal(result.slot, null);
  });

  it('多候選時只取最近槽，不做模糊匹配', () => {
    const item = makeItem({ tags: ['book'] });
    // x=0.08 同時落在 slot-1（半徑 0.1）與 slot-3（半徑 0.2）內，距離 slot-1 較近
    const result = resolvePreviewSlot(item, { x: 0.08, y: 0.88, z: -1.2 }, slots, 0.1);
    assert.equal(result.reason, 'accepted');
    assert.equal(result.slot?.id, 'slot-1');
  });
});
