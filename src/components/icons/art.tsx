import type { ReactNode } from 'react';
import { IconSvg } from './shared';

/**
 * 主題包插畫與主選單英雄小景。
 * 圓角平塊＋細描邊（stroke 1.5–2），暖色低模調，與 3D 書房一致；
 * 不依賴外部圖片，純內聯 SVG。
 */

type ArtProps = {
  size?: number;
  className?: string;
  title?: string;
};

/** 插畫外層：允許顯式填色，描邊 1.6、圓角接點。 */
function ArtFrame({ size = 24, className, title, children }: ArtProps & { children: ReactNode }) {
  return (
    <IconSvg size={size} className={className} title={title} strokeWidth={1.6}>
      {children}
    </IconSvg>
  );
}

/* ---------------------------------------------------------------------------
 * 六包迷你場景
 * ------------------------------------------------------------------------- */

function StudyScene() {
  return (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#F2E8D5" />
      <rect x="4" y="9.5" width="16" height="1.6" fill="#A67B4B" />
      <rect x="5.5" y="5.5" width="2" height="4" rx="0.4" fill="#2B3A55" />
      <rect x="8" y="5" width="2.2" height="4.5" rx="0.4" fill="#6B4A2F" />
      <rect x="10.6" y="5.8" width="2" height="3.7" rx="0.4" fill="#D9C9A3" />
      <path d="M14.5 9.5 15 7.4h2l.5 2.1z" fill="#B5654A" />
      <path d="M16 7.6c-1.4 0-2.3-.9-2.3-2.3 1.8.2 2.3 1 2.3 2.3z" fill="#7A8A5E" />
      <path d="M16 7.6c1.4 0 2.3-.9 2.3-2.3-1.8.2-2.3 1-2.3 2.3z" fill="#6B7F52" />
      <path d="M18 5.6h3l.7 2h-4.4z" fill="#4A6B4F" />
      <path d="M19.5 7.6v2M18.4 9.6h2.2" />
      <rect x="5" y="17" width="14" height="3" rx="1" fill="#D9B98C" />
      <rect x="2" y="2" width="20" height="20" rx="3" fill="none" />
    </>
  );
}

function KitchenScene() {
  return (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#FBF1D9" />
      <rect x="4" y="10.5" width="16" height="1.6" fill="#B98A5E" />
      <path d="M6 6.8h3v3.2a1.5 1.5 0 0 1-3 0z" fill="#C9D4D0" />
      <path d="M9 7.8h.8a1 1 0 0 1 0 2H9" />
      <rect x="11.5" y="5.6" width="3" height="5" rx="0.8" fill="#E0A23C" />
      <rect x="12.3" y="4.6" width="1.4" height="1.2" rx="0.3" fill="#B98A5E" />
      <rect x="16" y="7.4" width="2.6" height="3.2" rx="0.7" fill="#A66B5A" />
      <rect x="5" y="17" width="14" height="3" rx="1" fill="#E8D9B8" />
      <rect x="2" y="2" width="20" height="20" rx="3" fill="none" />
    </>
  );
}

function StudioScene() {
  return (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#E9E4D6" />
      <rect x="5" y="4" width="14" height="12" rx="2" fill="#D9C9AE" />
      <rect x="7" y="6.5" width="1.8" height="6" rx="0.4" fill="#7A5C3E" />
      <rect x="6.2" y="5.4" width="3.4" height="1.8" rx="0.4" fill="#6B5D4C" />
      <circle cx="14.5" cy="8" r="1.5" fill="#B5624A" />
      <circle cx="14.5" cy="11.5" r="1.5" fill="#B5624A" />
      <path d="m15.6 9.1 2.2 1.6" />
      <rect x="5" y="17" width="14" height="3" rx="1" fill="#C9B99A" />
      <rect x="2" y="2" width="20" height="20" rx="3" fill="none" />
    </>
  );
}

function BedroomScene() {
  return (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#F3E6E2" />
      <rect x="4" y="8" width="1.6" height="8" rx="0.6" fill="#9C7FA8" />
      <rect x="5.5" y="12.5" width="15" height="3.6" rx="1.2" fill="#FBF6EC" />
      <rect x="5.5" y="10.6" width="5.5" height="2" rx="0.9" fill="#C7B299" />
      <rect x="12" y="13.4" width="6" height="0.8" rx="0.4" fill="#E3D3CE" />
      <rect x="5" y="17" width="14" height="3" rx="1" fill="#E7D3D0" />
      <rect x="2" y="2" width="20" height="20" rx="3" fill="none" />
    </>
  );
}

function ShopScene() {
  return (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#ECE5D4" />
      <rect x="4" y="8.5" width="16" height="1.5" fill="#A67B4B" />
      <rect x="4" y="14" width="16" height="1.5" fill="#A67B4B" />
      <rect x="5.5" y="5.5" width="3" height="3" rx="0.5" fill="#C8623C" />
      <rect x="10" y="5" width="3" height="3.5" rx="0.5" fill="#B89B78" />
      <rect x="14.5" y="6" width="3" height="2.5" rx="0.5" fill="#7A8A5E" />
      <rect x="6" y="11" width="3.5" height="3" rx="0.5" fill="#D9B98C" />
      <rect x="11.5" y="10.6" width="3" height="3.4" rx="0.5" fill="#9C7FA8" />
      <rect x="2" y="2" width="20" height="20" rx="3" fill="none" />
    </>
  );
}

