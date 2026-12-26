import { IconSvg, type IconProps } from './shared';

/** 返回箭頭 */
export function IconBack(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M14.5 5.5 8 12l6.5 6.5" />
      <path d="M8 12h11" />
    </IconSvg>
  );
}

/** 齒輪 */
export function IconSettings(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4" />
      <path d="m5.5 5.5 1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
    </IconSvg>
  );
}

/** 相簿 */
export function IconAlbum(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <circle cx="12" cy="12" r="3.5" />
      <path d="M7 4.5h10" />
    </IconSvg>
  );
}

/** 鎖頭 */
export function IconLock(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="5.5" y="10.5" width="13" height="9" rx="2" />
      <path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" />
      <circle cx="12" cy="15" r="1.1" fill="currentColor" stroke="none" />
    </IconSvg>
  );
}

/** 五角星（路徑與 StarRating 一致） */
export function IconStar(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path
        d="M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.45 6.19 20.4l1.11-6.47-4.7-4.58 6.5-.95z"
        fill="currentColor"
      />
    </IconSvg>
  );
}

/** 時鐘 */
export function IconTimer(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9.5V13l2.5 1.8" />
      <path d="M9.5 2.8h5" />
    </IconSvg>
  );
}

/** 燈泡（提示） */
export function IconHint(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M9.5 17.5h5M10.2 20.5h3.6" />
      <path d="M12 3.5a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3.5z" />
    </IconSvg>
  );
}

/** 還原彎箭頭 */
export function IconUndo(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M8.5 8.5 4 12l4.5 3.5" />
      <path d="M4 12h10a5 5 0 0 1 0 10h-2" />
    </IconSvg>
  );
}

/** 喇叭（有聲） */
export function IconSound(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" stroke="none" />
      <path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7.5a6.5 6.5 0 0 1 0 9" />
    </IconSvg>
  );
}

/** 喇叭斜線（靜音） */
export function IconMute(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" stroke="none" />
      <path d="m15.5 9.5 5 5M20.5 9.5l-5 5" />
    </IconSvg>
  );
}

/** 三點煙囪（粒子） */
export function IconParticles(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="8" cy="16" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="16" cy="8" r="1.6" fill="currentColor" stroke="none" />
    </IconSvg>
  );
}

/** 停止動態：圓加斜線 */
export function IconReduceMotion(props: IconProps) {
  return (
    <IconSvg {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m6 6 12 12" />
    </IconSvg>
  );
}

/** 暫停兩豎 */
export function IconPause(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="7" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.4" y="5" width="3.6" height="14" rx="1" fill="currentColor" stroke="none" />
    </IconSvg>
  );
}

/** 播放三角 */
export function IconPlay(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="M8 5.5v13l10-6.5z" fill="currentColor" />
    </IconSvg>
  );
}

/** 叉 */
export function IconClose(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="m6 6 12 12M18 6 6 18" />
    </IconSvg>
  );
}

/** 勾 */
export function IconCheck(props: IconProps) {
  return (
    <IconSvg {...props} strokeWidth={2}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </IconSvg>
  );
}

/** 右箭頭 Chevron */
export function IconChevronRight(props: IconProps) {
  return (
    <IconSvg {...props}>
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </IconSvg>
  );
}

/** 相機（通用 UI 與物件圖示共用） */
export function IconCamera(props: IconProps) {
  return (
    <IconSvg {...props}>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2.5" />
      <circle cx="12" cy="13.5" r="3.4" />
      <path d="M8.5 7.5 10 5h4l1.5 2.5" />
    </IconSvg>
  );
}
