import { IconSvg, lightenHex, darkenHex, type IconProps } from './shared';
export { IconCamera } from './ui-icons';

/** 中性描邊色（與 currentColor 解耦，讓多色填充不被黑線壓住） */
const LINE = '#9C8A6E';

/** 各圖示分類預設主色（未傳 color 時兜底） */
const FALLBACK: Record<string, string> = {
  book: '#4A5A72',
  frame: '#8A6E57',
  pen: '#2E3A46',
  lamp: '#6E5A43',
  mug: '#C9D4D0',
  plant: '#7A8A5E',
  plantpot: '#A85C44',
  clock: '#D9D2C4',
  rug: '#B79B7A',
  bookend: '#7A5C3E',
  ornament: '#C9A86A',
  drawer: '#8A7A66',
  curtain: '#D8C6AC',
  cloth: '#B5654A',
  cushion: '#C7B299',
  figurine: '#8A7A66',
  sculpture: '#6E5A43',
  mirror: '#C9D4D0',
  ruler: '#C8B078',
  openbook: '#E8DCC2',
  eraser: '#C98A7A',
  letter: '#FBF6EC',
  paper: '#FBF6EC',
  scissors: '#7A8A8A',
  plate: '#E8DCC2',
  bowl: '#C98A5A',
  jar: '#D9C9A3',
  bottle: '#7A8A5E',
  pot: '#8A8F96',
  pan: '#6B6E75',
  spoon: '#6B5844',
  cutlery: '#8A8F96',
  board: '#B98A5E',
  tray: '#C9A86A',
  spatula: '#8A8F96',
  generic: '#C9B99A',
};

type Resolved = { main: string; light: string; dark: string };

function resolve(mainColor: string | undefined, key: string): Resolved {
  const main = mainColor ?? FALLBACK[key] ?? FALLBACK.generic;
  return { main, light: lightenHex(main, 0.66), dark: darkenHex(main, 0.18) };
}

/** 直立書本 */
export function IconBook(props: IconProps) {
  const { main, light } = resolve(props.color, 'book');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M7 4.5h7.5A1.5 1.5 0 0 1 16 6v13H8.5A1.5 1.5 0 0 1 7 17.5z" fill={main} />
      <path d="M7 4.5A1.5 1.5 0 0 0 5.5 6v13H7z" fill={light} />
      <path d="M10.5 8h3" stroke={darkenHex(main, 0.3)} strokeWidth={1.2} />
    </IconSvg>
  );
}

/** 畫框／相框 */
export function IconFrame(props: IconProps) {
  const { main, light } = resolve(props.color, 'frame');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="4" y="5" width="16" height="14" rx="2" fill={main} />
      <rect x="8" y="8.5" width="8" height="7" rx="1" fill={light} />
      <path d="m8.5 14.5 2.5-2.5 2 2 2.5-2.5" stroke={darkenHex(main, 0.25)} strokeWidth={1.2} />
    </IconSvg>
  );
}

/** 鋼筆／鉛筆 */
export function IconPen(props: IconProps) {
  const { main, light } = resolve(props.color, 'pen');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M5.5 18.5l1-3.2L16.5 5.3a1.6 1.6 0 0 1 2.2 2.2L8.7 17.5z" fill={main} />
      <path d="M5.5 18.5l1-3.2 1.6 1.6z" fill={light} />
      <path d="m14.5 7.5 2 2" stroke={light} strokeWidth={1.2} />
      <path d="M4.5 19.5h4" />
    </IconSvg>
  );
}

/** 檯燈 */
export function IconLamp(props: IconProps) {
  const { main, light } = resolve(props.color, 'lamp');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M8.5 4.5h7l1.5 5H7z" fill={main} />
      <path d="M9.5 7h5l.6 2H8.9z" fill={light} />
      <path d="M12 9.5v6" />
      <path d="M8.5 18.5h7" />
      <path d="M9.5 15.5h5" />
    </IconSvg>
  );
}

/** 馬克杯 */
export function IconMug(props: IconProps) {
  const { main, light } = resolve(props.color, 'mug');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M6 6.5h10v9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill={main} />
      <path d="M6 6.5h10v2H6z" fill={light} />
      <path d="M16 8.5h1.8a2.2 2.2 0 0 1 0 4.4H16" fill="none" />
      <path d="M9.5 3.5v1.5M12.5 3.5v1.5" stroke={darkenHex(main, 0.2)} />
    </IconSvg>
  );
}

