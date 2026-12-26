import { create } from 'zustand';
import type { ItemState, Level, Vec3 } from '../types';
import {
  DEFAULT_SETTINGS,
  defaultCollection,
  defaultDraft,
  defaultProgress,
  defaultStats,
  type CollectionState,
  type DraftState,
  type LevelRecord,
  type ProgressState,
  type Settings,
  type StatsState,
} from './save.types';
import type { GamePhase, RuntimeItem } from './runtime.types';
import { HistoryController } from '../modules/HistoryController';
import { SaveStore } from '../modules/SaveStore';
import { InventoryController } from '../modules/InventoryController';
import { evaluateStars } from '../modules/StarEvaluator';
import { levelsOfPack } from '../data/registry';
import { nextLevelOf } from '../utils/access';
import type { ResultRecord, Screen } from './ui.types';
import type { SaveData } from './save.types';

const history = new HistoryController();
/** 暫存欄格位分配的資料層來源；格位權威以 RuntimeItem.sidebarSlot 為準 */
const inventory = new InventoryController();

/**
 * 全域狀態（zustand，對齊 GDD 13.10）。
 * 切片劃分：scene（執行期場景）、ui（路由與浮層）、progress、settings、stats、collection、draft。
 * 高頻拖拽欄位集中在 scene.runtimeItems；計數／設定／草稿各自獨立訂閱，避免拖拽時全樹重算。
 */

type SceneState = {
  levelId: string | null;
  packId: string | null;
  levelRef: Level | null;
  runtimeItems: RuntimeItem[];
  selectedId: string | null;
  dragId: string | null;
  hoverId: string | null;
  phase: GamePhase;
  misses: number;
  refViews: number;
  hints: number;
  wrongStreak: number;
  elapsedSec: number;
  idleSince: number;
  startedAt: number | null;
  hintTargetId: string | null;
  hintReveal: 'glow' | 'outline' | 'thumbnail' | null;
};

type UiState = {
  screen: Screen;
  selectedPackId: string | null;
  selectedLevelId: string | null;
  paused: boolean;
  result: ResultRecord | null;
  referenceOpen: boolean;
  previousScreen: Screen;
};

type StoreActions = {
  // 路由
  goto: (screen: Screen) => void;
  openPack: (packId: string) => void;
  openLevel: (levelId: string) => void;
  setPaused: (paused: boolean) => void;
  setReferenceOpen: (open: boolean) => void;
  dismissResult: () => void;

  // 場景載入與重置
  loadLevel: (level: Level) => void;
  resetLevel: () => void;
  setPhase: (phase: GamePhase) => void;
  tick: (deltaSec: number) => void;

  // 拾取與拖拽（DragController）
  selectItem: (id: string | null) => void;
  setHover: (id: string | null) => void;
  beginDrag: (id: string) => void;
  moveDrag: (position: Vec3) => void;
  endDrag: () => void;
  pushHistory: () => void;
  undo: () => boolean;
  canUndo: () => boolean;
  rotateItem: (id: string, step: number) => void;
  flipItem: (id: string) => void;
  toggleState: (id: string) => void;
  lockItem: (id: string, slotId: string | null) => void;
  restoreItem: (id: string, state: ItemState) => void;
  markMiss: () => void;
  clearWrongStreak: () => void;

  // 計數（ReferenceViewer／HintSystem）
  noteReferenceView: () => void;
  addHint: (targetId: string | null, reveal: SceneState['hintReveal']) => void;
  clearHint: () => void;
  touchIdle: () => void;

  // 暫存欄
  putToSidebar: (itemId: string) => boolean;
  takeFromSidebar: (itemId: string) => void;

  // 草稿
  loadDraft: (draft: DraftState) => void;
  saveDraft: () => DraftState;

  // 進度與結算
  completeLevel: () => ResultRecord | null;
  recordResult: (result: ResultRecord) => void;

  // 設定與統計
  updateSettings: (patch: Partial<Settings>) => void;
  resetSettings: () => void;
  recordPlacement: () => void;
  recordClear: (stars: number) => void;

  // 草稿存取由 SaveStore 呼叫
  setDraft: (draft: DraftState) => void;
  hydrate: (saved: SaveData) => void;
  persist: () => void;
};

