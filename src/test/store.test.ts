import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useGameStore } from '../state/useGameStore';
import { defaultSaveData } from '../state/save.types';
import type { Level } from '../types';

function makeLevel(): Level {
  return {
    id: 'test-l1',
    packId: 'pack-study',
    index: 1,
    title: { zh: '測試關', en: 'Test' },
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
    slots: [{ id: 'slot-1', position: { x: 0, y: 0.8, z: 0 }, normal: { x: 0, y: 1, z: 0 }, accept: {}, snapRadius: 0.1 }],
    items: [
      {
        id: 'item-1',
        name: { zh: '測試件', en: 'Item' },
        category: 'book',
        asset: { kind: 'procedural', id: 'a', meshId: 'box' },
        tags: ['book'],
        mechanism: ['drag'],
        home: { position: { x: 0, y: 0.8, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: false },
        scrambled: { position: { x: 0.3, y: 0.02, z: 0.3 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: false },
        rotatable: false,
        flippable: false,
        stateful: false,
        interactable: true,
      },
    ],
    reference: { mode: 'unlimited' },
    hint: { freeHints: 3, levels: [] },
    stars: {
      oneStar: { condition: 'complete' },
      twoStar: { maxWrong: 9, maxHints: 9 },
      threeStar: { maxWrong: 9, maxHints: 9, parSeconds: 999 },
    },
    validation: { mode: 'per-item', tolerance: { position: 0.1, rotation: 3 } },
    meta: { author: 'test' },
  };
}

function resetStore() {
  useGameStore.getState().actions.hydrate(defaultSaveData());
  useGameStore.setState({ scene: { ...useGameStore.getState().scene, levelRef: null, runtimeItems: [] } });
}

test('completeLevel：寫入關卡紀錄、累加統計、清空草稿並生成相簿條目', () => {
  resetStore();
  const actions = useGameStore.getState().actions;
  const level = makeLevel();
  actions.loadLevel(level);
  actions.markMiss();
  actions.noteReferenceView();
  actions.addHint('item-1', 'glow');

  const result = actions.completeLevel();
  assert.ok(result);
  assert.equal(result.levelId, 'test-l1');
  assert.equal(result.stars, 3);

  const state = useGameStore.getState();
  const record = state.progress.levelRecords['test-l1'];
  assert.ok(record);
  assert.equal(record.bestMisses, 1);
  assert.equal(record.bestRefViews, 1);
  assert.equal(record.bestHints, 1);
  assert.equal(state.stats.totalClears, 1);
  assert.equal(state.draft.levelId, null);
  assert.ok(state.collection.album['test-l1']);
  assert.equal(state.scene.phase, 'solved');
  assert.ok(state.ui.result);
});

test('Undo：推入歷史後可撤回，無歷史時拒絕', () => {
  resetStore();
  const actions = useGameStore.getState().actions;
  const level = makeLevel();
  actions.loadLevel(level);
  assert.equal(actions.canUndo(), false);
  actions.pushHistory();
  assert.equal(actions.canUndo(), true);
  assert.equal(actions.undo(), true);
  assert.equal(actions.canUndo(), false);
});

test('resetSettings：還原全部預設值', () => {
  resetStore();
  const actions = useGameStore.getState().actions;
  actions.updateSettings({ sfxMute: true, particles: false, hintIdleSec: 30 });
  actions.resetSettings();
  const settings = useGameStore.getState().settings;
  assert.equal(settings.sfxMute, false);
  assert.equal(settings.particles, true);
  assert.equal(settings.hintIdleSec, 60);
});
