import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useGameStore } from '../state/useGameStore';
import { defaultSaveData } from '../state/save.types';
import { SIDEBAR_CAPACITY } from '../modules/InventoryController';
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

function makeLevelWithIds(ids: string[]): Level {
  const base = makeLevel();
  return {
    ...base,
    id: 'test-level-multi',
    items: ids.map((id) => ({ ...base.items[0], id, tags: ['book'] })),
  };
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

test('暫存欄：放入後標記格位，取回清除旗標並還原 scrambled 姿態', () => {
  resetStore();
 const actions = useGameStore.getState().actions;
  actions.loadLevel(makeLevel());
  assert.equal(actions.putToSidebar('item-1'), true);

  let item = useGameStore.getState().scene.runtimeItems.find((it) => it.id === 'item-1');
  assert.ok(item);
  assert.equal(item.inSidebar, true);
  assert.equal(item.sidebarSlot, 0);

  actions.takeFromSidebar('item-1');
  item = useGameStore.getState().scene.runtimeItems.find((it) => it.id === 'item-1');
  assert.ok(item);
  assert.equal(item.inSidebar, false);
  assert.equal(item.sidebarSlot, undefined);
  assert.deepEqual(item.state.position, { x: 0.3, y: 0.02, z: 0.3 });
});

test('暫存欄：格位取回後釋放，可被新物件重用', () => {
  resetStore();
  const actions = useGameStore.getState().actions;
  actions.loadLevel(makeLevelWithIds(['a', 'b']));
  assert.equal(actions.putToSidebar('a'), true);
  assert.equal(actions.putToSidebar('b'), true);
  actions.takeFromSidebar('a');
  assert.equal(actions.putToSidebar('b'), true); // 已在欄中不重複分配
  actions.loadLevel(makeLevelWithIds(['a', 'b', 'c']));
  assert.equal(actions.putToSidebar('a'), true);
  assert.equal(actions.putToSidebar('b'), true);
  actions.takeFromSidebar('a');
  assert.equal(actions.putToSidebar('c'), true);
  const c = useGameStore.getState().scene.runtimeItems.find((it) => it.id === 'c');
  assert.equal(c?.sidebarSlot, 0);
});

test('暫存欄：滿格時拒絕放入，狀態不變更', () => {
  resetStore();
  const actions = useGameStore.getState().actions;
  const ids = Array.from({ length: SIDEBAR_CAPACITY + 1 }, (_, i) => `x${i}`);
  actions.loadLevel(makeLevelWithIds(ids));
  for (let i = 0; i < SIDEBAR_CAPACITY; i += 1) {
    assert.equal(actions.putToSidebar(`x${i}`), true);
  }
  assert.equal(actions.putToSidebar(`x${SIDEBAR_CAPACITY}`), false);
  const overflow = useGameStore.getState().scene.runtimeItems.find((it) => it.id === `x${SIDEBAR_CAPACITY}`);
  assert.equal(overflow?.inSidebar, false);
});

test('草稿：saveDraft 寫入暫存欄旗標，loadDraft 還原到執行期物件', () => {
  resetStore();
  const actions = useGameStore.getState().actions;
  actions.loadLevel(makeLevel());
  actions.putToSidebar('item-1');

  const draft = actions.saveDraft();
  const entry = draft.items.find((d) => d.itemId === 'item-1');
  assert.ok(entry);
  assert.equal(entry.inSidebar, true);
  assert.equal(entry.sidebarSlot, 0);

  actions.loadDraft(draft);
  const item = useGameStore.getState().scene.runtimeItems.find((it) => it.id === 'item-1');
  assert.ok(item);
  assert.equal(item.inSidebar, true);
  assert.equal(item.sidebarSlot, 0);
});

test('Undo：撤回時還原暫存欄旗標與格位', () => {
  resetStore();
  const actions = useGameStore.getState().actions;
  actions.loadLevel(makeLevel());
  actions.pushHistory();
  actions.putToSidebar('item-1');
  assert.equal(actions.undo(), true);
  const item = useGameStore.getState().scene.runtimeItems.find((it) => it.id === 'item-1');
  assert.ok(item);
  assert.equal(item.inSidebar, false);
  assert.equal(item.sidebarSlot, undefined);
});
