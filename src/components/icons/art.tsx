import type { ReactNode } from 'react';
import { lightenHex, darkenHex } from './shared';
import {
  ItemIcon,
  resolveItemIcon,
  resolveItemColor,
  type ItemLike,
  type LevelLike,
} from './resolvers';

/**
 * 主題包大場景插畫、主選單英雄寬幅、關卡縮圖與預覽雙面板。
 * 圓角平塊＋細描邊（stroke 1.2–1.8），暖色低模調；純內聯 SVG，不打包點陣素材。
 * 配色由 Pack.theme.palette 協調；缺省以各包兜底色補上。
 */

export type ScenePalette = { background: string; accent: string; ink: string };

const FALLBACK_PALETTE: Record<string, ScenePalette> = {
  'pack-study': { background: '#F2E8D5', accent: '#A67B4B', ink: '#3B2F23' },
  'pack-kitchen': { background: '#FBF1D9', accent: '#E0A23C', ink: '#3A322A' },
  'pack-studio': { background: '#E9E4D6', accent: '#B5624A', ink: '#3A322A' },
  'pack-bedroom': { background: '#F3E6E2', accent: '#9C7FA8', ink: '#3A322A' },
  'pack-shop': { background: '#ECE5D4', accent: '#C8623C', ink: '#3A322A' },
  'pack-bathroom': { background: '#E6EEEC', accent: '#9FC8BC', ink: '#3A322A' },
};

const SHORT_KEY: Record<string, string> = {
  study: 'pack-study',
  kitchen: 'pack-kitchen',
  studio: 'pack-studio',
  bedroom: 'pack-bedroom',
  shop: 'pack-shop',
  bathroom: 'pack-bathroom',
};

/** 場景道具固定暖色盤（讓六包不致同一暖色平塊） */
const PROP_COLORS = [
  '#2B3A55',
  '#B5654A',
  '#4A6B4F',
  '#D9C9A3',
  '#6B4A2F',
  '#7A8A5E',
  '#C9A86A',
  '#8A6E57',
];

function resolvePalette(palette: ScenePalette | undefined, packId: string): ScenePalette {
  return palette ?? FALLBACK_PALETTE[packId] ?? FALLBACK_PALETTE['pack-study'];
}

type SceneProps = { p: ScenePalette };

/* ---------------------------------------------------------------------------
 * 場景 SVG 外層
 * ------------------------------------------------------------------------- */

