import * as THREE from 'three';

/**
 * 書房暖色盤與材質工廠（GDD 13.6.2／13.6.4）。
 * 全部走程序化平塗色，不引用外部貼圖；墨線不用純黑。
 */

/** 書房包配色盤（與原 SceneRenderer.STUDY_PALETTE 一致） */
export const STUDY_PALETTE = {
  /** 背景底紙：牆面與地面底色 */
  background: '#F3E9D7',
  /** 木家具：書架、桌椅、櫃體主色 */
  wood: '#B98A5E',
  /** 淺木色：家具受光面與層板 */
  lightWood: '#D9B98C',
  /** 墨線：輪廓線與深色描邊（不用純黑） */
  ink: '#3A322A',
  /** 紙張亮面：書頁、紙張、杯盤高光 */
  paper: '#FBF6EC',
  /** 強調色：書脊點綴、標籤與互動提示 */
  accent: '#C8623C',
  /** 成功色：吸附預覽與上鎖描邊 */
  success: '#4E8C6A',
  /** 錯誤色：彈回紅邊與錯誤提示 */
  error: '#C25A4E',
  /** 柔陰影：落地投影與凹槽暗部 */
  softShadow: '#D9C9AE',
} as const;

/** 依分類取得候選主色（缺色時的後備） */
export const CATEGORY_COLOR: Record<string, string> = {
  book: '#7a5c3e',
  stationery: '#3f6b8a',
  document: '#d8cfb8',
  decor: '#8a6d9e',
  electronic: '#555f6b',
  tableware: '#c98a5a',
  bedding: '#b9c4a8',
  furniture: '#6b5844',
  packaging: '#b89b78',
  cookware: '#8a8f96',
  utensil: '#6b5844',
};

export type MaterialOpts = {
  roughness?: number;
  metalness?: number;
  opacity?: number;
  emissive?: string;
  emissiveIntensity?: number;
};

/**
 * 標準材質工廠：預設 roughness 0.7–0.9、metalness 0；
 * 透明度與自發光由選項覆寫，供提示呼吸／槽位高亮使用。
 */
export function standardMaterial(color: string, opts: MaterialOpts = {}): THREE.MeshStandardMaterial {
  const { roughness = 0.8, metalness = 0, opacity, emissive, emissiveIntensity } = opts;
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    transparent: opacity !== undefined && opacity < 1,
    opacity: opacity ?? 1,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color('#000000'),
    emissiveIntensity: emissiveIntensity ?? 0,
  });
}

/** 接觸陰影暗盤（fake AO）用色與預設透明度 */
export const AO_DISC_COLOR = '#6B5B45';
export const AO_DISC_OPACITY = 0.22;

/**
 * 不透明標準材質快取：同款家具／重複件共用同一材質實例，降低材質切換開銷
 * （GDD 13.5 效能預算）。僅快取不透明、無貼圖材質；透明件（拾取代理、AO 盤、槽位）仍各自建立。
 */
const materialCache = new Map<string, THREE.MeshStandardMaterial>();

/** 共享基礎材質集合（與 materialCache 同步）：dispose／高亮克隆判定據此區分共享與逐件材質 */
const sharedMaterials = new Set<THREE.MeshStandardMaterial>();

export function cachedMaterial(color: string, opts: MaterialOpts = {}): THREE.MeshStandardMaterial {
  const key = `${color}|${opts.roughness ?? 0.8}|${opts.metalness ?? 0}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? 0}`;
  let mat = materialCache.get(key);
  if (!mat) {
    mat = standardMaterial(color, opts);
    mat.userData.sharedBase = true;
    materialCache.set(key, mat);
    sharedMaterials.add(mat);
  }
  return mat;
}

/**
 * 基礎材質取得路徑：不透明件走共享快取（同 color/roughness/metalness 實例複用）；
 * 透明件（opacity < 1）維持逐件建立，不進共享快取。
 */
export function sharedBaseMaterial(color: string, opts: MaterialOpts = {}): THREE.MeshStandardMaterial {
  const transparent = opts.opacity !== undefined && opts.opacity < 1;
  if (transparent) return standardMaterial(color, opts);
  return cachedMaterial(color, opts);
}

/** 該材質是否為共享基礎材質（共享材質由快取統一釋放，高亮寫入前需克隆） */
export function isSharedMaterial(mat: THREE.Material | null | undefined): boolean {
  return mat instanceof THREE.MeshStandardMaterial && sharedMaterials.has(mat);
}

/**
 * 高亮克隆路徑：由共享基礎材質複製一件專用材質，供渲染器寫入
 * emissive／emissiveIntensity／透明度；克隆體與共享實例互不干擾。
 */
export function cloneForHighlight(base: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const clone = base.clone();
  clone.userData = { ...base.userData, sharedBase: false, highlightClone: true };
  return clone;
}

/** 快取內共享材質筆數（觀測／測試用） */
export function cachedMaterialCount(): number {
  return materialCache.size;
}

/** 釋放快取材質（關卡切換時由渲染器統一調用，避免重複 dispose） */
export function disposeCachedMaterials(): void {
  materialCache.forEach((mat) => mat.dispose());
  materialCache.clear();
  sharedMaterials.clear();
}

/**
 * 共享幾何快取：同款造型、同尺寸分級、同 footprint 尺寸的重複件共用一份 BufferGeometry，
 * 降低幾何建構與 GPU 上傳開銷（GDD 13.5 效能預算）。key 由呼叫端組成，
 * 需含 meshId＋尺寸分級＋footprint 尺寸；差異化造型不走此快取。
 */
const geometryCache = new Map<string, THREE.BufferGeometry>();

/** 依 key 取回共享幾何；不存在時以工廠函式建立並入快取 */
export function cachedGeometry(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let geo = geometryCache.get(key);
  if (!geo) {
    geo = factory();
    geometryCache.set(key, geo);
  }
  return geo;
}

/** 快取內共享幾何筆數（觀測／測試用） */
export function cachedGeometryCount(): number {
  return geometryCache.size;
}

/** 該幾何是否為共享快取內的幾何（dispose 路徑據此避免重複釋放） */
export function isCachedGeometry(geo: THREE.BufferGeometry): boolean {
  for (const g of geometryCache.values()) {
    if (g === geo) return true;
  }
  return false;
}

/** 釋放快取內共享幾何（關卡切換時由渲染器統一調用） */
export function disposeCachedGeometries(): void {
  geometryCache.forEach((geo) => geo.dispose());
  geometryCache.clear();
}
