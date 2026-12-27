import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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

/** 材質等級：依物體表面材質給定粗糙度／金屬度預設，不含 color／emissive */
export type MaterialGrade = 'wood' | 'ceramic' | 'metal' | 'paper' | 'glass' | 'fabric';

/** 各材質等級的粗糙度／金屬度預設值 */
export const MATERIAL_GRADES: Record<MaterialGrade, { roughness: number; metalness: number }> = {
  /** 木質：哑光木家具與實木件 */
  wood: { roughness: 0.8, metalness: 0 },
  /** 陶瓷／漆面：杯盤、碗罐等上釉件 */
  ceramic: { roughness: 0.5, metalness: 0 },
  /** 金屬：刀具、鍋具、電子件金屬外殼 */
  metal: { roughness: 0.35, metalness: 0.35 },
  /** 紙張：書本、文件、書頁與紙片 */
  paper: { roughness: 0.95, metalness: 0 },
  /** 玻璃：鏡面、反光面（高光滑、帶金屬反光） */
  glass: { roughness: 0.15, metalness: 0.6 },
  /** 織品：布料、枕墊與軟墊 */
  fabric: { roughness: 0.95, metalness: 0 },
};

/** 依 category／meshId／subcategory 推斷材質等級，回傳 roughness／metalness 覆寫（不帶 color／emissive） */
export function gradeFor(category: string, meshId?: string, subcategory?: string): MaterialOpts {
  const cat = category.toLowerCase();
  const sub = (subcategory ?? '').toLowerCase();
  const mesh = (meshId ?? '').toLowerCase();

  const paperSubs = ['paper', 'letter'];
  const paperMeshes = ['letter-sheet', 'paper-stack'];
  const ceramicSubs = ['cup', 'plate', 'bowl', 'jar'];
  const ceramicMeshes = ['mug-cup', 'tea-cup', 'plate-disc', 'bowl-taper', 'jar-cylinder', 'bottle-narrow'];
  const metalSubs = ['pot', 'pan', 'spoon', 'spatula', 'scissors', 'cutlery', 'fork'];
  const metalMeshes = ['pot-body', 'pan-body', 'spoon-cyl', 'fork-cyl', 'chopstick-pair', 'pot-lid'];
  const fabricSubs = ['cloth', 'fabric', 'pillow'];
  const fabricMeshes = ['cloth-plane', 'cushion'];

  let grade: MaterialGrade = 'wood';
  if (cat === 'book' || cat === 'document' || paperSubs.includes(sub) || paperMeshes.includes(mesh)) {
    grade = 'paper';
  } else if (cat === 'tableware' || ceramicSubs.includes(sub) || ceramicMeshes.includes(mesh)) {
    grade = 'ceramic';
  } else if (cat === 'electronic' || cat === 'cookware' || metalSubs.includes(sub) || metalMeshes.includes(mesh)) {
    grade = 'metal';
  } else if (cat === 'bedding' || fabricSubs.includes(sub) || fabricMeshes.includes(mesh)) {
    grade = 'fabric';
  } else if (sub === 'mirror' || mesh === 'mirror-panel') {
    grade = 'glass';
  }
  return { ...MATERIAL_GRADES[grade] };
}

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
/** AO 暗盤半徑倍率：以 footprint 最大邊長乘此倍率為基礎半徑 */
export const AO_DISC_RADIUS = 0.58;

/** 各尺寸 tier 的暗盤透明度與半徑微調：小件略深、大件略淺，落影紮實但不發黑 */
const AO_TIER_OPACITY: Record<string, number> = { S: 0.24, M: AO_DISC_OPACITY, L: 0.2 };
const AO_TIER_RADIUS: Record<string, number> = { S: 0.96, M: 1, L: 1.04 };

/** 依 tier 取得 AO 盤透明度（缺 tier 回預設 0.22） */
export function aoDiscOpacity(tier: string): number {
  return AO_TIER_OPACITY[tier] ?? AO_DISC_OPACITY;
}