function BathroomScene() {
  return (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#E6EEEC" />
      <rect x="4" y="10" width="16" height="1.6" fill="#9FC8BC" />
      <rect x="6" y="5.6" width="2.6" height="4.4" rx="0.7" fill="#C9D4D0" />
      <rect x="6.6" y="4.6" width="1.4" height="1.2" rx="0.3" fill="#6B8F84" />
      <rect x="11" y="6.4" width="2.4" height="3.6" rx="0.7" fill="#FBF6EC" />
      <rect x="11.6" y="5.4" width="1.2" height="1.2" rx="0.3" fill="#6B8F84" />
      <rect x="15.5" y="7.2" width="2.4" height="2.8" rx="0.7" fill="#9FC8BC" />
      <rect x="5" y="17" width="14" height="3" rx="1" fill="#D5E4E0" />
      <rect x="2" y="2" width="20" height="20" rx="3" fill="none" />
    </>
  );
}

function GenericArt() {
  return (
    <>
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#FBF6EC" />
      <rect x="7" y="5.5" width="10" height="13" rx="1.2" fill="#F2E8D5" />
      <path d="M9.5 9.5h5M9.5 12.5h5M9.5 15.5h3" />
      <rect x="2" y="2" width="20" height="20" rx="3" fill="none" />
    </>
  );
}

const PACK_SCENE: Record<string, () => ReactNode> = {
  'pack-study': StudyScene,
  'pack-kitchen': KitchenScene,
  'pack-studio': StudioScene,
  'pack-bedroom': BedroomScene,
  'pack-shop': ShopScene,
  'pack-bathroom': BathroomScene,
};

/** 顯式 art 覆寫 key → 場景（與 packId 同名短鍵皆可） */
const ART_ALIAS: Record<string, () => ReactNode> = {
  study: StudyScene,
  kitchen: KitchenScene,
  studio: StudioScene,
  bedroom: BedroomScene,
  shop: ShopScene,
  bathroom: BathroomScene,
};

export type PackArtProps = ArtProps & {
  packId: string;
  /** 插畫覆寫 key（省略依 packId 解析） */
  art?: string;
};

/** 主題包迷你場景插畫；未知 packId 兜底通用紙張圖案。 */
export function PackArt({ packId, art, size, className, title }: PackArtProps) {
  const Scene = ART_ALIAS[art ?? ''] ?? PACK_SCENE[packId] ?? GenericArt;
  return (
    <ArtFrame size={size} className={className} title={title}>
      <Scene />
    </ArtFrame>
  );
}

/* ---------------------------------------------------------------------------
 * 主選單英雄區書房小景
 * ------------------------------------------------------------------------- */

/** 主選單英雄區：書架＋書本＋盆栽＋檯燈＋地毯＋窗光，與 3D 書房調性一致。 */
export function HeroStudyScene({ size, className, title }: ArtProps) {
  return (
    <ArtFrame size={size} className={className} title={title}>
      {/* 暖色紙底面板，避免透明底時粗描邊糊成一團 */}
      <rect x="2" y="2" width="20" height="20" rx="3" fill="#F2E8D5" />
      {/* 窗光 */}
      <circle cx="5.5" cy="6" r="3" fill="#F6E3B8" opacity="0.7" />
      {/* 書架：淺木層板＋深色橫檔 */}
      <rect x="3.5" y="4.5" width="12.5" height="10.5" rx="1.5" fill="#EAD9BC" />
      <rect x="4.5" y="7" width="10.5" height="0.9" fill="#8F6640" />
      <rect x="4.5" y="11" width="10.5" height="0.9" fill="#8F6640" />
      {/* 上層書本 */}
      <rect x="5" y="5" width="1.6" height="2" rx="0.3" fill="#2B3A55" />
      <rect x="7" y="4.7" width="1.8" height="2.3" rx="0.3" fill="#6B4A2F" />
      <rect x="9.2" y="5.2" width="1.6" height="1.8" rx="0.3" fill="#D9C9A3" />
      <rect x="11.3" y="4.9" width="1.6" height="2.1" rx="0.3" fill="#3E5641" />
      {/* 下層書本 */}
      <rect x="5" y="8.7" width="1.6" height="2.2" rx="0.3" fill="#4A5A72" />
      <rect x="7" y="8.5" width="1.8" height="2.4" rx="0.3" fill="#7A6A55" />
      {/* 盆栽 */}
      <path d="M13.8 11.5 14.3 9.6h1.8l.5 1.9z" fill="#B5654A" />
      <path d="M15.2 9.8c-1.2 0-2-.8-2-2 1.5.2 2 .9 2 2z" fill="#7A8A5E" />
      <path d="M15.2 9.8c1.2 0 2-.8 2-2-1.5.2-2 .9-2 2z" fill="#6B7F52" />
      {/* 檯燈 */}
      <path d="M18.3 6h3l.7 2h-4.4z" fill="#4A6B4F" />
      <path d="M19.6 8v2.2M18.5 10.2h2.2" />
      {/* 地毯 */}
      <rect x="4" y="17.5" width="16" height="3" rx="1.2" fill="#D9B98C" />
      <rect x="6.5" y="18.6" width="11" height="0.9" rx="0.4" fill="#C9A87E" />
    </ArtFrame>
  );
}
