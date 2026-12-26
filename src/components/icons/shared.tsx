import type { ReactNode, SVGProps } from 'react';

/**
 * 圖示／插畫元件共用 props。
 * - size：像素邊長（正方形），預設 24
 * - className：外層 class，可用於尺寸／顏色覆寫
 * - title：無障礙名稱；省略時圖示標記為 presentation
 */
export type IconProps = {
  size?: number;
  className?: string;
  title?: string;
} & Omit<SVGProps<SVGSVGElement>, 'size' | 'className'>;

/**
 * 基礎 SVG 外層：24×24 viewBox，currentColor 描邊 1.8、圓角接點。
 * 實心標記由各圖示在自身 path 上以 fill="currentColor" 標註。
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