/** 依 tier 與 footprint 尺寸取得 AO 盤半徑（公尺） */
export function aoDiscRadius(tier: string, w: number, d: number): number {
  const base = Math.max(w, d) * AO_DISC_RADIUS;
  return base * (AO_TIER_RADIUS[tier] ?? 1);
}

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
  disposeCachedOutlineMaterials();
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

// ---------------------------------------------------------------------------
// 稜角描邊工廠（EdgesGeometry）：低模繪本風墨線；單一群組的多條邊緣幾何
// 合併成一份 LineSegments，避免每個 Mesh 一條線段撐高 draw call。
// 線材質共享一份 LineBasicMaterial；合併幾何逐群組獨立，dispose 隨場景釋放。
// ---------------------------------------------------------------------------

/** 描邊預設值：墨線色、透明度、轉稈門檻角度（度） */
export const OUTLINE_DEFAULTS = {
  color: '#3A322A',
  opacity: 0.3,
  thresholdAngle: 20,
} as const;

/** 微小副件豁免門檻：幾何最小邊長低於此值（公尺）的 Mesh 不納入描邊 */
export const OUTLINE_MIN_SIZE = 0.012;

/** 共享描邊線材質快取：同 color／opacity 共用一份 LineBasicMaterial */
const outlineMaterialCache = new Map<string, THREE.LineBasicMaterial>();
const outlineSharedMaterials = new Set<THREE.LineBasicMaterial>();

/** 取得（或建立）共享描邊線材質；不逐件 new */
function getOutlineMaterial(color: string, opacity: number): THREE.LineBasicMaterial {
  const key = `${color}|${opacity}`;
  let mat = outlineMaterialCache.get(key);
  if (!mat) {
    mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity, linewidth: 1 });
    mat.userData.sharedOutline = true;
    outlineMaterialCache.set(key, mat);
    outlineSharedMaterials.add(mat);
  }
  return mat;
}

/** 該材質是否為共享描邊線材質（dispose 路徑據此跳過逐件釋放） */
export function isOutlineSharedMaterial(mat: THREE.Material | null | undefined): boolean {
  return mat instanceof THREE.LineBasicMaterial && outlineSharedMaterials.has(mat);
}

/** Mesh 扣除 mesh.scale 縮放後的實際 bounding box 最小邊長（公尺）；用於微小副件豁免判定 */
function meshMinSize(mesh: THREE.Mesh): number {
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox;
  if (!box) return Infinity;
  const size = new THREE.Vector3();
  box.getSize(size);
  // 實際尺寸＝本地 bbox 邊長 × 縮放分量；避免被縮放的小件誤納入描邊
  size.x *= Math.abs(mesh.scale.x);
  size.y *= Math.abs(mesh.scale.y);
  size.z *= Math.abs(mesh.scale.z);
  return Math.min(size.x, size.y, size.z);
}

/**
 * 對群組內符合條件的 Mesh 生成稜角線段：所有 EdgesGeometry 依 Mesh 局部矩陣
 * （含父鏈到目標群組）烘焙後合併為單一份幾何，群組只掛一條 LineSegments。
 * EdgesGeometry 依 thresholdAngle 只保留明顯轉稈，圓柱／球平滑弧面不貼滿。
 * 拾取代理（userData.itemId）、透明件（AO 盤、槽位預覽）、不可見件與微小副件跳過。
 * 傳入 opts.key 時合併幾何走共享幾何快取（指紋含 key＋threshold＋color／opacity），
 * 同造型同尺寸不重複烘焙；未傳 key 時幾何逐群組獨立。
 * 回傳合併後的單一 LineSegments（無合格 Mesh 時回傳空陣列）。
 */
