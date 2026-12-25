import type { SizeTier } from '../types';

/**
 * 拾取與容差常數（對齊 GDD 2.7／4.5）。數值以公尺／度為準；觸控倍率獨立疊加。
 */

/** 拾取碰撞球半徑（公尺），依尺寸分級 */
export const PICK_RADIUS: Record<SizeTier, number> = {
  S: 0.06,
  M: 0.09,
  L: 0.12,
};

/** 位置吸附容差球半徑（公尺），依尺寸分級 */
export const POSITION_TOLERANCE: Record<SizeTier, number> = {
  S: 0.06,
  M: 0.1,
  L: 0.14,
};

/** 觸控裝置拾取放大倍率 */
export const TOUCH_PICK_MULTIPLIER = 1.25;

/** 觸控裝置位置容差放大倍率 */
export const TOUCH_TOLERANCE_MULTIPLIER = 1.15;

/** 拖拽抬升高度（公尺），離檯面懸浮 */
export const DRAG_LIFT = 0.15;

/** 誤觸冷卻（毫秒），上鎖失敗後短暫擋住重複誤判 */
export const MISFIRE_COOLDOWN_MS = 250;

/** 拖拽啟動的螢幕位移閾值（像素） */
export const DRAG_SCREEN_THRESHOLD_PX = 6;

/** Undo 歷史步數上限 */
export const UNDO_LIMIT = 20;

/** 自由旋轉角度容差（度） */
export const FREE_ANGLE_TOLERANCE = 3;

/** 步進旋轉合法角度（度） */
export const SNAP_ANGLES = [0, 90, 180, 270] as const;

/** 旋轉步進預設步長（度） */
export const ROTATION_STEP = 90;

/** 預設相機／場景參數（GDD 2.7） */
export const DEFAULT_CAMERA = {
  fov: 45,
  near: 0.1,
  far: 30,
  position: { x: 4.2, y: 3.0, z: 5.2 },
  target: { x: 0, y: 1.1, z: 0 },
  zoomRange: [4.5, 8.0] as [number, number],
  pitchDeg: 30,
  pitchRange: [22, 38] as [number, number],
  yawRange: [-10, 10] as [number, number],
};
