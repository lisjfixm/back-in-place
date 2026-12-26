import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Level, Pack } from '../types';
import type { ProgressState } from '../state/save.types';
import {
  isLevelUnlocked,
  isPackUnlocked,
  packProgress,
  hasProgress,
  nextLevelOf,
} from '../utils/access';

function makeLevel(id: string, index: number, packId = 'pack-study'): Level {
  return {
    id,
    packId,
    index,
    title: { zh: id, en: id },
    difficulty: 1,
    scene: {
      room: { layout: 'r', bounds: { w: 6, d: 4, h: 3 } },
      camera: {
        position: { x: 4, y: 3, z: 5 },
        target: { x: 0, y: 1, z: 0 },
        fov: 45,
        near: 0.1,
        far: 30,
        zoomRange: [4.5, 8],
      },
      lights: { ambient: 0.5, directional: { position: { x: 2, y: 4, z: 2 }, intensity: 1, shadow: true }, shadowMapSize: 1024 },
      background: { kind: 'procedural', id: 'bg', meshId: 'box' },
    },
    slots: [],
    items: [],
    reference: { mode: 'unlimited' },
    hint: { freeHints: 3, levels: [] },
    stars: {
      oneStar: { condition: 'complete' },
      twoStar: { maxWrong: 3, maxHints: 2 },
      threeStar: { maxWrong: 1, maxHints: 1, parSeconds: 120 },
    },
    validation: { mode: 'per-item', tolerance: { position: 0.1, rotation: 3 } },
    meta: { author: 'test' },
  };
}

function makeProgress(records: Record<string, number>): ProgressState {
  return {
    unlockedPacks: [],
    unlockedLevels: [],
    levelRecords: Object.fromEntries(
      Object.entries(records).map(([id, stars]) => [
        id,
        { stars: stars as 0 | 1 | 2 | 3, bestMisses: 0, bestRefViews: 0, bestHints: 0, bestTimeSec: 0, clearedAt: new Date().toISOString() },
      ]),
    ),
  };
}

const levels = [makeLevel('l1', 1), makeLevel('l2', 2), makeLevel('l3', 3)];

test('關卡解鎖：首關預設開放，其餘依線性鎖鏈', () => {
  const empty = makeProgress({});
  assert.equal(isLevelUnlocked(empty, levels[0], levels), true);
  assert.equal(isLevelUnlocked(empty, levels[1], levels), false);
  assert.equal(isLevelUnlocked(empty, levels[2], levels), false);

  const oneStar = makeProgress({ l1: 1 });
  assert.equal(isLevelUnlocked(oneStar, levels[1], levels), true);
  assert.equal(isLevelUnlocked(oneStar, levels[2], levels), false);

  const twoStar = makeProgress({ l1: 3, l2: 2 });
  assert.equal(isLevelUnlocked(twoStar, levels[2], levels), true);
});

test('關卡解鎖：零星不算通關，不解鎖下一關', () => {
  const zero = makeProgress({ l1: 0 });
  assert.equal(isLevelUnlocked(zero, levels[1], levels), false);
});

function makePack(id: string): Pack {
  return {
    id,
    title: { zh: id, en: id },
    description: { zh: '', en: '' },
    introText: { zh: '', en: '' },
    theme: { palette: { background: '#fff', accent: '#000', ink: '#000' }, background: { kind: 'procedural', id: 'bg', meshId: 'box' } },
    levelIds: [],
  };
}

test('主題包解鎖：書房預設開放，其餘需前一包全通關', () => {
  const study = makePack('pack-study');
  const kitchen = makePack('pack-kitchen');
  const entries = [
    { pack: study, levels: [makeLevel('s1', 1), makeLevel('s2', 2)] },
    { pack: kitchen, levels: [] },
  ];
  assert.equal(isPackUnlocked(makeProgress({}), study, entries), true);
  assert.equal(isPackUnlocked(makeProgress({}), kitchen, entries), false);

  const cleared = makeProgress({ s1: 1, s2: 2 });
  assert.equal(isPackUnlocked(cleared, kitchen, entries), true);
});

test('主題包解鎖：前一包為空題庫占位時，後續包維持鎖定', () => {
  const study = makePack('pack-study');
  const kitchen = makePack('pack-kitchen');
  const studio = makePack('pack-studio');
  const entries = [
    { pack: study, levels: [makeLevel('s1', 1)] },
    { pack: kitchen, levels: [] },
    { pack: studio, levels: [] },
  ];
  const clearedStudy = makeProgress({ s1: 1 });
  // 前一包廚房尚無關卡，工作室不得因空陣列 every 而誤解鎖
  assert.equal(isPackUnlocked(clearedStudy, studio, entries), false);
});

test('包進度統計：通關關數與持有星星', () => {
  const info = packProgress(makeProgress({ l1: 2, l3: 3 }), levels);
  assert.equal(info.cleared, 2);
  assert.equal(info.total, 3);
  assert.equal(info.stars, 5);
  assert.equal(info.maxStars, 9);
});

test('hasProgress：有紀錄或解鎖關才算有進度', () => {
  assert.equal(hasProgress(makeProgress({})), false);
  assert.equal(hasProgress(makeProgress({ l1: 1 })), true);
});

test('nextLevelOf：回傳線性下一關，末關回傳 null', () => {
  assert.equal(nextLevelOf(levels[0], levels)?.id, 'l2');
  assert.equal(nextLevelOf(levels[2], levels), null);
});
