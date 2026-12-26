import type { Item, Slot, Vec3 } from '../types';
import { distance3 } from '../utils/tolerance';

/**
 * 吸附判定：拖拽釋放時找出可容納且落在吸附球內的槽位。
 * 純函式取向：不直接改 store，回傳判定結果交由 LockController 寫入。
 */

export type SnapResult = {
  slot: Slot | null;
  reason: 'no-slot' | 'not-accepted' | 'out-of-radius' | 'accepted';
  distance: number;
};

function slotAcceptsItem(slot: Slot, item: Item): boolean {
  const accept = slot.accept;
  if (accept.itemIds && accept.itemIds.includes(item.id)) return true;
  if (accept.itemTags) {
    return accept.itemTags.some((tag) => item.tags.includes(tag));
  }
  return false;
}

/**
 * 掃描全部槽位：在可容納且落在吸附球內的候選中取最近者。
 * 多候選時只回傳最近槽，不做模糊匹配；標籤不符與超出半徑分開記錄 reason。
 */
function pickBestSlot(
  item: Item,
  position: Vec3,
  slots: Slot[],
  positionTolerance: number,
): SnapResult {
  let best: Slot | null = null;
  let bestDistance = Infinity;
  let hasAccepting = false;

  for (const slot of slots) {
    if (slot.locked) continue;
    if (!slotAcceptsItem(slot, item)) continue;
    hasAccepting = true;
    const distance = distance3(position, slot.position);
    const radius = slot.snapRadius ?? positionTolerance;
    if (distance > radius) continue;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = slot;
    }
  }

  if (best) return { slot: best, reason: 'accepted', distance: bestDistance };
  const reason = hasAccepting ? 'out-of-radius' : 'not-accepted';
  return { slot: null, reason, distance: Infinity };
}

export function resolveSnap(
  item: Item,
  position: Vec3,
  slots: Slot[],
  positionTolerance: number,
): SnapResult {
  return pickBestSlot(item, position, slots, positionTolerance);
}

/**
 * 拖拽中指標預覽：回傳目前唯一高亮候選槽位（吸附球內最近者）。
 * 語義與釋放判定一致，但供 UI 即時高亮；無候選時 reason 標明不符或超出半徑。
 */
export function resolvePreviewSlot(
  item: Item,
  position: Vec3,
  slots: Slot[],
  positionTolerance: number,
): SnapResult {
  return pickBestSlot(item, position, slots, positionTolerance);
}

/** 槽位是否已被占用（maxItems 預設 1）；v1.0 單件槽位為主 */
export function slotOccupied(slot: Slot, occupied: Record<string, string[]>): boolean {
  const max = slot.accept.maxItems ?? 1;
  return (occupied[slot.id]?.length ?? 0) >= max;
}
