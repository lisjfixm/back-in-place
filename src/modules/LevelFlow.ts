import type { Level } from '../types';

/**
 * 關卡流程編排（GDD 13.4）：載入／重開／完成判定的上層協調。
 * 靜態關卡資料載入後唯讀；執行狀態由 store 維護。
 */

export type LevelFlowPhase = 'intro' | 'playing' | 'solved';

export class LevelFlow {
  private level: Level | null = null;
  private phase: LevelFlowPhase = 'intro';

  load(level: Level): void {
    this.level = level;
    this.phase = 'intro';
  }

  get current(): Level | null {
    return this.level;
  }

  get currentPhase(): LevelFlowPhase {
    return this.phase;
  }

  startPlaying(): void {
    this.phase = 'playing';
  }

  markSolved(): void {
    this.phase = 'solved';
  }

  reset(): void {
    this.phase = 'intro';
  }
}
