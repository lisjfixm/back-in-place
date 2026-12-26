import type { Level, Pack } from '../types';
import type { ProgressState } from '../state/save.types';

/**
 * 解鎖規則（GDD 7.3／7.8）：
 * - 包內關卡：第一關預設解鎖；完成上一關（至少一星）即解鎖下一關。
 * - 主題包：第一包（書房）預設開放；其餘包需前一包全部關卡至少一星。
 * 純函式便於單測；不直接寫存檔。
 */

export function levelRecordStars(progress: ProgressState, levelId: string): number {
  return progress.levelRecords[levelId]?.stars ?? 0;
}

/** 關卡是否解鎖：同包內依 index 線性鎖鏈 */
export function isLevelUnlocked(progress: ProgressState, level: Level, packLevels: Level[]): boolean {
  if (packLevels.length === 0) return false;
  const sorted = [...packLevels].sort((a, b) => a.index - b.index);
  const position = sorted.findIndex((l) => l.id === level.id);
  if (position <= 0) return true;
  const prev = sorted[position - 1];
  return levelRecordStars(progress, prev.id) >= 1;
}

/** 包是否解鎖：順序 study → kitchen → studio → bedroom → shop；bathroom 為備選 */
export function isPackUnlocked(
  progress: ProgressState,
  pack: Pack,
  entries: { pack: Pack; levels: Level[] }[],
): boolean {
  if (pack.id === 'pack-study') return true;
  const order = entries.map((e) => e.pack.id);
  const idx = order.indexOf(pack.id);
  if (idx <= 0) return true;
  const prev = entries[idx - 1];
  // 前一包尚無題庫（占位包）視為未解鎖，避免空陣列 every 誤判為通關
  if (!prev || prev.levels.length === 0) return false;
  return prev.levels.every((l) => levelRecordStars(progress, l.id) >= 1);
}

/** 包通關進度：已通關關數／總關數、持有星星 */
export function packProgress(
  progress: ProgressState,
  levels: Level[],
): { cleared: number; total: number; stars: number; maxStars: number } {
  let cleared = 0;
  let stars = 0;
  for (const level of levels) {
    const s = levelRecordStars(progress, level.id);
    if (s >= 1) cleared += 1;
    stars += s;
  }
  return { cleared, total: levels.length, stars, maxStars: levels.length * 3 };
}

/** 是否存在可接續的通關進度（主選單「繼續上次」） */
export function hasProgress(progress: ProgressState): boolean {
  return Object.keys(progress.levelRecords).length > 0 || progress.unlockedLevels.length > 0;
}

/** 下一關關卡（結算浮層「下一關」按鈕）；無則 null */
export function nextLevelOf(level: Level, packLevels: Level[]): Level | null {
  const sorted = [...packLevels].sort((a, b) => a.index - b.index);
  const position = sorted.findIndex((l) => l.id === level.id);
  if (position < 0 || position >= sorted.length - 1) return null;
  return sorted[position + 1];
}