/** 葉片（盆栽植株） */
export function IconPlant(props: IconProps) {
  const { main, light } = resolve(props.color, 'plant');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M12 12c-3 0-5.5-2-5.5-5.5C10 6.5 12 8 12 12z" fill={main} />
      <path d="M12 12c3 0 5.5-2 5.5-5.5C14 6.5 12 8 12 12z" fill={light} />
      <path d="M12 12v7" />
    </IconSvg>
  );
}

/** 陶盆盆栽 */
export function IconPlantPot(props: IconProps) {
  const { main, light, dark } = resolve(props.color, 'plantpot');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M12 11c-2.5 0-4.5-1.8-4.5-4.5C10 6.5 12 8 12 11z" fill={main} />
      <path d="M12 11c2.5 0 4.5-1.8 4.5-4.5C14 6.5 12 8 12 11z" fill={light} />
      <path d="M9 11h6l-1 6H10z" fill={dark} />
      <path d="M7.5 11h9" />
    </IconSvg>
  );
}

/** 圓鐘 */
export function IconClock(props: IconProps) {
  const { main, light } = resolve(props.color, 'clock');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <circle cx="12" cy="12" r="7.5" fill={main} />
      <circle cx="12" cy="12" r="5.4" fill={light} />
      <path d="M12 8.5V12l2.5 1.5" stroke={darkenHex(main, 0.3)} strokeWidth={1.4} />
    </IconSvg>
  );
}

/** 地毯 */
export function IconRug(props: IconProps) {
  const { main, light } = resolve(props.color, 'rug');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="3.5" y="7" width="17" height="10" rx="2" fill={main} />
      <rect x="6" y="9.3" width="12" height="5.4" rx="1.2" fill={light} />
      <path d="M7 11h10M7 13.5h10" stroke={darkenHex(main, 0.2)} strokeWidth={1} />
    </IconSvg>
  );
}

/** 書檔／書擋 */
export function IconBookend(props: IconProps) {
  const { main, light } = resolve(props.color, 'bookend');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M6 18.5h12" />
      <path d="M7.5 6.5h4v12h-4z" fill={main} />
      <path d="M14 8.5h3v10" fill={light} />
    </IconSvg>
  );
}

/** 裝飾擺件（球飾） */
export function IconOrnament(props: IconProps) {
  const { main, light } = resolve(props.color, 'ornament');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <circle cx="12" cy="13" r="5" fill={main} />
      <path d="M9.5 11.5c.6-1.4 1.8-2.2 3.2-2.2" stroke={light} strokeWidth={1.2} />
      <path d="M12 5.5V8M9.5 18.5h5" />
    </IconSvg>
  );
}

/** 抽屜櫃 */
export function IconDrawer(props: IconProps) {
  const { main, light } = resolve(props.color, 'drawer');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="5" y="5" width="14" height="14" rx="2" fill={main} />
      <path d="M5 12h14" />
      <rect x="7" y="7" width="10" height="3.4" rx="1" fill={light} />
      <rect x="7" y="13.6" width="10" height="3.4" rx="1" fill={light} />
      <path d="M9.5 8.7h5M9.5 15.3h5" stroke={darkenHex(main, 0.25)} strokeWidth={1.1} />
    </IconSvg>
  );
}

/** 窗簾 */
export function IconCurtain(props: IconProps) {
  const { main, light } = resolve(props.color, 'curtain');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M5 4h14" />
      <path d="M7 4c0 5-1 9.5-2 16h5c1-6.5 1-11 0-16z" fill={main} />
      <path d="M17 4c0 5 1 9.5 2 16h-5c-1-6.5-1-11 0-16z" fill={light} />
    </IconSvg>
  );
}

/** 布料／織品 */
export function IconCloth(props: IconProps) {
  const { main, light } = resolve(props.color, 'cloth');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M8 5.5 12 8l4-2.5 3 3-2.5 2.5 1 7h-11l1-7L5 8.5z" fill={main} />
      <path d="M12 8l4-2.5 3 3-2.5 2.5 1 7h-5z" fill={light} />
    </IconSvg>
  );
}

/** 抱枕／靠墊 */
export function IconCushion(props: IconProps) {
  const { main, light } = resolve(props.color, 'cushion');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="4.5" y="6.5" width="15" height="11" rx="3" fill={main} />
      <rect x="6.5" y="8.5" width="11" height="7" rx="2" fill={light} />
      <path d="m8 10 8 4M16 10l-8 4" stroke={darkenHex(main, 0.2)} strokeWidth={1.1} />
    </IconSvg>
  );
}

