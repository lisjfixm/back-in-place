import type { ReactNode, SVGProps } from 'react';

/**
 * 圖示／插畫元件共用 props。
 * - size：像素邊長（正方形），預設 24
 * - className：外層 class，可用於尺寸／顏色覆寫
 * - title：無障礙名稱；省略時圖示標記為 presentation
 * - color：物件圖示主色（選填）；省略時由各圖示分類預設色兜底
 */
export type IconProps = {
  size?: number;
  className?: string;
  title?: string;
  color?: string;
} & Omit<SVGProps<SVGSVGElement>, 'size' | 'className' | 'color'>;

/**
 * 基礎 SVG 外層：24×24 viewBox，currentColor 描邊 1.8、圓角接點。
 * 實心標記由各圖示在自身 path 上以 fill 標註；object-icons 可傳 color 覆寫主色。
 */
export function IconSvg({ size = 24, className, title, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={className}
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/** 圖示元件型別（供解析器映射表使用） */
export type IconComponent = (props: IconProps) => ReactNode;

/* ---------------------------------------------------------------------------
 * 配色派生：hex 混色（淺色派生／深色描邊用），不依賴 CSS color-mix
 * ------------------------------------------------------------------------- */

function parseHex(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  const num = parseInt(v.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/** 把 hex 與目標色（RGB）依 amount（0–1）混合，回傳 #RRGGBB */
export function mixHex(hex: string, target: [number, number, number], amount: number): string {
  const [r, g, b] = parseHex(hex);
  const m = (a: number, t: number) => Math.round(a + (t - a) * amount);
  return `#${[m(r, target[0]), m(g, target[1]), m(b, target[2])]
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')}`;
}

/** 朝白色提亮（amount 越大越淺），用於書頁／杯內／盆缽等次要件 */
export function lightenHex(hex: string, amount = 0.6): string {
  return mixHex(hex, [255, 255, 255], amount);
}

/** 朝深褐壓暗（amount 越大越深），用於暗面與細節 */
export function darkenHex(hex: string, amount = 0.2): string {
  return mixHex(hex, [58, 48, 40], amount);
}
