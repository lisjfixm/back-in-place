import { AudioManager, type SfxEventId } from './AudioManager';

/**
 * 音訊單例：跨 UI／場景共用同一 AudioManager。
 * 設定變更時由 AppShell 同步音量與靜音路由；首次互動呼叫 unlock。
 */
export const audioBus = new AudioManager();

/** 便捷播放：事件 id 與可選星等音高索引 */
export function playSfx(id: SfxEventId, starIndex = 0): void {
  audioBus.playSfx(id, starIndex);
}

/** 啟動 BGM 氛圍循環；無 AudioContext 時靜默降級 */
export function startAmbient(): void {
  audioBus.startMusicAmbient();
}

/** 停止 BGM 氛圍循環並釋放循環節點 */
export function stopAmbient(): void {
  audioBus.stopMusicAmbient();
}
