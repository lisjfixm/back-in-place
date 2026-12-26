/**
 * 暫存欄控制器（GDD 4.7）：暫存欄格位分配與進出紀錄。
 * 干擾物與歸位件不進暫存欄；格位以固定網格索引標示，供側邊欄視覺定位。
 */

export const SIDEBAR_CAPACITY = 8;

type SidebarEntry = { itemId: string; slotIndex: number };

function isSlotIndexFree(entries: SidebarEntry[], index: number): boolean {
  return !entries.some((e) => e.slotIndex === index);
}

export class InventoryController {
  private entries: SidebarEntry[] = [];

  /**
   * 放入暫存欄；已在欄中則回傳現有格位。
   * preferredIndex 為還原（undo／草稿）時想保留的原始索引：
   *  - 索引在合法範圍且空閒 → 直接保留；
   *  - 索引已被佔用或非法 → 退而找第一個空閒格位；
   *  - 滿格回傳 -1。
   */
  toSidebar(itemId: string, preferredIndex?: number): number {
    const existing = this.entries.find((e) => e.itemId === itemId);
    if (existing) return existing.slotIndex;
    if (this.entries.length >= SIDEBAR_CAPACITY) return -1;

    if (
      typeof preferredIndex === 'number' &&
      Number.isInteger(preferredIndex) &&
      preferredIndex >= 0 &&
      preferredIndex < SIDEBAR_CAPACITY &&
      isSlotIndexFree(this.entries, preferredIndex)
    ) {
      this.entries.push({ itemId, slotIndex: preferredIndex });
      return preferredIndex;
    }

    const used = new Set(this.entries.map((e) => e.slotIndex));
    let slotIndex = 0;
    while (used.has(slotIndex)) slotIndex += 1;
    this.entries.push({ itemId, slotIndex });
    return slotIndex;
  }

  fromSidebar(itemId: string): void {
    this.entries = this.entries.filter((e) => e.itemId !== itemId);
  }

  slotOf(itemId: string): number | null {
    return this.entries.find((e) => e.itemId === itemId)?.slotIndex ?? null;
  }

  get sidecarIds(): string[] {
    return this.entries.map((e) => e.itemId);
  }

  get size(): number {
    return this.entries.length;
  }

  clear(): void {
    this.entries = [];
  }
}
