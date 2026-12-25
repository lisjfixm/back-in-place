import type { ItemState } from '../types';

/**
 * 關卡執行期物件：在關卡靜態 Item 之上掛載當下狀態與互動旗標。
 */
export type RuntimeItem = {
  id: string;
  state: ItemState;
  /** 已上鎖歸位 */
  locked: boolean;
  /** 是否位於暫存欄 */
  inSidebar: boolean;
  /** 干擾物標記（不參與過關判定） */
  distractor: boolean;
};

export type GamePhase = 'intro' | 'playing' | 'solved';