export function addOutlineLines(
  group: THREE.Group,
  opts: { color?: string; opacity?: number; thresholdAngle?: number; key?: string } = {},
): THREE.LineSegments[] {
  const color = opts.color ?? OUTLINE_DEFAULTS.color;
  const opacity = opts.opacity ?? OUTLINE_DEFAULTS.opacity;
  const threshold = opts.thresholdAngle ?? OUTLINE_DEFAULTS.thresholdAngle;
  const lineMat = getOutlineMaterial(color, opacity);

  const meshes: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData.itemId) return;
    if (!obj.visible) return;
    const mat = obj.material as THREE.Material;
    if (mat instanceof THREE.MeshStandardMaterial && mat.transparent && mat.opacity < 1) return;
    // 細把手、色帶、鉚釘小點等微小副件不描邊，避免細條墨線糊成一片
    if (meshMinSize(obj) < OUTLINE_MIN_SIZE) return;
    meshes.push(obj);
  });

  if (meshes.length === 0) return [];

  const edgeGeos: THREE.BufferGeometry[] = [];
  for (const mesh of meshes) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, threshold);
    // 烘焙 mesh 相對目標群組的變換：局部矩陣累乘父鏈矩陣
    const chain: THREE.Object3D[] = [];
    let node: THREE.Object3D | null = mesh;
    while (node && node !== group) {
      chain.unshift(node);
      node = node.parent;
    }
    const localToGroup = new THREE.Matrix4().identity();
    for (const ancestor of chain) {
      ancestor.updateMatrix();
      localToGroup.multiply(ancestor.matrix);
    }
    edges.applyMatrix4(localToGroup);
    edgeGeos.push(edges);
  }

  // 同指紋造型的合併描邊幾何入共享幾何快取；未傳 key 時逐群組獨立
  const geoKey = opts.key ? `outline|${opts.key}|t${threshold}|${color}|${opacity}` : null;
  const merged = geoKey
    ? cachedGeometry(geoKey, () => mergeGeometries(edgeGeos, false) ?? new THREE.BufferGeometry())
    : mergeGeometries(edgeGeos, false) ?? new THREE.BufferGeometry();
  // 暫態邊緣幾何合併後即可釋放，避免滞留 GPU 資源
  edgeGeos.forEach((geo) => geo.dispose());

  const line = new THREE.LineSegments(merged, lineMat);
  line.visible = true;
  group.add(line);
  return [line];
}

/** 釋放共享描邊線材質（關卡切換時由渲染器經 disposeCachedMaterials 統一調用） */
export function disposeCachedOutlineMaterials(): void {
  outlineMaterialCache.forEach((mat) => mat.dispose());
  outlineMaterialCache.clear();
  outlineSharedMaterials.clear();
}

/**
 * 靜態板塊批次化：同一共享材質的直接子網格合併為單一幾何，矩陣烘焙到 parent 空間。
 * 透明件、可動面板（帶 baseZ/openZ/baseX/openX 標記）、拾取代理不納入；
 * 批次幾何逐批次獨立，不進共享幾何快取，dispose 隨場景釋放。
 */
export function batchStaticMeshes(parent: THREE.Group, opts: { castShadow?: boolean } = {}): void {
  const byMaterial = new Map<THREE.MeshStandardMaterial, THREE.Mesh[]>();
  parent.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.parent !== parent) return;
    const mat = obj.material as THREE.MeshStandardMaterial;
    if (!(mat instanceof THREE.MeshStandardMaterial)) return;
    if (mat.transparent) return;
    if (obj.userData.itemId) return;
    if (obj.userData.baseZ !== undefined || obj.userData.openZ !== undefined || obj.userData.baseX !== undefined || obj.userData.openX !== undefined) return;
    const list = byMaterial.get(mat) ?? [];
    list.push(obj);
    byMaterial.set(mat, list);
  });
  for (const [mat, meshes] of byMaterial) {
    if (meshes.length <= 1) continue;
    const baked: THREE.BufferGeometry[] = [];
    for (const mesh of meshes) {
      const geo = mesh.geometry.clone();
      const localToParent = new THREE.Matrix4().identity();
      // 直接子網格：mesh.matrix 即相對 parent 的變換
      mesh.updateMatrix();
      localToParent.copy(mesh.matrix);
      geo.applyMatrix4(localToParent);
      baked.push(geo);
      mesh.parent?.remove(mesh);
    }
    const merged = mergeGeometries(baked, false) ?? new THREE.BufferGeometry();
    baked.forEach((g) => g.dispose());
    const batch = new THREE.Mesh(merged, mat);
    batch.receiveShadow = true;
    batch.castShadow = opts.castShadow ?? false;
    parent.add(batch);
  }
}