type GameStore = {
  scene: SceneState;
  ui: UiState;
  progress: ProgressState;
  collection: CollectionState;
  draft: DraftState;
  settings: Settings;
  stats: StatsState;
  actions: StoreActions;
};

function emptyScene(): SceneState {
  return {
    levelId: null,
    packId: null,
    levelRef: null,
    runtimeItems: [],
    selectedId: null,
    dragId: null,
    hoverId: null,
    phase: 'intro',
    misses: 0,
    refViews: 0,
    hints: 0,
    wrongStreak: 0,
    elapsedSec: 0,
    idleSince: Date.now(),
    startedAt: null,
    hintTargetId: null,
    hintReveal: null,
  };
}

function emptyUi(previousScreen: Screen = 'menu'): UiState {
  return {
    screen: 'menu',
    selectedPackId: null,
    selectedLevelId: null,
    paused: false,
    result: null,
    referenceOpen: false,
    previousScreen,
  };
}

function buildRuntimeItems(level: Level): RuntimeItem[] {
  return level.items.map((item) => ({
    id: item.id,
    state: { ...item.scrambled, position: { ...item.scrambled.position }, rotation: { ...item.scrambled.rotation } },
    locked: false,
    inSidebar: false,
    distractor: item.distractor?.isDistractor ?? false,
  }));
}

