interface StarRatingProps {
  /** 已取得星等（0–max） */
  stars: number;
  /** 星等上限，預設 3 */
  max?: number;
  /** 單顆星形尺寸（px），預設 18 */
  size?: number;
  /** 額外外層 class */
  className?: string;
}

/** 5 角星形路徑（viewBox 24×24） */
const STAR_PATH =
  'M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.45 6.19 20.4l1.11-6.47-4.7-4.58 6.5-.95z';

/**
 * 純 SVG 星等元件：實心成功色／空心柔邊色，不使用 emoji 或星星文字符號。
 */
export default function StarRating({ stars, max = 3, size = 18, className }: StarRatingProps) {
  const filled = Math.max(0, Math.min(max, Math.round(stars)));
  const gap = size * 0.12;
  const scale = size / 24;
  const totalWidth = size * max + gap * (max - 1);

  const starsView = Array.from({ length: max }, (_, i) => {
    const active = i < filled;
    return (
      <path
        key={i}
        d={STAR_PATH}
        transform={`translate(${i * (size + gap)} 0) scale(${scale})`}
        fill={active ? 'var(--success)' : 'var(--paper)'}
        stroke={active ? 'var(--success)' : 'var(--soft-shadow)'}
        strokeWidth={active ? 0 : 1.5 / scale}
        strokeLinejoin="round"
      />
    );
  });

  return (
    <svg
      className={className}
      role="img"
      aria-label={`星等 ${filled} / ${max}`}
      width={totalWidth}
      height={size}
      viewBox={`0 0 ${totalWidth} ${size}`}
      aria-hidden={false}
    >
      {starsView}
    </svg>
  );
}
