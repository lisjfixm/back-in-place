/**
 * 圖示／插畫元件庫匯出入口。
 * 通用 UI 圖示、物件圖示、解析器（ItemIcon／LevelIcon）、主題包插畫與英雄小景。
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
  IconGeneric,
} from './object-icons';

// 解析器
export {
  ItemIcon,
  LevelIcon,
  resolveItemIcon,
  resolveLevelIcon,
  type ItemIconProps,
  type LevelIconProps,
  type ItemLike,
  type LevelLike,
} from './resolvers';

// 主題包插畫與英雄小景
export { PackArt, HeroStudyScene, type PackArtProps } from './art';
