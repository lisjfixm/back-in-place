import type { ItemState, Vec3 } from '../types';
import { DRAG_LIFT, DRAG_SCREEN_THRESHOLD_PX, ROTATION_STEP } from '../utils/constants';

/**
 * 拖拽狀態機（GDD 4.5）：idle → pending（待 6 px 位移閾值）→ dragging。
 * 進入拖拽離檯面抬升 0.15 m；釋放前快照供 Undo／彈回還原。
 */

export type DragPhase = 'idle' | 'pending' | 'dragging';

export type DragSnapshot = {
  itemId: string;
  state: ItemState;
  locked: boolean;
  inSidebar: boolean;
};

type StoreBridge = {
  beginDrag: (id: string) => void;
  moveDrag: (position: Vec3) => void;
  endDrag: () => void;
  rotateItem: (id: string, step: number) => void;
  flipItem: (id: string) => void;
};

export class DragController {
  private phase: DragPhase = 'idle';
  private pendingId: string | null = null;
  private startX = 0;
  private startY = 0;
  private preDrag: DragSnapshot | null = null;
  private bridge: StoreBridge;

  constructor(bridge: StoreBridge) {
    this.bridge = bridge;
  }

  get currentPhase(): DragPhase {
    return this.phase;
  }

  get pendingItemId(): string | null {
    return this.pendingId;
  }

  /** 指標按下：記錄待拖拽目標與起點 */
  press(itemId: string, snapshot: DragSnapshot, clientX: number, clientY: number): void {
    this.pendingId = itemId;
    this.preDrag = snapshot;
    this.startX = clientX;
    this.startY = clientY;
    this.phase = 'pending';
  }

  /** 指標移動：跨越閾值後正式進入拖拽 */
  move(itemId: string, position: Vec3, clientX: number, clientY: number): boolean {
    if (this.phase === 'idle' || this.pendingId !== itemId) return false;
    if (this.phase === 'pending') {
      const moved = Math.hypot(clientX - this.startX, clientY - this.startY);
      if (moved < DRAG_SCREEN_THRESHOLD_PX) return false;
      this.phase = 'dragging';
      this.bridge.beginDrag(itemId);
    }
    // 抬升後的懸浮位置：y 至少保持 lift 高度
    this.bridge.moveDrag({ ...position, y: Math.max(position.y, DRAG_LIFT) });
    return true;
  }

  /** 釋放；回傳拖拽前快照供上鎖／彈回判定 */
  release(): DragSnapshot | null {
    const snapshot = this.preDrag;
    this.phase = 'idle';
    this.pendingId = null;
    this.preDrag = null;
    this.bridge.endDrag();
    return snapshot;
  }

  cancel(): void {
    this.phase = 'idle';
    this.pendingId = null;
    this.preDrag = null;
    this.bridge.endDrag();
  }

  rotate(itemId: string): void {
    this.bridge.rotateItem(itemId, ROTATION_STEP);
  }

  flip(itemId: string): void {
    this.bridge.flipItem(itemId);
  }
}