export const useGameStore = create<GameStore>((set, get) => ({
  scene: emptyScene(),
  ui: emptyUi(),
  progress: defaultProgress(),
  collection: defaultCollection(),
  draft: defaultDraft(),
  settings: { ...DEFAULT_SETTINGS },
  stats: defaultStats(),

  actions: {
    goto: (screen) =>
      set((s) => ({ ui: { ...s.ui, screen, previousScreen: s.ui.screen, paused: false, result: null, referenceOpen: false } })),

    openPack: (packId) =>
      set((s) => ({
        ui: { ...s.ui, selectedPackId: packId, screen: 'levels', previousScreen: s.ui.screen },
      })),

    openLevel: (levelId) =>
      set((s) => ({
        ui: { ...s.ui, selectedLevelId: levelId, screen: 'preview', previousScreen: s.ui.screen },
      })),

    setPaused: (paused) => set((s) => ({ ui: { ...s.ui, paused } })),

    setReferenceOpen: (referenceOpen) => set((s) => ({ ui: { ...s.ui, referenceOpen } })),

    dismissResult: () => set((s) => ({ ui: { ...s.ui, result: null } })),

    loadLevel: (level) => {
      history.clear();
      inventory.clear();
      set({
        scene: {
          levelId: level.id,
          packId: level.packId,
          levelRef: level,
          runtimeItems: buildRuntimeItems(level),
          selectedId: null,
          dragId: null,
          hoverId: null,
          phase: 'playing',
          misses: 0,
          refViews: 0,
          hints: 0,
          wrongStreak: 0,
          elapsedSec: 0,
          idleSince: Date.now(),
          startedAt: Date.now(),
          hintTargetId: null,
          hintReveal: null,
        },
      });
    },

    resetLevel: () => {
      const { scene } = get();
      if (!scene.levelRef) return;
      history.clear();
      inventory.clear();
      set({
        scene: {
          levelId: scene.levelRef.id,
          packId: scene.levelRef.packId,
          levelRef: scene.levelRef,
          runtimeItems: buildRuntimeItems(scene.levelRef),
          selectedId: null,
          dragId: null,
          hoverId: null,
          phase: 'playing',
          misses: 0,
          refViews: 0,
          hints: 0,
          wrongStreak: 0,
          elapsedSec: 0,
          idleSince: Date.now(),
          startedAt: Date.now(),
          hintTargetId: null,
          hintReveal: null,
        },
        ui: { ...get().ui, result: null, referenceOpen: false, paused: false },
      });
    },

    setPhase: (phase) => set((s) => ({ scene: { ...s.scene, phase } })),

    tick: (deltaSec) =>
      set((s) => ({ scene: { ...s.scene, elapsedSec: s.scene.elapsedSec + deltaSec } })),

    selectItem: (id) => set((s) => ({ scene: { ...s.scene, selectedId: id } })),

    setHover: (id) => set((s) => ({ scene: { ...s.scene, hoverId: id } })),

    beginDrag: (id) => set((s) => ({ scene: { ...s.scene, dragId: id, selectedId: id } })),

    moveDrag: (position) =>
      set((s) => {
        const dragId = s.scene.dragId;
        if (!dragId) return s;
        return {
          scene: {
            ...s.scene,
            runtimeItems: s.scene.runtimeItems.map((it) =>
              it.id === dragId ? { ...it, state: { ...it.state, position: { ...position } } } : it,
            ),
          },
        };
      }),

    endDrag: () => set((s) => ({ scene: { ...s.scene, dragId: null } })),

    pushHistory: () => {
      const snapshot = get().scene.runtimeItems.map((it) => ({
        itemId: it.id,
        state: { ...it.state },
        locked: it.locked,
        inSidebar: it.inSidebar,
        sidebarSlot: it.sidebarSlot,
      }));
      history.push(snapshot);
    },

    undo: () => {
      const last = history.undo();
      if (!last) return false;
      set((s) => ({
        scene: {
          ...s.scene,
          runtimeItems: s.scene.runtimeItems.map((it) => {
            const snap = last.find((x) => x.itemId === it.id);
            if (!snap) return it;
            const restored = {
              ...it,
              state: { ...snap.state },
              locked: snap.locked,
              inSidebar: snap.inSidebar,
              sidebarSlot: snap.sidebarSlot,
            };
            // 撤回時同步暫存欄控制器格位；優先保留快照原始索引，被佔用才重配備援
            if (snap.inSidebar) {
              const slot = inventory.toSidebar(it.id, snap.sidebarSlot);
              if (slot >= 0) restored.sidebarSlot = slot;
            } else {
              inventory.fromSidebar(it.id);
            }
            return restored;
          }),
        },
      }));
      return true;
    },

    canUndo: () => history.size > 0,

    rotateItem: (id, step) =>
      set((s) => {
        const def = s.scene.levelRef?.items.find((it) => it.id === id);
        const axis = def?.rotationAxis ?? 'yaw';
        return {
          scene: {
            ...s.scene,
            runtimeItems: s.scene.runtimeItems.map((it) => {
              if (it.id !== id) return it;
              const rotation = { ...it.state.rotation, [axis]: it.state.rotation[axis] + step };
              return { ...it, state: { ...it.state, rotation } };
            }),
          },
        };
      }),

    flipItem: (id) =>
      set((s) => ({
        scene: {
          ...s.scene,
          runtimeItems: s.scene.runtimeItems.map((it) =>
            it.id === id ? { ...it, state: { ...it.state, flip: !it.state.flip } } : it,
          ),
        },
      })),

    toggleState: (id) =>
      set((s) => ({
        scene: {
          ...s.scene,
          runtimeItems: s.scene.runtimeItems.map((it) => {
            if (it.id !== id) return it;
            const prev = it.state.state ?? 'closed';
            const next = prev === 'open' ? 'closed' : 'open';
            return { ...it, state: { ...it.state, state: next } };
          }),
        },
      })),

    lockItem: (id, slotId) =>
      set((s) => ({
        scene: {
          ...s.scene,
          runtimeItems: s.scene.runtimeItems.map((it) =>
            it.id === id
              ? { ...it, locked: true, inSidebar: false, sidebarSlot: undefined, state: { ...it.state, slotId: slotId ?? undefined } }
              : it,
          ),
        },
      })),

    restoreItem: (id, state) =>
      set((s) => ({
        scene: {
          ...s.scene,
          runtimeItems: s.scene.runtimeItems.map((it) =>
            it.id === id ? { ...it, state: { ...state } } : it,
          ),
        },
      })),

    markMiss: () =>
      set((s) => ({
        scene: { ...s.scene, misses: s.scene.misses + 1, wrongStreak: s.scene.wrongStreak + 1 },
      })),

    clearWrongStreak: () => set((s) => ({ scene: { ...s.scene, wrongStreak: 0 } })),

    noteReferenceView: () => set((s) => ({ scene: { ...s.scene, refViews: s.scene.refViews + 1 } })),

    addHint: (targetId, reveal) =>
      set((s) => ({
        scene: { ...s.scene, hints: s.scene.hints + 1, hintTargetId: targetId, hintReveal: reveal },
      })),

    clearHint: () => set((s) => ({ scene: { ...s.scene, hintTargetId: null, hintReveal: null } })),

    touchIdle: () => set((s) => ({ scene: { ...s.scene, idleSince: Date.now() } })),

    putToSidebar: (itemId) => {
      const s = get();
      const target = s.scene.runtimeItems.find((it) => it.id === itemId);
      // 找不到物件、歸位件或干擾物不進暫存欄；已在欄中視為成功且不重複分配
      if (!target || target.locked || target.distractor) return false;
      if (target.inSidebar) return true;
      const slot = inventory.toSidebar(itemId);
      if (slot < 0) return false; // 滿格：狀態不變更
      set((prev) => ({
        scene: {
          ...prev.scene,
          runtimeItems: prev.scene.runtimeItems.map((it) =>
            it.id === itemId ? { ...it, inSidebar: true, sidebarSlot: slot } : it,
          ),
        },
      }));
      return true;
    },

    takeFromSidebar: (itemId) => {
      inventory.fromSidebar(itemId);
      set((s) => {
        const def = s.scene.levelRef?.items.find((it) => it.id === itemId);
        return {
          scene: {
            ...s.scene,
            runtimeItems: s.scene.runtimeItems.map((it) => {
              if (it.id !== itemId) return it;
              const restore = def
                ? { ...def.scrambled, position: { ...def.scrambled.position }, rotation: { ...def.scrambled.rotation } }
                : it.state;
              return { ...it, inSidebar: false, sidebarSlot: undefined, state: restore };
            }),
          },
        };
      });
    },

    loadDraft: (draft) => {
      inventory.clear();
      const s = get();
      const matchLevel = s.scene.levelRef !== null && draft.levelId === s.scene.levelRef.id;
      if (!matchLevel) {
        set({ draft });
        return;
      }
      // 還原草稿中的位置/姿態/上鎖與暫存欄旗標；舊草稿缺 sidebarSlot 視為不在欄中
      const runtimeItems = s.scene.runtimeItems.map((it) => {
        const d = draft.items.find((x) => x.itemId === it.id);
        if (!d) return it;
        let sidebarSlot = d.sidebarSlot;
        if (d.inSidebar) {
          // 優先還原草稿原始索引；索引已被佔用或舊草稿缺欄位時，控制器自動重配備援
          const slot = inventory.toSidebar(d.itemId, d.sidebarSlot);
          if (slot >= 0) sidebarSlot = slot;
        }
        return {
          ...it,
          locked: d.locked,
          inSidebar: d.inSidebar,
          sidebarSlot,
          state: {
            position: { ...d.position },
            rotation: { ...d.rotation },
            flip: d.flip,
            state: d.state ?? undefined,
            slotId: d.slotId ?? undefined,
            layer: d.sortKey,
          },
        };
      });
      set({ draft, scene: { ...s.scene, runtimeItems } });
    },

    saveDraft: () => {
      const { scene, draft } = get();
      const next: DraftState = {
        levelId: scene.levelId,
        packId: scene.packId,
        items: scene.runtimeItems.map((it) => ({
          itemId: it.id,
          position: { ...it.state.position },
          rotation: { ...it.state.rotation },
          slotId: it.state.slotId ?? null,
          flip: it.state.flip ?? false,
          state: it.state.state ?? null,
          sortKey: it.state.layer,
          locked: it.locked,
          inSidebar: it.inSidebar,
          sidebarSlot: it.sidebarSlot,
        })),
        counters: { misses: scene.misses, refViews: scene.refViews, hints: scene.hints },
        elapsedSec: Math.round(scene.elapsedSec),
      };
      set({ draft: next });
      return next;
    },

    completeLevel: () => {
      const s = get();
      const level = s.scene.levelRef;
      if (!level) return null;

      const metrics = {
        misses: s.scene.misses,
        refViews: s.scene.refViews,
        hints: s.scene.hints,
        elapsedSec: Math.round(s.scene.elapsedSec),
      };
      const { stars } = evaluateStars(level.stars, metrics);
      const record: ResultRecord = {
        levelId: level.id,
        packId: level.packId,
        stars,
        misses: metrics.misses,
        refViews: metrics.refViews,
        hints: metrics.hints,
        elapsedSec: metrics.elapsedSec,
      };

      // 寫入關卡紀錄（取各指標最佳）
      const prev = s.progress.levelRecords[record.levelId];
      const levelRecord: LevelRecord = {
        stars: Math.max(prev?.stars ?? 0, record.stars) as 0 | 1 | 2 | 3,
        bestMisses: Math.min(prev?.bestMisses ?? Infinity, record.misses),
        bestRefViews: Math.min(prev?.bestRefViews ?? Infinity, record.refViews),
        bestHints: Math.min(prev?.bestHints ?? Infinity, record.hints),
        bestTimeSec: Math.min(prev?.bestTimeSec ?? Infinity, record.elapsedSec),
        clearedAt: new Date().toISOString(),
      };

      // 解鎖下一關（解鎖規則以紀錄為準，這裡同步寫入 unlockedLevels 供列表快速判斷）
      const next = nextLevelOf(level, levelsOfPack(level.packId));
      const unlockedLevels = s.progress.unlockedLevels.includes(level.id)
        ? s.progress.unlockedLevels
        : [...s.progress.unlockedLevels, level.id];
      if (next && !unlockedLevels.includes(next.id)) unlockedLevels.push(next.id);

      // 相簿條目存 assetId 與後設，不存貼圖（GDD 7.6.2）
      const album = {
        ...s.collection.album,
        [level.id]: {
          before: `asset://snapshot/${level.id}/before`,
          after: `asset://snapshot/${level.id}/after`,
          savedAt: new Date().toISOString(),
        },
      };

      set({
        progress: {
          ...s.progress,
          unlockedLevels,
          levelRecords: { ...s.progress.levelRecords, [record.levelId]: levelRecord },
        },
        collection: { ...s.collection, album },
        stats: { ...s.stats, totalClears: s.stats.totalClears + 1, totalStars: s.stats.totalStars + stars },
        scene: { ...s.scene, phase: 'solved', hintTargetId: null, hintReveal: null },
        ui: { ...s.ui, result: record, referenceOpen: false },
        draft: defaultDraft(),
      });
      return record;
    },

    recordResult: (result) =>
      set((s) => {
        const prev = s.progress.levelRecords[result.levelId];
        const record: LevelRecord = {
          stars: Math.max(prev?.stars ?? 0, result.stars) as 0 | 1 | 2 | 3,
          bestMisses: Math.min(prev?.bestMisses ?? Infinity, result.misses),
          bestRefViews: Math.min(prev?.bestRefViews ?? Infinity, result.refViews),
          bestHints: Math.min(prev?.bestHints ?? Infinity, result.hints),
          bestTimeSec: Math.min(prev?.bestTimeSec ?? Infinity, result.elapsedSec),
          clearedAt: new Date().toISOString(),
        };
        return {
          progress: {
            ...s.progress,
            levelRecords: { ...s.progress.levelRecords, [result.levelId]: record },
          },
        };
      }),

    updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

    resetSettings: () => set({ settings: { ...DEFAULT_SETTINGS } }),

    recordPlacement: () => set((s) => ({ stats: { ...s.stats, totalPlaced: s.stats.totalPlaced + 1 } })),

    recordClear: (stars) =>
      set((s) => ({
        stats: {
          ...s.stats,
          totalClears: s.stats.totalClears + 1,
          totalStars: s.stats.totalStars + stars,
        },
      })),

    setDraft: (draft) => set({ draft }),

    hydrate: (saved) =>
      set({
        progress: saved.progress,
        collection: saved.collection,
        draft: saved.draft,
        settings: saved.settings,
        stats: saved.stats,
      }),

    persist: () => {
      const s = get();
      SaveStore.write({
        meta: SaveStore.load().meta,
        progress: s.progress,
        collection: s.collection,
        draft: s.draft,
        settings: s.settings,
        stats: s.stats,
      });
    },
  },
}));
