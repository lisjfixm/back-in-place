import type { ReferenceConfig } from '../types';

/**
 * 參考圖檢視器（GDD 3.4／6.4）。四模式框架：
 * unlimited／preview-only／limited-count／none。
 * v1.0 快照由 home 狀態即時渲染到離屏 WebGLRenderTarget；本輪 render target 先留 stub。
 */

export type ReferenceState = {
  open: boolean;
  viewCount: number;
  remaining: number | null;
  previewSecondsLeft: number | null;
  /** 是否可同時提供 home／當前兩張快照對照（快照擷取由渲染層負責） */
  compareSupported: boolean;
};

export class ReferenceViewer {
  private state: Omit<ReferenceState, 'compareSupported'> = { open: false, viewCount: 0, remaining: null, previewSecondsLeft: null };
  private config: ReferenceConfig;

  constructor(config: ReferenceConfig) {
    this.config = config;
  }

  getState(): ReferenceState {
    return { ...this.state, compareSupported: this.canCompare() };
  }

  /** 能否喚回參考圖；none 模式永遠不可 */
  canOpen(): boolean {
    return this.config.mode !== 'none';
  }

  /** 能否同時對照 home／當前快照；none 模式不支援，其餘模式由渲染層提供兩張快照 */
  canCompare(): boolean {
    return this.config.mode !== 'none';
  }

  open(): boolean {
    if (!this.canOpen()) return false;
    if (this.config.mode === 'limited-count') {
      const max = this.config.maxViews ?? 0;
      if (this.state.viewCount >= max) return false;
    }
    this.state.open = true;
    this.state.viewCount += 1;
    if (this.config.mode === 'preview-only') {
      this.state.previewSecondsLeft = this.config.previewSeconds ?? 5;
    }
    if (this.config.mode === 'limited-count') {
      const max = this.config.maxViews ?? 0;
      this.state.remaining = Math.max(0, max - this.state.viewCount);
    }
    return true;
  }

  close(): void {
    this.state.open = false;
    this.state.previewSecondsLeft = null;
  }

  /** 預覽倒數；回傳是否仍在開啟狀態 */
  tick(intervalSec: number): boolean {
    if (!this.state.open) return false;
    if (this.config.mode === 'preview-only' && this.state.previewSecondsLeft !== null) {
      this.state.previewSecondsLeft -= intervalSec;
      if (this.state.previewSecondsLeft <= 0) {
        this.close();
        return false;
      }
    }
    return true;
  }
}
