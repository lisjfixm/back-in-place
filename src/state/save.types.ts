import type { Euler, Vec3 } from '../types';

/**
 * 存檔六層型別（對齊 GDD 11.2）。
 * 單一 localStorage key：bip_save_v1；版本號變更走遷移函式。
 */

export const SAVE_KEY = 'bip_save_v1';
export const SAVE_VERSION = 1;

/** 設定切片 */
export type Settings = {
  timerChallenge: boolean;
  fontScale: 'small' | 'medium' | 'large';
  contrast: 'default' | 'high';
  colorBlindFriendly: boolean;
  sfxVolume: number; // 0–100
  musicVolume: number; // 0–100
  sfxMute: boolean;
  musicMute: boolean;
  vibration: boolean;
  reduceMotion: boolean;
  reduceSway: boolean;
  particles: boolean;
  handedness: 'right' | 'left';
  snapAssist: 'loose' | 'normal' | 'tight';
  showTimer: boolean;
  hintIdleSec: number;
};

export const DEFAULT_SETTINGS: Settings = {
  timerChallenge: false,
  fontScale: 'medium',
  contrast: 'default',
  colorBlindFriendly: false,
  sfxVolume: 70,
  musicVolume: 70,
  sfxMute: false,
  musicMute: false,
  vibration: true,
  reduceMotion: false,
  reduceSway: false,
  particles: true,
  handedness: 'right',
  snapAssist: 'normal',
  showTimer: true,
  hintIdleSec: 60,
};

/** 單關最佳紀錄 */
export type LevelRecord = {
  stars: 0 | 1 | 2 | 3;
  bestMisses: number;
  bestRefViews: number;
  bestHints: number;
  bestTimeSec: number;
  clearedAt: string | null;
};

export type ProgressState = {
  unlockedPacks: string[];
  unlockedLevels: string[];
  levelRecords: Record<string, LevelRecord>;
};

export type AlbumEntry = { before: string; after: string; savedAt: string };

export type CollectionState = {
  album: Record<string, AlbumEntry>;
  postcards: string[];
  codex: string[];
  achievements: Record<string, { unlocked: boolean; unlockedAt: string | null; progress: number }>;
};

/** 草稿單件 */
export type DraftItem = {
  itemId: string;
  position: Vec3;
  rotation: Euler;
  slotId: string | null;
  flip: boolean;
  state: string | null;
  sortKey?: number;
  locked: boolean;
  inSidebar: boolean;
  /** 暫存欄格位索引；舊存檔可省略，hydrate 時視為不在欄中 */
  sidebarSlot?: number;
};

export type DraftCounters = { misses: number; refViews: number; hints: number };

export type DraftState = {
  levelId: string | null;
  packId: string | null;
  items: DraftItem[];
  counters: DraftCounters;
  elapsedSec: number;
};

export type MetaState = {
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type StatsState = {
  totalPlaced: number;
  totalClears: number;
  totalStars: number;
};

/** 完整存檔 */
export type SaveData = {
  meta: MetaState;
  progress: ProgressState;
  collection: CollectionState;
  draft: DraftState;
  settings: Settings;
  stats: StatsState;
};

export function defaultMeta(): MetaState {
  const now = new Date().toISOString();
  return { version: SAVE_VERSION, createdAt: now, updatedAt: now };
}

export function defaultProgress(): ProgressState {
  return { unlockedPacks: [], unlockedLevels: [], levelRecords: {} };
}

export function defaultCollection(): CollectionState {
  return { album: {}, postcards: [], codex: [], achievements: {} };
}

export function defaultDraft(): DraftState {
  return { levelId: null, packId: null, items: [], counters: { misses: 0, refViews: 0, hints: 0 }, elapsedSec: 0 };
}

export function defaultStats(): StatsState {
  return { totalPlaced: 0, totalClears: 0, totalStars: 0 };
}

export function defaultSaveData(): SaveData {
  return {
    meta: defaultMeta(),
    progress: defaultProgress(),
    collection: defaultCollection(),
    draft: defaultDraft(),
    settings: { ...DEFAULT_SETTINGS },
    stats: defaultStats(),
  };
}
