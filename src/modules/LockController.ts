import type { Item, Level, Slot } from '../types';
import { MISFIRE_COOLDOWN_MS } from '../utils/constants';
import { resolveSnap } from './SnapResolver';

/**
 * 上鎖與彈回（GDD 4.5／4.6）：拖拽釋放交 SnapResolver 判定，
 * 命中槽位寫入上鎖；未命中記一次 miss 並彈回，誤觸冷卻 250 ms。
 */

export type DropOutcome = {
  locked: boolean;
  slotId: string | null;
  reason: string;
};

export class LockController {
  private lastFailAt = 0;

  private slots: Slot[] = [];
  private tolerance = 0.1;

  configure(level: Level): void {
    this.slots = level.slots;
    this.tolerance = level.validation.tolerance.position;
  }

  /** 冷卻中則拒絕重複判定 */
  private cooldownActive(): boolean {
    return Date.now() - this.lastFailAt < MISFIRE_COOLDOWN_MS;
  }

  /**
   * 釋放判定。回傳上鎖結果；彈回位置由 DragController 在丟棄拖拽前記錄的快照還原。
   */
  drop(item: Item, position: { x: number; y: number; z: number }): DropOutcome {
    if (this.cooldownActive()) return { locked: false, slotId: null, reason: 'cooldown' };

    const result = resolveSnap(item, position, this.slots, this.tolerance);
    if (result.slot) {
      return { locked: true, slotId: result.slot.id, reason: 'accepted' };
    }
    this.lastFailAt = Date.now();
    return { locked: false, slotId: null, reason: result.reason };
  }
}