/** 小雕像 */
export function IconFigurine(props: IconProps) {
  const { main, light } = resolve(props.color, 'figurine');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <circle cx="12" cy="7" r="2.6" fill={main} />
      <path d="M12 9.5c-2 0-3.5 1.5-3.5 3.5V18h7v-5c0-2-1.5-3.5-3.5-3.5z" fill={light} />
    </IconSvg>
  );
}

/** 雕塑品 */
export function IconSculpture(props: IconProps) {
  const { main, light } = resolve(props.color, 'sculpture');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M10 4.5h4l1.5 6.5-3.5 3-3.5-3z" fill={main} />
      <path d="M10 4.5h4l.6 2.6-2.6 1.4-2.6-1.4z" fill={light} />
      <path d="M8 18.5h8M12 14v4.5" />
    </IconSvg>
  );
}

/** 鏡子 */
export function IconMirror(props: IconProps) {
  const { main, light } = resolve(props.color, 'mirror');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <ellipse cx="12" cy="10" rx="4.5" ry="6" fill={main} />
      <ellipse cx="12" cy="10" rx="3" ry="4.5" fill={light} />
      <path d="M12 16v3M9 19h6" />
    </IconSvg>
  );
}

/** 尺 */
export function IconRuler(props: IconProps) {
  const { main, light } = resolve(props.color, 'ruler');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M4.5 15.5 15.5 4.5l4 4L8.5 19.5z" fill={main} />
      <path d="m9.5 10.5 1.5 1.5M12.5 7.5l1.5 1.5M7 13l1.5 1.5" stroke={light} strokeWidth={1.2} />
    </IconSvg>
  );
}

/** 攤開的書 */
export function IconOpenBook(props: IconProps) {
  const { main, light } = resolve(props.color, 'openbook');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M12 6.5C10.5 5 8 4.5 5 5v12c3-.5 5.5 0 7 1.5 1.5-1.5 4-2 7-1.5V5c-3-.5-5.5 0-7 1.5z" fill={main} />
      <path d="M12 6.5C10.5 5 8 4.5 5 5v12c3-.5 5.5 0 7 1.5z" fill={light} />
      <path d="M12 6.5v12" />
    </IconSvg>
  );
}

/** 橡皮擦 */
export function IconEraser(props: IconProps) {
  const { main, light } = resolve(props.color, 'eraser');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="m6.5 15.5 6-9.5 5 3.5-6 9.5z" fill={main} />
      <path d="m12.5 6 5 3.5-1.4 1.2-5-3.5z" fill={light} />
      <path d="M4.5 19.5h15" />
    </IconSvg>
  );
}

/** 信件 */
export function IconLetter(props: IconProps) {
  const { main, light } = resolve(props.color, 'letter');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="4.5" y="6" width="15" height="12" rx="2" fill={main} />
      <path d="m5.5 8 6.5 4.5L18.5 8" fill={light} />
    </IconSvg>
  );
}

/** 紙張／紙疊 */
export function IconPaper(props: IconProps) {
  const { main, dark } = resolve(props.color, 'paper');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M7 3.5h7l3.5 3.5v13H7z" fill={main} />
      <path d="M14 3.5V7h3.5" fill={lightenHex(main, 0.8)} />
      <path d="M9.5 11h5M9.5 14h5" stroke={dark} strokeWidth={1.1} />
    </IconSvg>
  );
}

/** 剪刀 */
export function IconScissors(props: IconProps) {
  const { main, light } = resolve(props.color, 'scissors');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <circle cx="7" cy="7" r="2.4" fill={light} />
      <circle cx="7" cy="17" r="2.4" fill={light} />
      <path d="m8.6 8.6 7.4 8.4M8.6 15.4 16 7" stroke={main} strokeWidth={1.6} />
    </IconSvg>
  );
}

/** 餐盤 */
export function IconPlate(props: IconProps) {
  const { main, light } = resolve(props.color, 'plate');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <circle cx="12" cy="12" r="7.5" fill={main} />
      <circle cx="12" cy="12" r="4.6" fill={light} />
    </IconSvg>
  );
}

