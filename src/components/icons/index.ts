/**
 * 圖示／插畫元件庫匯出入口。
 * 通用 UI 圖示、物件圖示、解析器（ItemIcon／LevelIcon）、主題包大場景、
 * 英雄寬幅、關卡縮圖與預覽雙面板。
 */

export type { IconProps, IconComponent } from './shared';

// 通用 UI 圖示
export {
  IconBack,
  IconSettings,
  IconAlbum,
  IconLock,
  IconStar,
  IconTimer,
  IconHint,
  IconUndo,
  IconSound,
  IconMute,
  IconParticles,
  IconReduceMotion,
  IconPause,
  IconPlay,
  IconClose,
  IconCheck,
  IconChevronRight,
  IconCamera,
} from './ui-icons';

// 物件／關卡圖示
export {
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

// 解析器
export {
  ItemIcon,
  LevelIcon,
  resolveItemIcon,
  resolveLevelIcon,
  resolveItemColor,
  type ItemIconProps,
  type LevelIconProps,
  type ItemLike,
  type LevelLike,
} from './resolvers';

// 主題包大場景、英雄寬幅、關卡縮圖與預覽雙面板
export {
  PackArt,
  PackSceneArt,
  HeroStudyScene,
  LevelArtCluster,
  ScatterPreviewArt,
  NeatPreviewArt,
  type PackArtProps,
  type PackSceneArtProps,
  type LevelArtClusterProps,
  type ScenePalette,
} from './art';
