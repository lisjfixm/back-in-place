import { IconSvg, type IconProps } from './shared';
export { IconCamera } from './ui-icons';

/** 直立書本 */
export function IconBook(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M7 4.5h7.5A1.5 1.5 0 0 1 16 6v13H8.5A1.5 1.5 0 0 1 7 17.5z" />
      <path d="M7 4.5A1.5 1.5 0 0 0 5.5 6v13H7" />
      <path d="M10.5 8h3" />
    </IconSvg>
  );
}

/** 畫框／相框 */
export function IconFrame(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <rect x="8" y="8.5" width="8" height="7" rx="1" />
      <path d="m8.5 14.5 2.5-2.5 2 2 2.5-2.5" />
    </IconSvg>
  );
}

/** 鋼筆／鉛筆 */
export function IconPen(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M5.5 18.5l1-3.2L16.5 5.3a1.6 1.6 0 0 1 2.2 2.2L8.7 17.5z" />
      <path d="m14.5 7.5 2 2" />
      <path d="M4.5 19.5h4" />
    </IconSvg>
  );
}

/** 檯燈 */
export function IconLamp(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M8.5 4.5h7l1.5 5H7z" />
      <path d="M12 9.5v6" />
      <path d="M8.5 18.5h7" />
      <path d="M9.5 15.5h5" />
    </IconSvg>
  );
}

/** 馬克杯 */
export function IconMug(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M6 6.5h10v9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" />
      <path d="M16 8.5h1.8a2.2 2.2 0 0 1 0 4.4H16" />
      <path d="M9.5 3.5v1.5M12.5 3.5v1.5" />
    </IconSvg>
  );
}

/** 葉片（盆栽植株） */
export function IconPlant(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M12 12c-3 0-5.5-2-5.5-5.5C10 6.5 12 8 12 12z" />
      <path d="M12 12c3 0 5.5-2 5.5-5.5C14 6.5 12 8 12 12z" />
      <path d="M12 12v7" />
    </IconSvg>
  );
}

/** 陶盆盆栽 */
export function IconPlantPot(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M9 11h6l-1 6H10z" />
      <path d="M7.5 11h9" />
      <path d="M12 11c-2.5 0-4.5-1.8-4.5-4.5C10 6.5 12 8 12 11z" />
      <path d="M12 11c2.5 0 4.5-1.8 4.5-4.5C14 6.5 12 8 12 11z" />
    </IconSvg>
  );
}

/** 圓鐘 */
export function IconClock(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 8.5V12l2.5 1.5" />
    </IconSvg>
  );
}

/** 地毯 */
export function IconRug(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="3.5" y="7" width="17" height="10" rx="2" />
      <path d="M7 11h10M7 13.5h10" />
    </IconSvg>
  );
}

/** 書檔／書擋 */
export function IconBookend(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M6 18.5h12" />
      <path d="M7.5 6.5h4v12h-4z" />
      <path d="M14 8.5h3v10" />
    </IconSvg>
  );
}

/** 裝飾擺件（球飾） */
export function IconOrnament(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="13" r="5" />
      <path d="M12 5.5V8M9.5 18.5h5" />
    </IconSvg>
  );
}

/** 抽屜櫃 */
export function IconDrawer(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="5" y="5" width="14" height="14" rx="2" />
      <path d="M5 12h14" />
      <path d="M9.5 8.5h5M9.5 15.5h5" />
    </IconSvg>
  );
}

/** 窗簾 */
export function IconCurtain(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M5 4h14" />
      <path d="M7 4c0 5-1 9.5-2 16h5c1-6.5 1-11 0-16z" />
      <path d="M17 4c0 5 1 9.5 2 16h-5c-1-6.5-1-11 0-16z" />
    </IconSvg>
  );
}

/** 布料／織品 */
export function IconCloth(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M8 5.5 12 8l4-2.5 3 3-2.5 2.5 1 7h-11l1-7L5 8.5z" />
    </IconSvg>
  );
}

/** 抱枕／靠墊 */
export function IconCushion(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="4.5" y="6.5" width="15" height="11" rx="3" />
      <path d="m8 10 8 4M16 10l-8 4" />
    </IconSvg>
  );
}

/** 小雕像 */
export function IconFigurine(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="7" r="2.6" />
      <path d="M12 9.5c-2 0-3.5 1.5-3.5 3.5V18h7v-5c0-2-1.5-3.5-3.5-3.5z" />
    </IconSvg>
  );
}

/** 雕塑品 */
export function IconSculpture(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M10 4.5h4l1.5 6.5-3.5 3-3.5-3z" />
      <path d="M8 18.5h8M12 14v4.5" />
    </IconSvg>
  );
}

/** 鏡子 */
export function IconMirror(props: IconProps) {
  return (
    <IconSvg {...props}>
      <ellipse cx="12" cy="10" rx="4.5" ry="6" />
      <path d="M12 16v3M9 19h6" />
    </IconSvg>
  );
}

/** 尺 */
export function IconRuler(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M4.5 15.5 15.5 4.5l4 4L8.5 19.5z" />
      <path d="m9.5 10.5 1.5 1.5M12.5 7.5l1.5 1.5M7 13l1.5 1.5" />
    </IconSvg>
  );
}

/** 攤開的書 */
export function IconOpenBook(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M12 6.5C10.5 5 8 4.5 5 5v12c3-.5 5.5 0 7 1.5 1.5-1.5 4-2 7-1.5V5c-3-.5-5.5 0-7 1.5z" />
      <path d="M12 6.5v12" />
    </IconSvg>
  );
}

/** 橡皮擦 */
export function IconEraser(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="m6.5 15.5 6-9.5 5 3.5-6 9.5z" />
      <path d="M4.5 19.5h15" />
    </IconSvg>
  );
}

/** 信件 */
export function IconLetter(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="4.5" y="6" width="15" height="12" rx="2" />
      <path d="m5.5 8 6.5 4.5L18.5 8" />
    </IconSvg>
  );
}

/** 紙張／紙疊 */
export function IconPaper(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M7 3.5h7l3.5 3.5v13H7z" />
      <path d="M14 3.5V7h3.5" />
      <path d="M9.5 11h5M9.5 14h5" />
    </IconSvg>
  );
}

/** 剪刀 */
export function IconScissors(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="7" cy="7" r="2.4" />
      <circle cx="7" cy="17" r="2.4" />
      <path d="m8.6 8.6 7.4 8.4M8.6 15.4 16 7" />
    </IconSvg>
  );
}

/** 兜底方塊 */
export function IconGeneric(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="5" y="5" width="14" height="14" rx="2.5" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </IconSvg>
  );
}