/** 碗 */
export function IconBowl(props: IconProps) {
  const { main, light } = resolve(props.color, 'bowl');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M4.5 10h15a7.5 7.5 0 0 1-15 0z" fill={main} />
      <path d="M4.5 10h15a7.5 7.5 0 0 1-15 0z" fill={light} opacity="0.55" />
      <path d="M9.5 18h5" />
    </IconSvg>
  );
}

/** 密封罐 */
export function IconJar(props: IconProps) {
  const { main, light } = resolve(props.color, 'jar');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="7" y="7" width="10" height="11" rx="2" fill={main} />
      <path d="M6.5 7h11v2.5h-11z" fill={light} />
      <path d="M9.5 12h5" stroke={darkenHex(main, 0.2)} strokeWidth={1.2} />
    </IconSvg>
  );
}

/** 窄身瓶 */
export function IconBottle(props: IconProps) {
  const { main, light } = resolve(props.color, 'bottle');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M10.5 4.5h3V8l1.5 2.5V18a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 18v-7.5L10.5 8z" fill={main} />
      <path d="M9.5 12h5v6a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 9.5 18z" fill={light} opacity="0.5" />
      <path d="M10.5 4.5h3" />
    </IconSvg>
  );
}

/** 湯鍋 */
export function IconPot(props: IconProps) {
  const { main, light } = resolve(props.color, 'pot');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="6" y="9" width="12" height="8" rx="2" fill={main} />
      <path d="M4 11h2M18 11h2" />
      <path d="M8 9h8l-1-2.5H9z" fill={light} />
      <circle cx="12" cy="5.5" r="1.2" fill={light} />
    </IconSvg>
  );
}

/** 平底鍋 */
export function IconPan(props: IconProps) {
  const { main, light } = resolve(props.color, 'pan');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <circle cx="10" cy="13" r="5.5" fill={main} />
      <circle cx="10" cy="13" r="3.2" fill={light} />
      <path d="m14.5 9.5 4-4" />
    </IconSvg>
  );
}

/** 湯匙 */
export function IconSpoon(props: IconProps) {
  const { main, light } = resolve(props.color, 'spoon');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <ellipse cx="12" cy="7" rx="3" ry="4" fill={main} />
      <path d="M12 11v9" />
      <path d="M10.5 6.5c.5-1.2 1.5-1.9 2.5-1.9" stroke={light} strokeWidth={1.2} />
    </IconSvg>
  );
}

/** 餐具（叉／匙） */
export function IconCutlery(props: IconProps) {
  const { main, light } = resolve(props.color, 'cutlery');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M8 4v6M6.5 4v4a1.5 1.5 0 0 0 3 0V4M8 10v10" stroke={main} strokeWidth={1.6} />
      <ellipse cx="15.5" cy="7" rx="2.4" ry="3.4" fill={light} />
      <path d="M15.5 10.5V20" />
    </IconSvg>
  );
}

/** 砧板 */
export function IconCuttingBoard(props: IconProps) {
  const { main, light } = resolve(props.color, 'board');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="6" y="4.5" width="12" height="15" rx="2.5" fill={main} />
      <circle cx="12" cy="7.5" r="1.4" fill={light} />
      <path d="M8.5 12h7M8.5 15h7" stroke={darkenHex(main, 0.2)} strokeWidth={1.1} />
    </IconSvg>
  );
}

/** 托盤 */
export function IconTray(props: IconProps) {
  const { main, light } = resolve(props.color, 'tray');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="4" y="8" width="16" height="9" rx="2" fill={main} />
      <rect x="6.5" y="10.5" width="11" height="4" rx="1" fill={light} />
    </IconSvg>
  );
}

/** 鍋鏟 */
export function IconSpatula(props: IconProps) {
  const { main, light } = resolve(props.color, 'spatula');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <path d="M12 4v9" />
      <rect x="9.5" y="13" width="5" height="6" rx="1" fill={main} />
      <path d="M10.5 15.5h3" stroke={light} strokeWidth={1.2} />
    </IconSvg>
  );
}

/** 兜底方塊 */
export function IconGeneric(props: IconProps) {
  const { main, light } = resolve(props.color, 'generic');
  return (
    <IconSvg {...props} stroke={LINE} strokeWidth={1.5}>
      <rect x="5" y="5" width="14" height="14" rx="2.5" fill={main} />
      <circle cx="12" cy="12" r="1.6" fill={light} stroke="none" />
    </IconSvg>
  );
}
