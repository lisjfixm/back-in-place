/**
 * 觸覺回饋（GDD 6.6）：僅在系統支援振動且設定開啟時觸發。
 * 無 navigator.vibrate、關閉振動或非瀏覽器環境一律靜默降級，不拋錯。
 */

export type HapticKind = 'lock' | 'error' | 'clear';

/** 振動圖案（毫秒；兩段數字間視為間隔） */
const HAPTIC_PATTERN: Record<HapticKind, readonly number[]> = {
  /** 上鎖成功：短震一下 */
  lock: [15],
  /** 吸附失敗：稍長雙段錯誤節奏 */
  error: [30, 40, 30],
  /** 過關：上行短段慶祝節奏 */
  clear: [20, 30, 20],
};

export type HapticOptions = {
  /** 對應設定 settings.vibration；false 時完全不觸發 */
  vibration: boolean;
};

/**
 * 觸發指定觸覺模式。
 * 測試／無振動裝置環境下直接返回，不依賴真實 navigator.vibrate。
 */
export function triggerHaptic(kind: HapticKind, opts: HapticOptions): void {
  if (!opts.vibration) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(HAPTIC_PATTERN[kind].slice());
  } catch {
    // 振動被拒絕或環境不支援：靜默忽略
  }
}
