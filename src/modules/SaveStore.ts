import {
  SAVE_KEY,
  SAVE_VERSION,
  defaultCollection,
  defaultDraft,
  defaultMeta,
  defaultProgress,
  defaultSaveData,
  defaultStats,
  type SaveData,
} from '../state/save.types';

/**
 * 存檔進出門面（GDD 11.3／13.9）：僅此模組直接读写 localStorage。
 * 讀檔逐層合併預設；缺欄位補預設，型別不符該層回退預設，不整檔失效。
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 遷移預留：版本號變更時在此對舊存檔做欄位轉換 */
function migrate(raw: Record<string, unknown>): SaveData {
  const base = defaultSaveData();
  const rawMeta = isRecord(raw.meta) ? raw.meta : {};
  const savedVersion = typeof rawMeta.version === 'number' ? rawMeta.version : 0;
  if (savedVersion !== SAVE_VERSION) {
    // v1.0 尚無舊版資料；保留目前層，未來在此補遷移步驟。
  }
  return {
    meta: isRecord(raw.meta) ? { ...base.meta, ...raw.meta } : base.meta,
    progress: isRecord(raw.progress) ? { ...base.progress, ...raw.progress } : base.progress,
    collection: isRecord(raw.collection) ? { ...defaultCollection(), ...raw.collection } : base.collection,
    draft: isRecord(raw.draft) ? { ...defaultDraft(), ...raw.draft } : base.draft,
    settings: isRecord(raw.settings) ? { ...base.settings, ...raw.settings } : base.settings,
    stats: isRecord(raw.stats) ? { ...defaultStats(), ...raw.stats } : base.stats,
  };
}

export const SaveStore = {
  load(): SaveData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSaveData();
      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed)) return defaultSaveData();
      return migrate(parsed);
    } catch {
      return defaultSaveData();
    }
  },

  write(data: SaveData): void {
    try {
      const next: SaveData = {
        ...data,
        meta: { ...data.meta, updatedAt: new Date().toISOString() },
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(next));
    } catch {
      // 儲存空間不足或被隱私模式阻擋：v1.0 骨架先靜默忽略。
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // 忽略
    }
  },
};

export { defaultMeta };