function SceneSvg({
  vb,
  size,
  className,
  title,
  ink,
  children,
}: {
  vb: string;
  size?: number;
  className?: string;
  title?: string;
  ink: string;
  children: ReactNode;
}) {
  const parts = vb.split(' ').map(Number);
  const vw = parts[2];
  const vh = parts[3];
  const width = size ? size : '100%';
  const height = size ? Math.round((size * vh) / vw) : '100%';
  return (
    <svg
      viewBox={vb}
      width={width}
      height={height}
      fill="none"
      stroke="#9C8A6E"
      strokeWidth={1.2}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={className}
      role={title ? 'img' : 'presentation'}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      data-ink={ink}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/* ---------------------------------------------------------------------------
 * 六包 96×72 場景
 * ------------------------------------------------------------------------- */

function StudyScene({ p }: SceneProps) {
  const wood = lightenHex(p.accent, 0.55);
  const woodDeep = darkenHex(p.accent, 0.18);
  return (
    <>
      <rect x="0" y="0" width="96" height="72" fill={p.background} stroke="none" />
      <rect x="0" y="56" width="96" height="16" fill={lightenHex(p.background, 0.14)} stroke="none" />
      <rect x="10" y="10" width="54" height="44" rx="2.5" fill={wood} />
      <rect x="10" y="27" width="54" height="1.6" fill={woodDeep} stroke="none" />
      <rect x="10" y="44" width="54" height="1.6" fill={woodDeep} stroke="none" />
      {/* 上層書本高低錯落 */}
      <rect x="13" y="13" width="3" height="14" rx="0.5" fill={PROP_COLORS[0]} />
      <rect x="17" y="12" width="3.4" height="15" rx="0.5" fill={PROP_COLORS[4]} />
      <rect x="21.4" y="14" width="3" height="13" rx="0.5" fill={PROP_COLORS[3]} />
      <rect x="25.4" y="12.5" width="3.2" height="14.5" rx="0.5" fill={PROP_COLORS[2]} />
      <rect x="29.6" y="13.5" width="3" height="13.5" rx="0.5" fill="#4A5A72" />
      {/* 中層書本＋盆栽 */}
      <rect x="13" y="30" width="3.2" height="12" rx="0.5" fill={PROP_COLORS[1]} />
      <rect x="17.2" y="31" width="3" height="11" rx="0.5" fill={PROP_COLORS[5]} />
      <path d="M28 44l1.2-5.6h4.6L35 44z" fill={PROP_COLORS[6]} />
      <path d="M30.3 38.4c-2 0-3.4-1.4-3.4-3.4 2.2.4 3.4 1.4 3.4 3.4z" fill={PROP_COLORS[5]} />
      <path d="M30.3 38.4c2 0 3.4-1.4 3.4-3.4-2.2.4-3.4 1.4-3.4 3.4z" fill={darkenHex(PROP_COLORS[5], 0.1)} />
      {/* 擺件球飾 */}
      <circle cx="46" cy="37" r="3.2" fill={PROP_COLORS[6]} />
      <path d="M46 33.8V32" />
      {/* 右側檯燈與地毯 */}
      <path d="M70 18h9l1.6 5H68.4z" fill={PROP_COLORS[2]} />
      <path d="M74.5 23v12M71 35h7" />
      <rect x="18" y="60" width="52" height="7" rx="3" fill={lightenHex(p.accent, 0.32)} />
      <rect x="28" y="62.2" width="32" height="2" rx="1" fill={darkenHex(p.accent, 0.12)} stroke="none" />
    </>
  );
}

function KitchenScene({ p }: SceneProps) {
  const wood = lightenHex(p.accent, 0.5);
  const woodDeep = darkenHex(p.accent, 0.2);
  return (
    <>
      <rect x="0" y="0" width="96" height="72" fill={p.background} stroke="none" />
      <rect x="0" y="54" width="96" height="18" fill={lightenHex(p.background, 0.14)} stroke="none" />
      {/* 掛桿與鍋具 */}
      <rect x="10" y="14" width="76" height="1.8" fill={woodDeep} stroke="none" />
      <path d="M24 15.8v3" />
      <circle cx="24" cy="24" r="4.2" fill="#8A7A66" />
      <path d="M24 19.8v-2" />
      <path d="M40 15.8v3" />
      <path d="M37.5 19h5l-1 7h-3z" fill={PROP_COLORS[2]} />
      {/* 層架與杯罐 */}
      <rect x="10" y="32" width="76" height="1.8" fill={wood} stroke="none" />
      <rect x="14" y="22" width="6" height="10" rx="1" fill="#C9D4D0" />
      <rect x="14" y="20.8" width="6" height="1.4" rx="0.4" fill={woodDeep} stroke="none" />
      <rect x="24" y="20" width="6" height="12" rx="1" fill={p.accent} />
      <rect x="35" y="19" width="4.6" height="13" rx="1" fill="#A66B5A" />
      <rect x="44" y="21" width="5.4" height="11" rx="1" fill={PROP_COLORS[3]} />
      {/* 下層櫃台與抹布 */}
      <rect x="10" y="50" width="76" height="4" rx="1" fill={wood} />
      <rect x="62" y="40" width="9" height="10" rx="1" fill={PROP_COLORS[0]} />
      <path d="M62 40h9l-1.2 4h-6.6z" fill={PROP_COLORS[3]} stroke="none" />
    </>
  );
}

function StudioScene({ p }: SceneProps) {
  const board = lightenHex(p.background, 0.12);
  const wood = lightenHex(p.accent, 0.5);
  return (
    <>
      <rect x="0" y="0" width="96" height="72" fill={p.background} stroke="none" />
      <rect x="0" y="54" width="96" height="18" fill={lightenHex(p.background, 0.14)} stroke="none" />
      <rect x="12" y="10" width="54" height="34" rx="2.5" fill={board} />
      {/* 掛鋸 */}
      <path d="M18 20h12l-3 6h-9z" fill={PROP_COLORS[0]} />
      <path d="M18 20l-2 6" />
      {/* 鉗子 */}
      <path d="M36 18l4 8M42 18l-4 8" stroke={PROP_COLORS[1]} strokeWidth="2" />
      <circle cx="39" cy="24" r="1.4" fill={PROP_COLORS[6]} />
      {/* 螺絲起子 */}
      <path d="M52 17l3 9" stroke={PROP_COLORS[2]} strokeWidth="2.2" />
      <path d="M50.8 15.5l3.6 1.4" stroke={wood} strokeWidth="2" />
      {/* 零件盒 */}
      <rect x="14" y="52" width="16" height="12" rx="1.5" fill={wood} />
      <rect x="36" y="52" width="16" height="12" rx="1.5" fill={wood} />
      <circle cx="20" cy="58" r="1.8" fill={PROP_COLORS[6]} />
      <circle cx="26" cy="58" r="1.8" fill={PROP_COLORS[0]} />
      <rect x="40" y="56" width="8" height="2" rx="1" fill={PROP_COLORS[3]} />
    </>
  );
}

function BedroomScene({ p }: SceneProps) {
  const wood = lightenHex(p.accent, 0.5);
  const blanket = lightenHex(p.accent, 0.28);
  return (
    <>
      <rect x="0" y="0" width="96" height="72" fill={p.background} stroke="none" />
      <rect x="0" y="56" width="96" height="16" fill={lightenHex(p.background, 0.14)} stroke="none" />
      {/* 窗簾 */}
      <path d="M10 6h4M10 6c0 6-.8 12-1.6 18h4c.8-6 .8-12 0-18z" fill={wood} />
      <path d="M84 6h-4M84 6c0 6 .8 12 1.6 18h-4c-.8-6-.8-12 0-18z" fill={wood} />
      {/* 床頭板 */}
      <rect x="10" y="22" width="5" height="30" rx="1.5" fill={darkenHex(p.accent, 0.15)} />
      {/* 床墊＋枕頭＋被毯 */}
      <rect x="15" y="36" width="62" height="15" rx="3" fill="#FBF6EC" />
      <rect x="19" y="29" width="16" height="8" rx="2" fill="#C7B299" />
      <rect x="44" y="36" width="33" height="15" rx="3" fill={blanket} />
      <rect x="44" y="36" width="33" height="4" rx="2" fill={lightenHex(blanket, 0.3)} stroke="none" />
      {/* 床頭櫃 */}
      <rect x="79" y="36" width="10" height="15" rx="1.5" fill={wood} />
      <circle cx="84" cy="43" r="1.2" fill={darkenHex(p.accent, 0.2)} />
    </>
  );
}

function ShopScene({ p }: SceneProps) {
  const wood = lightenHex(p.accent, 0.5);
  const woodDeep = darkenHex(p.accent, 0.18);
  return (
    <>
      <rect x="0" y="0" width="96" height="72" fill={p.background} stroke="none" />
      <rect x="0" y="56" width="96" height="16" fill={lightenHex(p.background, 0.14)} stroke="none" />
      {/* 雙層貨架 */}
      <rect x="10" y="22" width="76" height="1.8" fill={woodDeep} stroke="none" />
      <rect x="10" y="42" width="76" height="1.8" fill={woodDeep} stroke="none" />
      {/* 上層商品盒 */}
      <rect x="14" y="12" width="9" height="10" rx="1" fill={PROP_COLORS[1]} />
      <rect x="27" y="10" width="9" height="12" rx="1" fill={PROP_COLORS[3]} />
      <rect x="40" y="13" width="9" height="9" rx="1" fill={PROP_COLORS[5]} />
      <rect x="53" y="11" width="9" height="11" rx="1" fill={PROP_COLORS[0]} />
      <rect x="66" y="12" width="9" height="10" rx="1" fill={PROP_COLORS[6]} />
      {/* 下層商品盒＋標價牌 */}
      <rect x="16" y="32" width="11" height="10" rx="1" fill={PROP_COLORS[3]} />
      <rect x="33" y="31" width="11" height="11" rx="1" fill={PROP_COLORS[0]} />
      <rect x="50" y="33" width="11" height="9" rx="1" fill={PROP_COLORS[2]} />
      <rect x="66" y="32" width="10" height="10" rx="1" fill={PROP_COLORS[1]} />
      <path d="M20 30v-3M37 30v-3M54 30v-3" stroke={woodDeep} strokeWidth="1.2" />
      <rect x="18" y="25" width="5" height="3.4" rx="0.6" fill={p.accent} />
      <rect x="35" y="25" width="5" height="3.4" rx="0.6" fill={p.accent} />
    </>
  );
}

function BathroomScene({ p }: SceneProps) {
  const wood = lightenHex(p.accent, 0.45);
  return (
    <>
      <rect x="0" y="0" width="96" height="72" fill={p.background} stroke="none" />
      <rect x="0" y="56" width="96" height="16" fill={lightenHex(p.background, 0.16)} stroke="none" />
      {/* 層架 */}
      <rect x="12" y="28" width="72" height="1.8" fill={wood} stroke="none" />
      {/* 瓶罐 */}
      <rect x="18" y="16" width="6" height="12" rx="1" fill="#C9D4D0" />
      <rect x="19.4" y="14.6" width="3.2" height="1.4" rx="0.4" fill="#6B8F84" stroke="none" />
      <rect x="30" y="18" width="5.4" height="10" rx="1" fill="#FBF6EC" />
      <rect x="31.2" y="16.6" width="3" height="1.4" rx="0.4" fill="#6B8F84" stroke="none" />
      <rect x="41" y="15" width="5" height="13" rx="1" fill={p.accent} />
      {/* 摺疊毛巾 */}
      <rect x="60" y="22" width="18" height="5" rx="1.2" fill={PROP_COLORS[3]} />
      <rect x="60" y="17" width="18" height="5" rx="1.2" fill={PROP_COLORS[5]} />
      <rect x="60" y="12" width="18" height="5" rx="1.2" fill="#FBF6EC" />
      {/* 下層收納盒 */}
      <rect x="18" y="52" width="16" height="11" rx="1.5" fill={wood} />
      <rect x="42" y="52" width="16" height="11" rx="1.5" fill={wood} />
    </>
  );
}

function GenericScene({ p }: SceneProps) {
  const wood = lightenHex(p.accent, 0.5);
  return (
    <>
      <rect x="0" y="0" width="96" height="72" fill={p.background} stroke="none" />
      <rect x="18" y="16" width="60" height="40" rx="3" fill={wood} />
      <path d="M30 30h36M30 40h36" stroke={darkenHex(p.accent, 0.18)} strokeWidth="1.4" />
    </>
  );
}

const PACK_SCENE: Record<string, (props: SceneProps) => ReactNode> = {
  'pack-study': StudyScene,
  'pack-kitchen': KitchenScene,
  'pack-studio': StudioScene,
  'pack-bedroom': BedroomScene,
  'pack-shop': ShopScene,
  'pack-bathroom': BathroomScene,
};

const ART_ALIAS: Record<string, (props: SceneProps) => ReactNode> = {
  study: StudyScene,
  kitchen: KitchenScene,
  studio: StudioScene,
  bedroom: BedroomScene,
  shop: ShopScene,
  bathroom: BathroomScene,
};

export type PackSceneArtProps = {
  packId: string;
  palette?: ScenePalette;
  /** 插畫覆寫 key（省略依 packId 解析） */
  art?: string;
  size?: number;
  className?: string;
  title?: string;
};

/** 主題包 96×72 大場景插畫；未知 packId 兜底通用木櫃圖案。 */
export function PackSceneArt({ packId, palette, art, size, className, title }: PackSceneArtProps) {
  const p = resolvePalette(palette, packId);
  const Scene = ART_ALIAS[art ?? ''] ?? PACK_SCENE[packId] ?? GenericScene;
  return (
    <SceneSvg vb="0 0 96 72" size={size} className={className} title={title} ink={p.ink}>
      <Scene p={p} />
    </SceneSvg>
  );
}

/* ---------------------------------------------------------------------------
 * 向後相容：PackArt 舊簽名保留，內部轉包到 PackSceneArt
 * ------------------------------------------------------------------------- */

export type PackArtProps = {
  packId: string;
  art?: string;
  size?: number;
  className?: string;
  title?: string;
};

/** 主題包插畫（舊匯出，簽名不變）；實際渲染交由 PackSceneArt。 */
export function PackArt({ packId, art, size, className, title }: PackArtProps) {
  return <PackSceneArt packId={packId} art={art} size={size} className={className} title={title} />;
}

/* ---------------------------------------------------------------------------
 * 主選單英雄寬幅（160×72）：書房整面書架＋窗光暖暈＋盆栽檯燈地毯
 * ------------------------------------------------------------------------- */

function HeroScene({ p }: SceneProps) {
  const wood = lightenHex(p.accent, 0.55);
  const woodDeep = darkenHex(p.accent, 0.18);
  return (
    <>
      <rect x="0" y="0" width="160" height="72" fill={p.background} stroke="none" />
      <rect x="0" y="56" width="160" height="16" fill={lightenHex(p.background, 0.14)} stroke="none" />
      {/* 窗光暖暈 */}
      <circle cx="132" cy="18" r="17" fill="#F6E3B8" opacity="0.65" stroke="none" />
      {/* 書架主體 */}
      <rect x="14" y="8" width="110" height="46" rx="3" fill={wood} />
      <rect x="14" y="30" width="110" height="1.8" fill={woodDeep} stroke="none" />
      {/* 上層書本 */}
      <rect x="18" y="12" width="3.6" height="15" rx="0.5" fill={PROP_COLORS[0]} />
      <rect x="22.6" y="11" width="4" height="16" rx="0.5" fill={PROP_COLORS[4]} />
      <rect x="27.6" y="13" width="3.6" height="14" rx="0.5" fill={PROP_COLORS[3]} />
      <rect x="32.2" y="11.5" width="3.8" height="15.5" rx="0.5" fill={PROP_COLORS[2]} />
      <rect x="37" y="12.5" width="3.6" height="14.5" rx="0.5" fill="#4A5A72" />
      <rect x="41.6" y="11" width="4" height="16" rx="0.5" fill={PROP_COLORS[1]} />
      <rect x="46.6" y="13" width="3.6" height="14" rx="0.5" fill={PROP_COLORS[5]} />
      {/* 下層書本＋盆栽＋擺件 */}
      <rect x="18" y="34" width="3.8" height="13" rx="0.5" fill={PROP_COLORS[3]} />
      <rect x="22.8" y="35" width="3.6" height="12" rx="0.5" fill={PROP_COLORS[0]} />
      <rect x="27.4" y="34" width="4" height="13" rx="0.5" fill={PROP_COLORS[1]} />
      <path d="M44 54l1.4-6.4h5.2L52 54z" fill={PROP_COLORS[6]} />
      <path d="M46.6 47.6c-2.2 0-3.8-1.6-3.8-3.8 2.4.4 3.8 1.6 3.8 3.8z" fill={PROP_COLORS[5]} />
      <path d="M46.6 47.6c2.2 0 3.8-1.6 3.8-3.8-2.4.4-3.8 1.6-3.8 3.8z" fill={darkenHex(PROP_COLORS[5], 0.1)} />
      <circle cx="60" cy="47" r="3.4" fill={PROP_COLORS[6]} />
      {/* 右側檯燈 */}
      <path d="M96 18h11l1.8 6H94.2z" fill={PROP_COLORS[2]} />
      <path d="M101.5 24v13M97.5 37h8" />
      {/* 地毯 */}
      <rect x="30" y="61" width="76" height="7" rx="3" fill={lightenHex(p.accent, 0.32)} />
      <rect x="44" y="63.2" width="48" height="2" rx="1" fill={darkenHex(p.accent, 0.12)} stroke="none" />
      {/* 低透明度裝飾圓點 */}
      <circle cx="18" cy="62" r="1" fill={woodDeep} opacity="0.35" stroke="none" />
      <circle cx="140" cy="40" r="1" fill={woodDeep} opacity="0.35" stroke="none" />
    </>
  );
}

/** 主選單英雄寬幅場景（舊名 HeroStudyScene 保留）；viewBox 160×72，隨 size 等比縮放。 */
export function HeroStudyScene({ size, className, title }: { size?: number; className?: string; title?: string }) {
  const p = FALLBACK_PALETTE['pack-study'];
  return (
    <SceneSvg vb="0 0 160 72" size={size} className={className} title={title} ink={p.ink}>
      <HeroScene p={p} />
    </SceneSvg>
  );
}

/* ---------------------------------------------------------------------------
 * 關卡卡片縮圖：最多 3 件可歸位物件多色圖示整齊排列
 * ------------------------------------------------------------------------- */

export type LevelArtClusterProps = {
  level: LevelLike;
  size?: number;
  className?: string;
  title?: string;
};

/** 關卡縮圖陳列：取最多 3 件 interactable 物件，不足補兜底 Generic。 */
export function LevelArtCluster({ level, size = 22, className, title }: LevelArtClusterProps) {
  const items = (level.items ?? []).filter((it) => it.interactable !== false).slice(0, 3);
  return (
    <div className={['level-card-cluster', className ?? ''].filter(Boolean).join(' ')} title={title}>
      {items.length === 0 ? (
        <ItemIcon item={{ category: 'misc' }} size={size} />
      ) : (
        items.map((it, i) => <ItemIcon key={`${it.category}-${i}`} item={it} size={size} />)
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * 預覽雙面板：亂局歪斜散落／整齊直立對齊（排實際多色物件圖示）
 * ------------------------------------------------------------------------- */

/** 預覽面板內的單件物件圖示：以 g 平移定位，亂局槽位另加旋轉。 */
function PreviewIcon({
  item,
  size,
  x,
  y,
  rot,
}: {
  item: ItemLike;
  size: number;
  x: number;
  y: number;
  rot?: number;
}) {
  const Icon = resolveItemIcon(item);
  const color = resolveItemColor(item);
  const transform = `translate(${x} ${y})${rot ? ` rotate(${rot} ${size / 2} ${size / 2})` : ''}`;
  return (
    <g transform={transform}>
      <Icon size={size} color={color} />
    </g>
  );
}

/** 亂局槽位：歪斜錯落，最多 4 件。 */
const SCATTER_SLOTS = [
  { x: 13, y: 33, size: 22, rot: -18 },
  { x: 37, y: 41, size: 20, rot: 14 },
  { x: 62, y: 25, size: 22, rot: 22 },
  { x: 36, y: 15, size: 18, rot: -10 },
];

/** 亂局預覽：物件歪斜錯落散落。 */
export function ScatterPreviewArt({
  items,
  className,
  title,
}: {
  items: ItemLike[];
  className?: string;
  title?: string;
}) {
  const shown = items.slice(0, SCATTER_SLOTS.length);
  return (
    <SceneSvg vb="0 0 96 72" className={className} title={title} ink="#9C8A6E">
      <rect x="0" y="0" width="96" height="72" fill="#F6EEDD" stroke="none" />
      {shown.map((it, i) => (
        <PreviewIcon key={`${it.category}-${i}`} item={it} {...SCATTER_SLOTS[i]} />
      ))}
    </SceneSvg>
  );
}

/** 整齊槽位：直立排列於層板，依件數分配寬度。 */
function neatSlots(count: number): { x: number; size: number }[] {
  if (count >= 4) return [
    { x: 16, size: 23 },
    { x: 35, size: 26 },
    { x: 54, size: 23 },
    { x: 72, size: 21 },
  ];
  if (count === 3) return [
    { x: 23, size: 26 },
    { x: 43, size: 29 },
    { x: 63, size: 24 },
  ];
  return [
    { x: 30, size: 28 },
    { x: 56, size: 26 },
  ];
}

/** 整齊參考預覽：物件直立對齊排列於層板。 */
export function NeatPreviewArt({
  items,
  className,
  title,
}: {
  items: ItemLike[];
  className?: string;
  title?: string;
}) {
  const shown = items.slice(0, 4);
  const slots = neatSlots(shown.length);
  const baseline = 52;
  return (
    <SceneSvg vb="0 0 96 72" className={className} title={title} ink="#9C8A6E">
      <rect x="0" y="0" width="96" height="72" fill="#F6EEDD" stroke="none" />
      <rect x="14" y={baseline} width="68" height="2" rx="1" fill="#D9B98C" stroke="none" />
      {shown.map((it, i) => (
        <PreviewIcon
          key={`${it.category}-${i}`}
          item={it}
          size={slots[i].size}
          x={slots[i].x}
          y={baseline - slots[i].size}
        />
      ))}
    </SceneSvg>
  );
}
