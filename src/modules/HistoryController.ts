import type { ItemState } from '../types';
import { UNDO_LIMIT } from '../utils/constants';

/**
 * 歷史快照堆疊：Undo 上限 20 步（GDD 4.6）。
 * 歷史不寫入草稿，重新整理後清空（GDD 11.3）。
 */

export type HistorySnapshot = {
  itemId: string;
  state: ItemState;
  locked: boolean;
  inSidebar: boolean;
  /** 暫存欄格位索引；舊快照可省略 */
  sidebarSlot?: number;
};

export class HistoryController {
  private stack: HistorySnapshot[][] = [];

  /** 推入一個快照；超過上限時丟棄最早一步 */
  push(snapshot: HistorySnapshot[]): void {
    this.stack.push(snapshot);
    if (this.stack.length > UNDO_LIMIT) this.stack.shift();
  }

  /** 撤回上一步；無可撤回時回傳 null */
  undo(): HistorySnapshot[] | null {
    return this.stack.pop() ?? null;
  }

  get size(): number {
    return this.stack.length;
  }

  clear(): void {
    this.stack = [];
  }
}
