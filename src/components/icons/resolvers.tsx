import type { ComponentType } from 'react';
import type { IconProps } from './shared';
import {
  IconBook,
  IconFrame,
  IconPen,
  IconLamp,
  IconMug,
  IconPlant,
  IconPlantPot,
  IconClock,
  IconRug,
  IconBookend,
  IconOrnament,
  IconDrawer,
  IconCurtain,
  IconCamera,
  IconCloth,
  IconCushion,
  IconFigurine,
  IconSculpture,
  IconMirror,
  IconRuler,
  IconOpenBook,
  IconEraser,
  IconLetter,
  IconPaper,
  IconScissors,
  IconPlate,
  IconBowl,
  IconJar,
  IconBottle,
  IconPot,
  IconPan,
  IconSpoon,
  IconCutlery,
  IconCuttingBoard,
  IconTray,
  IconSpatula,
  IconGeneric,
} from './object-icons';

/** 結構化物件（向後相容：不要求完整 Item 型別） */
export type ItemLike = {
  category: string;
  subcategory?: string;
  asset?: { meshId?: string; color?: string };
  icon?: string;
  interactable?: boolean;
  /** 物件層級主色（兜底於 asset.color） */
  color?: string;
};

/** 結構化關卡（向後相容：不要求完整 Level 型別） */
export type LevelLike = {
  icon?: string;
  items?: ItemLike[];
};

/** meshId → 圖示（對應題庫 procedural 模板） */
const MESH_ICON: Record<string, ComponentType<IconProps>> = {
  'book-box': IconBook,
  'frame-box': IconFrame,
  'pen-cylinder': IconPen,
  lamp: IconLamp,
  'mug-cup': IconMug,
  'plant-pot': IconPlantPot,
  'clock-round': IconClock,
  'rug-plane': IconRug,
  'bookend-block': IconBookend,
  'ornament-sphere': IconOrnament,
  'drawer-box': IconDrawer,
  'curtain-panel': IconCurtain,
  'camera-box': IconCamera,
  'cloth-plane': IconCloth,
  cushion: IconCushion,
  figurine: IconFigurine,
  sculpture: IconSculpture,
  'mirror-panel': IconMirror,
  'ruler-box': IconRuler,
  'open-book': IconOpenBook,
  'eraser-box': IconEraser,
  'letter-sheet': IconLetter,
  'paper-stack': IconPaper,
  scissors: IconScissors,
  'plate-disc': IconPlate,
  'bowl-taper': IconBowl,
  'jar-cylinder': IconJar,
  'bottle-narrow': IconBottle,
  'pot-body': IconPot,
  'pan-body': IconPan,
  'spoon-cyl': IconSpoon,
  'chopstick-pair': IconCutlery,
  'fork-cyl': IconCutlery,
  'cutting-board': IconCuttingBoard,
  'tray-box': IconTray,
  'tea-cup': IconMug,
  spatula: IconSpatula,
  'pot-lid': IconPot,
};

/** category → 圖示兜底 */
const CATEGORY_ICON: Record<string, ComponentType<IconProps>> = {
  book: IconBook,
  stationery: IconPen,
  decor: IconOrnament,
  furniture: IconDrawer,
  tableware: IconMug,
  document: IconPaper,
  bedding: IconCushion,
  electronic: IconCamera,
  packaging: IconGeneric,
  cookware: IconPot,
  utensil: IconSpoon,
};

/** subcategory → 圖示兜底 */
const SUBCATEGORY_ICON: Record<string, ComponentType<IconProps>> = {
  plant: IconPlant,
  frame: IconFrame,
  pillow: IconCushion,
  ornament: IconOrnament,
  lamp: IconLamp,
  cup: IconMug,
  bookend: IconBookend,
  letter: IconLetter,
  open: IconOpenBook,
  eraser: IconEraser,
  paper: IconPaper,
  pen: IconPen,
  pencil: IconPen,
  ruler: IconRuler,
  scissors: IconScissors,
  camera: IconCamera,
  mirror: IconMirror,
  figurine: IconFigurine,
  fabric: IconCloth,
  drawer: IconDrawer,
  box: IconGeneric,
  hardcover: IconBook,
  leather: IconBook,
  paperback: IconBook,
  bowl: IconBowl,
  plate: IconPlate,
  jar: IconJar,
  bottle: IconBottle,
  pot: IconPot,
  pan: IconPan,
  spoon: IconSpoon,
  cutlery: IconCutlery,
  spatula: IconSpatula,
  board: IconCuttingBoard,
  tray: IconTray,
};

function lookup(key: string | undefined): ComponentType<IconProps> | undefined {
  if (!key) return undefined;
  return MESH_ICON[key] ?? CATEGORY_ICON[key] ?? SUBCATEGORY_ICON[key];
}

/**
 * 解析物件圖示：優先顯式 `icon` 覆寫 key → asset.meshId → category → subcategory，
 * 全部未命中兜底 IconGeneric。
 */
export function resolveItemIcon(item: ItemLike): ComponentType<IconProps> {
  return (
    lookup(item.icon) ??
    lookup(item.asset?.meshId) ??
    CATEGORY_ICON[item.category] ??
    SUBCATEGORY_ICON[item.subcategory ?? ''] ??
    IconGeneric
  );
}

/** 解析物件主色：層級 color → asset.color；皆缺省回傳 undefined（圖示分類預設兜底） */
export function resolveItemColor(item: ItemLike): string | undefined {
  return item.color ?? item.asset?.color;
}

/** 關卡圖示：優先 level.icon 覆寫 → 首件可歸位件 → 首件 → 兜底。 */
export function resolveLevelIcon(level: LevelLike): ComponentType<IconProps> {
  const override = lookup(level.icon);
  if (override) return override;
  const items = level.items ?? [];
  const first = items.find((it) => it.interactable !== false) ?? items[0];
  return first ? resolveItemIcon(first) : IconGeneric;
}

export type ItemIconProps = {
  item: ItemLike;
  size?: number;
  className?: string;
  title?: string;
  /** 顯式主色覆寫；省略依 item.color → asset.color 解析 */
  color?: string;
};

/** 物件圖示元件：依 meshId／category／subcategory 解析，兜底 Generic；主色隨物件填充。 */
export function ItemIcon({ item, size, className, title, color }: ItemIconProps) {
  const Icon = resolveItemIcon(item);
  const resolved = color ?? resolveItemColor(item);
  return <Icon size={size} className={className} title={title} color={resolved} />;
}

export type LevelIconProps = {
  level: LevelLike;
  size?: number;
  className?: string;
  title?: string;
};

/** 關卡圖示元件：解析首件可歸位物件，兜底 Generic；語意與 resolver 一致。 */
export function LevelIcon({ level, size, className, title }: LevelIconProps) {
  const Icon = resolveLevelIcon(level);
  const items = level.items ?? [];
  const first = items.find((it) => it.interactable !== false) ?? items[0];
  return <Icon size={size} className={className} title={title} color={first ? resolveItemColor(first) : undefined} />;
}
