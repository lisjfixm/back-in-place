import * as THREE from 'three';
import type { Box3, Item, ItemAnim } from '../../types';
import {
  standardMaterial,
  sharedBaseMaterial,
  cachedGeometry,
  CATEGORY_COLOR,
  STUDY_PALETTE,
  AO_DISC_COLOR,
  aoDiscOpacity,
  aoDiscRadius,
  gradeFor,
  addOutlineLines,
  type MaterialOpts,
} from './palette';
import { MOTION } from './tween';

/**
 * 物件造型建造器（GDD 13.6.7）：依 asset.meshId 分派程序化低模幾何；
 * 缺省退回 footprint 方塊（fallback）。所有可見件 castShadow，無外部貼圖。
 * 重複造型的主體幾何與材質走共享快取；差異化造型維持獨立幾何。
 */

export type Anchor = 'base' | 'center';

/** 狀態件面板動畫軌跡種類：抽屜 z 滑出／盒蓋鉸鏈翻轉／窗簾 x 位移 */
export type PanelKind = 'drawer' | 'lid' | 'curtain';

export type BuiltItem = {
  group: THREE.Group;
  /** base＝原點在底面中心；center＝原點在幾何中心（掛牆件） */
  anchor: Anchor;
  /** 物件總高（公尺） */
  height: number;
  /** 拾取代理（尺寸包住 footprint），userData.itemId 掛在上面 */
  hitProxy: THREE.Mesh;
  /** 抽屜／盒蓋／窗簾可動面板（stateful 件） */
  stateful?: { panel: THREE.Mesh; hinge?: THREE.Group; kind: PanelKind };
  /** 命中的造型模板 id */
  meshId: string;
  /** 是否退回 fallback 方塊 */
  fallback: boolean;
};

/** 視為掛牆中心錨點的造型模板 */
const CENTER_ANCHOR_MESHES = new Set(['frame-box', 'clock-round', 'mirror-panel', 'curtain-panel']);

/** 不需接觸陰影暗盤的扁平件 */
const FLAT_MESHES = new Set(['rug-plane', 'cloth-plane', 'letter-sheet']);

/** 狀態件動畫預設值（anim 未填時沿用；歸位判定不受這些值影響） */
const ANIM_DEFAULTS = {
  /** 抽屜滑出距離（公尺） */
  drawerOut: 0.1,
  /** 盒蓋翻轉開角（弧度，繞鉸鏈 x 軸） */
  lidOpen: -1.15,
  /** 面板補間時長（秒，GDD 6.5 區間 120–180ms） */
  duration: MOTION.panelDuration,
  /** 盒蓋過衝回彈係數：0＝純 ease-out，>0 微過衝後回穩；預設 0.2 輕回彈，anim.damping 可覆寫 */
  damping: 0.2,
} as const;

/** 建造上下文：共享幾何／材質工廠與 anim 覆寫 */
type BuildCtx = {
  anim: ItemAnim | undefined;
  box: (part: string, w: number, h: number, d: number, color: string, opts?: MaterialOpts) => THREE.Mesh;
  cyl: (
    part: string,
    rt: number,
    rb: number,
    h: number,
    seg: number,
    color: string,
    opts?: MaterialOpts,
  ) => THREE.Mesh;
  sphere: (part: string, r: number, color: string, opts?: MaterialOpts) => THREE.Mesh;
  cone: (part: string, r: number, h: number, seg: number, color: string, opts?: MaterialOpts) => THREE.Mesh;
  torus: (
    part: string,
    R: number,
    tube: number,
    radial: number,
    tubular: number,
    color: string,
    opts?: MaterialOpts,
  ) => THREE.Mesh;
  plane: (part: string, w: number, h: number, color: string, opts?: MaterialOpts) => THREE.Mesh;
  circle: (part: string, r: number, seg: number, color: string, opts?: MaterialOpts) => THREE.Mesh;
};

function resolveAnchor(item: Item, meshId: string): Anchor {
  if (CENTER_ANCHOR_MESHES.has(meshId)) return 'center';
  if (item.tags.includes('hang')) return 'center';
  if (item.subcategory === 'frame' || item.subcategory === 'mirror') return 'center';
  return 'base';
}

/** 依主色取得書頁／金屬等輔助色 */
function accentFor(item: Item): string {
  return STUDY_PALETTE.accent;
}

/** 組建共享幾何／材質上下文；key 含 meshId＋尺寸分級＋footprint 尺寸 */
function makeCtx(item: Item, fp: Box3, meshId: string): BuildCtx {
  const tier = item.size?.tier ?? 'M';
  const baseKey = `${meshId}|${tier}|${fp.w.toFixed(4)}x${fp.d.toFixed(4)}x${fp.h.toFixed(4)}`;
  // 材質等級預設（粗糙度／金屬度）由 category／meshId／subcategory 推斷；
  // 呼叫端明確帶入的 roughness／metalness 優先覆寫等級預設
  const grade = gradeFor(item.category, meshId, item.subcategory);
  // 不透明基礎材質走共享快取；透明件由 sharedBaseMaterial 退回逐件建立
  const mat = (color: string, opts?: MaterialOpts) => sharedBaseMaterial(color, { ...grade, ...opts });
  return {
    anim: item.anim,
    box: (part, w, h, d, color, opts = {}) => {
      const geo = cachedGeometry(
        `${baseKey}|${part}|box|${w.toFixed(4)}x${h.toFixed(4)}x${d.toFixed(4)}`,
        () => new THREE.BoxGeometry(w, h, d),
      );
      const mesh = new THREE.Mesh(geo, mat(color, opts));
      mesh.castShadow = true;
      return mesh;
    },
    cyl: (part, rt, rb, h, seg, color, opts = {}) => {
      // 圓柱分段適度提高：最小 16 段，避免弧面稜角過粗
      const geo = cachedGeometry(
        `${baseKey}|${part}|cyl|${rt.toFixed(4)}x${rb.toFixed(4)}x${h.toFixed(4)}x${seg}`,
        () => new THREE.CylinderGeometry(rt, rb, h, Math.max(16, seg)),
      );
      const mesh = new THREE.Mesh(geo, mat(color, opts));
      mesh.castShadow = true;
      return mesh;
    },
    sphere: (part, r, color, opts = {}) => {
      const geo = cachedGeometry(
        `${baseKey}|${part}|sphere|${r.toFixed(4)}`,
        () => new THREE.SphereGeometry(r, 18, 14),
      );
      const mesh = new THREE.Mesh(geo, mat(color, opts));
      mesh.castShadow = true;
      return mesh;
    },
    cone: (part, r, h, seg, color, opts = {}) => {
      const geo = cachedGeometry(
        `${baseKey}|${part}|cone|${r.toFixed(4)}x${h.toFixed(4)}x${seg}`,
        () => new THREE.ConeGeometry(r, h, seg),
      );
      const mesh = new THREE.Mesh(geo, mat(color, opts));
      mesh.castShadow = true;
      return mesh;
    },
    torus: (part, R, tube, radial, tubular, color, opts = {}) => {
      const geo = cachedGeometry(
        `${baseKey}|${part}|torus|${R.toFixed(4)}x${tube.toFixed(4)}x${radial}x${tubular}`,
        () => new THREE.TorusGeometry(R, tube, radial, tubular),
      );
      const mesh = new THREE.Mesh(geo, mat(color, opts));
      mesh.castShadow = true;
      return mesh;
    },
    plane: (part, w, h, color, opts = {}) => {
      const geo = cachedGeometry(
        `${baseKey}|${part}|plane|${w.toFixed(4)}x${h.toFixed(4)}`,
        () => new THREE.PlaneGeometry(w, h),
      );
      const mesh = new THREE.Mesh(geo, mat(color, opts));
      mesh.castShadow = false;
      return mesh;
    },
    circle: (part, r, seg, color, opts = {}) => {
      const geo = cachedGeometry(
        `${baseKey}|${part}|circle|${r.toFixed(4)}x${seg}`,
        () => new THREE.CircleGeometry(r, seg),
      );
      const mesh = new THREE.Mesh(geo, mat(color, opts));
      return mesh;
    },
  };
}

/** 主入口：由 Item 定義建造完整物件群組 */
export function buildItemMesh(item: Item): BuiltItem {
  const fp = item.size?.footprint ?? { w: 0.12, d: 0.1, h: 0.16 };
  const tier = item.size?.tier ?? 'M';
  const mainColor = item.asset.color ?? CATEGORY_COLOR[item.category] ?? '#9a8f7a';
  const meshId = item.asset.meshId ?? 'box';
  const anchor = resolveAnchor(item, meshId);
  const ctx = makeCtx(item, fp, meshId);

  const body = new THREE.Group();
  let stateful: BuiltItem['stateful'];
  let fallback = false;

  switch (meshId) {
    case 'book-box':
      body.add(buildBook(fp, mainColor, item, ctx));
      break;
    case 'frame-box':
      body.add(buildFrame(fp, mainColor, ctx));
      break;
    case 'pen-cylinder':
      body.add(buildPen(fp, mainColor, item, ctx));
      break;
    case 'scissors':
      body.add(buildScissors(fp, mainColor, ctx));
      break;
    case 'eraser-box':
      body.add(buildEraser(fp, mainColor, ctx));
      break;
    case 'letter-sheet':
      body.add(buildLetter(fp, mainColor, ctx));
      break;
    case 'paper-stack':
      body.add(buildPaperStack(fp, mainColor, ctx));
      break;
    case 'lamp':
      body.add(buildLamp(fp, mainColor, ctx));
      break;
    case 'plant-pot':
      body.add(buildPlant(fp, mainColor, ctx));
      break;
    case 'clock-round':
      body.add(buildClock(fp, mainColor, ctx));
      break;
    case 'rug-plane':
      body.add(buildPlane(fp, mainColor, 0.004, ctx));
      break;
    case 'mug-cup':
      body.add(buildMug(fp, mainColor, ctx));
      break;
    case 'bookend-block':
      body.add(buildBookend(fp, mainColor, ctx));
      break;
    case 'ornament-sphere':
      body.add(buildOrnament(fp, mainColor, ctx));
      break;
    case 'drawer-box':
      body.add(buildDrawer(fp, mainColor, (d) => { stateful = d; }, ctx));
      break;
    case 'box-lid':
      body.add(buildBoxLid(fp, mainColor, (d) => { stateful = d; }, ctx));
      break;
    case 'camera-box':
      body.add(buildCamera(fp, mainColor, ctx));
      break;
    case 'cloth-plane':
      body.add(buildPlane(fp, mainColor, 0.003, ctx));
      break;
    case 'cushion':
      body.add(buildCushion(fp, mainColor, ctx));
      break;
    case 'curtain-panel':
      body.add(buildCurtain(fp, mainColor, (d) => { stateful = d; }, ctx));
      break;
    case 'figurine':
      body.add(buildFigurine(fp, mainColor, ctx));
      break;
    case 'sculpture':
      body.add(buildSculpture(fp, mainColor, ctx));
      break;
    case 'mirror-panel':
      body.add(buildMirror(fp, mainColor, ctx));
      break;
    case 'ruler-box':
      body.add(buildRuler(fp, mainColor, ctx));
      break;
    case 'open-book':
      body.add(buildOpenBook(fp, mainColor, ctx));
      break;
    case 'plate-disc':
      body.add(buildPlate(fp, mainColor, ctx));
      break;
    case 'bowl-taper':
      body.add(buildBowl(fp, mainColor, ctx));
      break;
    case 'jar-cylinder':
      body.add(buildJar(fp, mainColor, item.stateful, (d) => { stateful = d; }, ctx));
      break;
    case 'bottle-narrow':
      body.add(buildBottle(fp, mainColor, ctx));
      break;
    case 'pot-body':
      body.add(buildPot(fp, mainColor, ctx));
      break;
    case 'pan-body':
      body.add(buildPan(fp, mainColor, ctx));
      break;
    case 'spoon-cyl':
      body.add(buildSpoon(fp, mainColor, ctx));
      break;
    case 'chopstick-pair':
      body.add(buildChopsticks(fp, mainColor, ctx));
      break;
    case 'fork-cyl':
      body.add(buildFork(fp, mainColor, ctx));
      break;
    case 'cutting-board':
      body.add(buildBoard(fp, mainColor, ctx));
      break;
    case 'tray-box':
      body.add(buildTray(fp, mainColor, ctx));
      break;
    case 'tea-cup':
      body.add(buildTeaCup(fp, mainColor, ctx));
      break;
    case 'spatula':
      body.add(buildSpatula(fp, mainColor, ctx));
      break;
    case 'pot-lid':
      body.add(buildPotLid(fp, mainColor, ctx));
      break;
    default:
      body.add(ctx.box('fallback', fp.w, fp.h, fp.d, mainColor));
      fallback = true;
      break;
  }

  // 主體稜角描邊：方塊／盒體保留轉稈，圓柱球僅明顯稈；透明件與拾取代理自動跳過
  // 指紋與共享幾何一致（meshId＋tier＋footprint），同款同尺寸合併描邊幾何複用
  addOutlineLines(body, { key: `${meshId}|${tier}|${fp.w.toFixed(4)}x${fp.d.toFixed(4)}x${fp.h.toFixed(4)}` });

  // 中心錨點：把 base 空間的幾何下移半高，使原點落在幾何中心
  const group = new THREE.Group();
  body.position.y = anchor === 'center' ? -fp.h / 2 : 0;
  group.add(body);

  // 拾取代理：包住 footprint；base 錨點置於下半部中心，center 錨點置於中心
  const proxyGeo = new THREE.BoxGeometry(fp.w, fp.h, fp.d);
  const proxyMat = standardMaterial('#000000', { opacity: 0, roughness: 1 });
  proxyMat.depthWrite = false;
  const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
  hitProxy.position.y = anchor === 'center' ? 0 : fp.h / 2;
  hitProxy.userData.itemId = item.id;
  group.add(hitProxy);

  // 站立件底部接觸陰影暗盤（fake AO）；幾何隨尺寸複用，材質透明維持逐件獨立
  if (anchor === 'base' && !FLAT_MESHES.has(meshId)) {
    const radius = aoDiscRadius(tier, fp.w, fp.d);
    const aoGeo = cachedGeometry(
      `ao|${meshId}|${tier}|${fp.w.toFixed(4)}x${fp.d.toFixed(4)}|circle|${radius.toFixed(4)}`,
      () => new THREE.CircleGeometry(radius, 20),
    );
    const ao = new THREE.Mesh(
      aoGeo,
      standardMaterial(AO_DISC_COLOR, { opacity: aoDiscOpacity(tier), roughness: 1 }),
    );
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.001;
    ao.castShadow = false;
    group.add(ao);
  }

  return {
    group,
    anchor,
    height: fp.h,
    hitProxy,
    stateful,
    meshId,
    fallback,
  };
}

// ---------------------------------------------------------------------------
// 造型細節（base 空間：底面 y=0）
// ---------------------------------------------------------------------------

function buildBook(fp: { w: number; d: number; h: number }, color: string, item: Item, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const body = ctx.box('body', fp.w, fp.h, fp.d, color);
  body.position.y = fp.h / 2;
  g.add(body);
  // 書脊側板（深色細條）
  const spine = ctx.box('spine', 0.012, fp.h, fp.d, STUDY_PALETTE.ink, { roughness: 0.8 });
  spine.position.set(-fp.w / 2 + 0.006, fp.h / 2, 0);
  g.add(spine);
  // 書頁前緣（fore-edge）
  const pages = ctx.box('pages', 0.006, fp.h * 0.96, fp.d * 0.94, STUDY_PALETTE.paper);
  pages.position.set(fp.w / 2 - 0.003, fp.h / 2, 0);
  g.add(pages);
  // 書脊裝飾帶
  const band = ctx.box('band', fp.w * 0.86, fp.h * 0.12, 0.006, accentFor(item), { roughness: 0.85 });
  band.position.set(0, fp.h * 0.76, fp.d / 2 + 0.002);
  g.add(band);
  return g;
}

function buildFrame(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const frame = ctx.box('frame', fp.w, fp.h, fp.d, color);
  g.add(frame);
  // 內襯色墊（accent 薄層）＋紙面
  const mat = ctx.box('mat', fp.w * 0.84, fp.h * 0.84, 0.004, STUDY_PALETTE.accent, { roughness: 0.9 });
  mat.position.z = fp.d / 2 + 0.002;
  g.add(mat);
  const inner = ctx.box('inner', fp.w * 0.74, fp.h * 0.74, 0.006, STUDY_PALETTE.paper, { roughness: 0.9 });
  inner.position.z = fp.d / 2 + 0.005;
  g.add(inner);
  return g;
}

function buildPen(fp: { w: number; d: number; h: number }, color: string, item: Item, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const r = 0.008;
  const isPencil = item.subcategory === 'pencil';
  const bodyH = isPencil ? fp.h - 0.03 : fp.h;
  const body = ctx.cyl('body', r, r, bodyH, 10, isPencil ? '#C89B4A' : color, { roughness: 0.6 });
  body.position.y = bodyH / 2 + (isPencil ? 0.03 : 0);
  g.add(body);
  // 筆夾（ink 細條）
  const clip = ctx.box('clip', 0.004, bodyH * 0.45, 0.008, STUDY_PALETTE.ink, { roughness: 0.6, metalness: 0.2 });
  clip.position.set(r + 0.002, bodyH * 0.68, 0);
  g.add(clip);
  if (isPencil) {
    const tip = ctx.cone('tip', r, 0.03, 10, '#8A6A44', { roughness: 0.8 });
    tip.rotation.x = Math.PI;
    tip.position.y = 0.015;
    g.add(tip);
  }
  return g;
}

function buildScissors(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  // 刀刃與指環幾何隨尺寸／造型入共享快取；材質走共享基礎材質
  const g = new THREE.Group();
  const bladeA = ctx.box('bladeA', 0.005, fp.h * 0.7, 0.012, color, { roughness: 0.5, metalness: 0.3 });
  bladeA.position.set(0, fp.h * 0.62, 0);
  bladeA.rotation.z = 0.12;
  g.add(bladeA);
  const bladeB = ctx.box('bladeB', 0.005, fp.h * 0.7, 0.012, color, { roughness: 0.5, metalness: 0.3 });
  bladeB.position.set(0, fp.h * 0.62, 0);
  bladeB.rotation.z = -0.12;
  g.add(bladeB);
  const ringL = ctx.torus('ring', 0.02, 0.006, 8, 16, STUDY_PALETTE.ink, { roughness: 0.6, metalness: 0.2 });
  ringL.position.set(-0.025, 0.025, 0);
  g.add(ringL);
  const ringR = ctx.torus('ring', 0.02, 0.006, 8, 16, STUDY_PALETTE.ink, { roughness: 0.6, metalness: 0.2 });
  ringR.position.set(0.025, 0.025, 0);
  g.add(ringR);
  // 鉸鏈鉚釘
  const pivot = ctx.cyl('pivot', 0.008, 0.008, 0.006, 12, STUDY_PALETTE.ink, { roughness: 0.5, metalness: 0.3 });
  pivot.rotation.x = Math.PI / 2;
  pivot.position.set(0, fp.h * 0.62, 0.006);
  g.add(pivot);
  return g;
}

function buildEraser(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const body = ctx.box('body', fp.w, 0.03, fp.d, color);
  body.position.y = 0.015;
  g.add(body);
  const sleeve = ctx.box('sleeve', fp.w * 0.9, 0.012, fp.d * 0.9, STUDY_PALETTE.paper);
  sleeve.position.y = 0.024;
  g.add(sleeve);
  // 側邊 accent 色帶
  const band = ctx.box('band', fp.w * 0.9, 0.008, fp.d * 0.92, STUDY_PALETTE.accent, { roughness: 0.85 });
  band.position.set(0, 0.01, 0);
  g.add(band);
  return g;
}

function buildLetter(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const sheet = ctx.box('sheet', fp.w, 0.008, fp.d, color, { roughness: 0.95 });
  sheet.position.y = 0.004;
  g.add(sheet);
  // 折邊細條
  const fold = ctx.box('fold', fp.w, 0.004, 0.012, STUDY_PALETTE.paper, { roughness: 0.95 });
  fold.position.set(0, 0.009, fp.d / 2 - 0.006);
  g.add(fold);
  return g;
}

function buildPaperStack(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const layers = 3;
  const layerH = fp.h / layers;
  for (let i = 0; i < layers; i += 1) {
    const sheet = ctx.box(`layer-${i}`, fp.w, layerH, fp.d, i === layers - 1 ? color : STUDY_PALETTE.paper, { roughness: 0.95 });
    sheet.position.set((i - 1) * 0.004, layerH * i + layerH / 2, (1 - i) * 0.004);
    g.add(sheet);
  }
  // 頂層標籤條
  const label = ctx.box('label', fp.w * 0.5, 0.004, fp.d * 0.3, STUDY_PALETTE.paper, { roughness: 0.95 });
  label.position.set(0, fp.h - layerH / 2 + 0.002, 0);
  g.add(label);
  return g;
}

function buildLamp(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  // 桌燈：底座／燈桿／燈罩為 footprint 衍生基本體，走共享；比例各件獨立
  const g = new THREE.Group();
  const base = ctx.cyl('base', 0.06, 0.07, 0.02, 16, color, { roughness: 0.7 });
  base.position.y = 0.01;
  g.add(base);
  const poleH = Math.max(0.12, fp.h - 0.16);
  const pole = ctx.cyl('pole', 0.008, 0.008, poleH, 10, STUDY_PALETTE.ink, { roughness: 0.6, metalness: 0.2 });
  pole.position.y = 0.02 + poleH / 2;
  g.add(pole);
  const shadeH = Math.min(0.12, fp.h - poleH - 0.02);
  const shade = ctx.cyl('shade', 0.05, 0.075, shadeH, 16, color, { roughness: 0.85 });
  shade.position.y = 0.02 + poleH + shadeH / 2;
  g.add(shade);
  // 燈罩內側略深色 + 燈泡
  const shadeIn = ctx.cyl('shade-in', 0.044, 0.068, shadeH * 0.7, 16, STUDY_PALETTE.softShadow, { roughness: 0.9 });
  shadeIn.position.y = 0.02 + poleH + shadeH / 2 - 0.004;
  g.add(shadeIn);
  const bulb = ctx.sphere('bulb', 0.016, STUDY_PALETTE.paper, { roughness: 0.5 });
  bulb.position.y = 0.02 + poleH + shadeH * 0.25;
  g.add(bulb);
  return g;
}

function buildPlant(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  // 盆栽：盆體與葉片幾何入共享快取；葉片數量與縮放以變換差異化，不烘焙進幾何
  const g = new THREE.Group();
  const potH = Math.min(0.12, fp.h * 0.45);
  const pot = ctx.cyl('pot', 0.085, 0.06, potH, 14, color, { roughness: 0.9 });
  pot.position.y = potH / 2;
  g.add(pot);
  // 盆沿圈
  const rim = ctx.cyl('rim', 0.09, 0.085, 0.02, 14, STUDY_PALETTE.lightWood, { roughness: 0.9 });
  rim.position.y = potH - 0.005;
  g.add(rim);
  const foliageY = potH + 0.05;
  const leaves: Array<[number, number, number, number, string]> = [
    [0, foliageY, 0, 1, '#5E7A4E'],
    [0.05, foliageY - 0.03, 0.02, 0.7, '#5E7A4E'],
    [-0.05, foliageY - 0.02, -0.01, 0.75, '#7A9A5E'],
    [0.02, foliageY + 0.02, -0.04, 0.6, '#7A9A5E'],
  ];
  leaves.forEach(([x, y, z, s, leafColor]) => {
    const leaf = ctx.sphere('leaf', 0.07, leafColor, { roughness: 0.9 });
    leaf.position.set(x, y, z);
    leaf.scale.setScalar(s);
    g.add(leaf);
  });
  return g;
}

function buildClock(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const r = fp.w / 2;
  const disc = ctx.cyl('disc', r, r, 0.04, 20, color, { roughness: 0.8 });
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  // 外圈環
  const rim = ctx.torus('rim', r * 0.96, 0.008, 8, 20, STUDY_PALETTE.ink, { roughness: 0.7 });
  rim.position.z = 0.02;
  g.add(rim);
  const face = ctx.circle('face', r * 0.86, 20, STUDY_PALETTE.paper, { roughness: 0.9 });
  face.position.z = 0.022;
  g.add(face);
  const handA = ctx.box('handA', 0.008, r * 0.6, 0.004, STUDY_PALETTE.ink, { roughness: 0.7 });
  handA.position.z = 0.026;
  handA.rotation.z = 0.5;
  g.add(handA);
  const handB = ctx.box('handB', 0.008, r * 0.42, 0.004, STUDY_PALETTE.ink, { roughness: 0.7 });
  handB.position.z = 0.026;
  handB.rotation.z = -1.1;
  g.add(handB);
  return g;
}

function buildPlane(fp: { w: number; d: number }, color: string, y: number, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const plane = ctx.plane('sheet', fp.w, fp.d, color, { roughness: 0.95 });
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = y;
  g.add(plane);
  // 四周縫邊細條
  const hemF = ctx.box('hem-f', fp.w, 0.004, 0.015, STUDY_PALETTE.softShadow, { roughness: 0.95 });
  hemF.position.set(0, y + 0.002, fp.d / 2 - 0.007);
  g.add(hemF);
  const hemB = ctx.box('hem-b', fp.w, 0.004, 0.015, STUDY_PALETTE.softShadow, { roughness: 0.95 });
  hemB.position.set(0, y + 0.002, -fp.d / 2 + 0.007);
  g.add(hemB);
  return g;
}

function buildMug(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const r = Math.min(0.045, fp.w / 2);
  const body = ctx.cyl('body', r, r * 0.92, fp.h, 16, color, { roughness: 0.7 });
  body.position.y = fp.h / 2;
  g.add(body);
  // 杯內暗色面（杯口內底）
  const inner = ctx.cyl('inner', r * 0.88, r * 0.82, 0.008, 16, STUDY_PALETTE.softShadow, { roughness: 0.8 });
  inner.position.y = fp.h - 0.004;
  g.add(inner);
  const handle = ctx.torus('handle', 0.028, 0.007, 8, 16, color, { roughness: 0.7 });
  handle.position.set(r + 0.024, fp.h * 0.55, 0);
  g.add(handle);
  return g;
}

function buildBookend(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const base = ctx.box('base', fp.w, 0.02, fp.d, color);
  base.position.y = 0.01;
  g.add(base);
  const plate = ctx.box('plate', 0.02, fp.h, fp.d, color);
  plate.position.set(-fp.w / 2 + 0.01, fp.h / 2 + 0.01, 0);
  g.add(plate);
  // 擋板前緣 accent 細條
  const trim = ctx.box('trim', 0.012, fp.h * 0.9, fp.d * 0.9, STUDY_PALETTE.accent, { roughness: 0.85 });
  trim.position.set(-fp.w / 2 + 0.02, fp.h / 2 + 0.01, 0);
  g.add(trim);
  return g;
}

function buildOrnament(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const base = ctx.cyl('base', 0.04, 0.045, 0.02, 12, STUDY_PALETTE.wood, { roughness: 0.85 });
  base.position.y = 0.01;
  g.add(base);
  const r = Math.min(fp.w / 2, fp.h - 0.02);
  const neck = ctx.cyl('neck', 0.012, 0.014, 0.02, 10, STUDY_PALETTE.ink, { roughness: 0.7 });
  neck.position.y = 0.03;
  g.add(neck);
  const orb = ctx.sphere('orb', r, color, { roughness: 0.35, metalness: 0.4 });
  orb.position.y = 0.02 + r;
  g.add(orb);
  return g;
}

function buildDrawer(
  fp: { w: number; d: number; h: number },
  color: string,
  attach: (d: { panel: THREE.Mesh; kind: PanelKind }) => void,
  ctx: BuildCtx,
): THREE.Group {
  const g = new THREE.Group();
  const cabinet = ctx.box('cabinet', fp.w, fp.h, fp.d, color);
  cabinet.position.y = fp.h / 2;
  g.add(cabinet);
  const panel = ctx.box('panel', fp.w * 0.92, fp.h * 0.7, 0.02, STUDY_PALETTE.lightWood, { roughness: 0.85 });
  panel.position.set(0, fp.h / 2, fp.d / 2 + 0.01);
  panel.userData.baseZ = panel.position.z;
  panel.userData.openZ = ctx.anim?.drawerOut ?? ANIM_DEFAULTS.drawerOut;
  panel.userData.duration = ctx.anim?.duration ?? ANIM_DEFAULTS.duration;
  // 面板小把手
  const handle = ctx.box('handle', 0.06, 0.02, 0.02, STUDY_PALETTE.ink, { roughness: 0.7 });
  handle.position.set(0, fp.h * 0.6, fp.d / 2 + 0.03);
  g.add(handle);
  attach({ panel, kind: 'drawer' });
  g.add(panel);
  return g;
}

function buildBoxLid(
  fp: { w: number; d: number; h: number },
  color: string,
  attach: (d: { panel: THREE.Mesh; hinge: THREE.Group; kind: PanelKind }) => void,
  ctx: BuildCtx,
): THREE.Group {
  const g = new THREE.Group();
  const bodyH = fp.h * 0.7;
  const body = ctx.box('body', fp.w, bodyH, fp.d, color);
  body.position.y = bodyH / 2;
  g.add(body);
  // 鉸鏈樞紐：後緣頂部，盒蓋繞 x 軸小角度翻轉（非垂直平移）
  const hinge = new THREE.Group();
  hinge.position.set(0, bodyH, -fp.d / 2);
  const lid = ctx.box('lid', fp.w * 0.96, fp.h * 0.3, fp.d * 0.96, STUDY_PALETTE.lightWood, { roughness: 0.85 });
  lid.position.set(0, fp.h * 0.15, fp.d / 2);
  hinge.add(lid);
  // 盒蓋提鈕
  const knob = ctx.sphere('knob', 0.016, STUDY_PALETTE.ink, { roughness: 0.6 });
  knob.position.set(0, fp.h * 0.32, fp.d / 2);
  hinge.add(knob);
  g.add(hinge);
  hinge.userData.openAngle = ctx.anim?.lidOpen ?? ANIM_DEFAULTS.lidOpen;
  hinge.userData.damping = ctx.anim?.damping ?? ANIM_DEFAULTS.damping;
  lid.userData.duration = ctx.anim?.duration ?? ANIM_DEFAULTS.duration;
  attach({ panel: lid, hinge, kind: 'lid' });
  return g;
}

function buildCamera(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const body = ctx.box('body', fp.w, fp.h, fp.d, color, { roughness: 0.6, metalness: 0.25 });
  body.position.y = fp.h / 2;
  g.add(body);
  // 觀景窗小凸塊 + 閃光燈
  const vf = ctx.box('vf', fp.w * 0.22, fp.h * 0.22, 0.02, STUDY_PALETTE.ink, { roughness: 0.6 });
  vf.position.set(-fp.w * 0.25, fp.h * 0.82, fp.d / 2 + 0.01);
  g.add(vf);
  const flash = ctx.box('flash', fp.w * 0.16, fp.h * 0.16, 0.015, STUDY_PALETTE.paper, { roughness: 0.5 });
  flash.position.set(fp.w * 0.28, fp.h * 0.8, fp.d / 2 + 0.01);
  g.add(flash);
  const lens = ctx.cyl('lens', 0.03, 0.035, 0.05, 14, STUDY_PALETTE.ink, { roughness: 0.4, metalness: 0.4 });
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, fp.h / 2, fp.d / 2 + 0.025);
  g.add(lens);
  return g;
}

function buildCushion(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const body = ctx.box('body', fp.w, fp.h, fp.d, color, { roughness: 0.95 });
  body.position.y = fp.h / 2;
  g.add(body);
  // 中心扣鈕
  const button = ctx.cyl('button', 0.015, 0.015, 0.01, 12, STUDY_PALETTE.ink, { roughness: 0.9 });
  button.position.y = fp.h + 0.002;
  g.add(button);
  return g;
}

function buildCurtain(
  fp: { w: number; d: number; h: number },
  color: string,
  attach: (d: { panel: THREE.Mesh; kind: PanelKind }) => void,
  ctx: BuildCtx,
): THREE.Group {
  const g = new THREE.Group();
  const panel = ctx.box('panel', fp.w, fp.h, 0.02, color, { roughness: 0.95 });
  panel.userData.baseX = 0;
  // 開合沿 x 位移：打開時向一側收攏的偏移量（公尺）；anim 可覆寫
  panel.userData.openX = ctx.anim?.curtainOpenX ?? -fp.w * 0.55;
  panel.userData.duration = ctx.anim?.duration ?? ANIM_DEFAULTS.duration;
  const folds = 4;
  for (let i = 0; i < folds; i += 1) {
    const x = -fp.w / 2 + (fp.w / (folds - 1)) * i;
    const fold = ctx.box(`fold-${i}`, 0.015, fp.h, 0.024, STUDY_PALETTE.lightWood, { roughness: 0.95 });
    fold.position.x = x;
    panel.add(fold);
  }
  // 頂部簾頭細條
  const header = ctx.box('header', fp.w, 0.04, 0.024, STUDY_PALETTE.ink, { roughness: 0.9 });
  header.position.y = fp.h / 2 - 0.02;
  panel.add(header);
  g.add(panel);
  attach({ panel, kind: 'curtain' });
  return g;
}

function buildFigurine(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const base = ctx.cyl('base', 0.05, 0.055, 0.02, 12, STUDY_PALETTE.softShadow, { roughness: 0.9 });
  base.position.y = 0.01;
  g.add(base);
  // 底座 accent 邊圈
  const baseRing = ctx.cyl('base-ring', 0.052, 0.052, 0.008, 12, STUDY_PALETTE.accent, { roughness: 0.85 });
  baseRing.position.y = 0.022;
  g.add(baseRing);
  const torso = ctx.cyl('torso', 0.035, 0.045, fp.h * 0.55, 12, color, { roughness: 0.85 });
  torso.position.y = 0.02 + fp.h * 0.275;
  g.add(torso);
  const head = ctx.sphere('head', 0.03, color, { roughness: 0.85 });
  head.position.y = 0.02 + fp.h * 0.55 + 0.03;
  g.add(head);
  return g;
}

function buildSculpture(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  // 底座方塊
  const plinth = ctx.box('plinth', fp.w * 0.6, 0.03, fp.d * 0.6, STUDY_PALETTE.wood, { roughness: 0.9 });
  plinth.position.y = 0.015;
  g.add(plinth);
  const bottom = ctx.box('bottom', fp.w * 0.7, fp.h * 0.3, fp.d * 0.7, color);
  bottom.position.y = fp.h * 0.15;
  g.add(bottom);
  const mid = ctx.sphere('mid', fp.w * 0.26, STUDY_PALETTE.lightWood, { roughness: 0.8 });
  mid.position.y = fp.h * 0.52;
  g.add(mid);
  const top = ctx.box('top', fp.w * 0.4, fp.h * 0.22, fp.d * 0.5, color);
  top.position.y = fp.h * 0.82;
  g.add(top);
  return g;
}

function buildMirror(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const frame = ctx.box('frame', fp.w, fp.h, fp.d, color, { roughness: 0.7 });
  g.add(frame);
  // 鏡面內襯邊條
  const mat = ctx.box('mat', fp.w * 0.84, fp.h * 0.84, 0.004, STUDY_PALETTE.accent, { roughness: 0.8 });
  mat.position.z = fp.d / 2 + 0.002;
  g.add(mat);
  const glass = ctx.plane('glass', fp.w * 0.78, fp.h * 0.78, '#B9C2C4', { roughness: 0.15, metalness: 0.6 });
  glass.position.z = fp.d / 2 + 0.003;
  g.add(glass);
  return g;
}

function buildRuler(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const body = ctx.box('body', fp.w, 0.01, fp.d, color, { roughness: 0.8 });
  body.position.y = 0.005;
  g.add(body);
  // 刻度邊條
  const edge = ctx.box('edge', fp.w * 0.9, 0.004, 0.012, STUDY_PALETTE.ink, { roughness: 0.8 });
  edge.position.set(0, 0.01, fp.d / 2 - 0.006);
  g.add(edge);
  return g;
}

function buildOpenBook(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const halfW = fp.w / 2;
  const left = ctx.box('left', halfW, 0.012, fp.d, color, { roughness: 0.95 });
  left.position.set(-halfW / 2, 0.03, 0);
  left.rotation.z = 0.18;
  g.add(left);
  const right = ctx.box('right', halfW, 0.012, fp.d, color, { roughness: 0.95 });
  right.position.set(halfW / 2, 0.03, 0);
  right.rotation.z = -0.18;
  g.add(right);
  // 中縫書脊條
  const spine = ctx.box('spine', 0.012, 0.014, fp.d, STUDY_PALETTE.ink, { roughness: 0.9 });
  spine.position.set(0, 0.03, 0);
  g.add(spine);
  return g;
}

// ---------------------------------------------------------------------------
// 廚房低模造型（base 空間：底面 y=0）
// ---------------------------------------------------------------------------

/** 淺盤：薄圓盤＋低盤緣 */
function buildPlate(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const r = Math.min(fp.w, fp.d) / 2;
  const disc = ctx.cyl('disc', r, r * 0.9, 0.016, 20, color, { roughness: 0.6 });
  disc.position.y = 0.008;
  g.add(disc);
  // 盤沿圈
  const rim = ctx.torus('rim', r * 0.92, 0.008, 8, 20, STUDY_PALETTE.softShadow, { roughness: 0.6 });
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.016;
  g.add(rim);
  const well = ctx.cyl('well', r * 0.72, r * 0.72, 0.006, 20, STUDY_PALETTE.paper, { roughness: 0.7 });
  well.position.y = 0.018;
  g.add(well);
  return g;
}

/** 梯形碗：上寬下窄，開口朝上 */
function buildBowl(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const topR = Math.min(fp.w, fp.d) / 2;
  const bodyH = Math.max(0.06, fp.h);
  const body = ctx.cyl('body', topR, topR * 0.55, bodyH, 16, color, { roughness: 0.65 });
  body.position.y = bodyH / 2;
  g.add(body);
  // 碗沿薄邊 + 內底
  const rim = ctx.torus('rim', topR * 0.96, 0.007, 8, 18, STUDY_PALETTE.softShadow, { roughness: 0.65 });
  rim.rotation.x = Math.PI / 2;
  rim.position.y = bodyH;
  g.add(rim);
  const inner = ctx.cyl('inner', topR * 0.7, topR * 0.6, 0.006, 16, STUDY_PALETTE.paper, { roughness: 0.7 });
  inner.position.y = bodyH - 0.004;
  g.add(inner);
  const foot = ctx.cyl('foot', topR * 0.4, topR * 0.34, 0.014, 12, STUDY_PALETTE.softShadow, { roughness: 0.85 });
  foot.position.y = 0.007;
  g.add(foot);
  return g;
}

/** 密封罐：罐身＋圓蓋；stateful 時為盒蓋式鉸鏈狀態面板 */
function buildJar(
  fp: { w: number; d: number; h: number },
  color: string,
  isStateful: boolean,
  attach: (d: { panel: THREE.Mesh; hinge: THREE.Group; kind: PanelKind }) => void,
  ctx: BuildCtx,
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.min(fp.w, fp.d) / 2;
  const bodyH = Math.max(0.1, fp.h - 0.02);
  const body = ctx.cyl('body', r, r, bodyH, 16, color, { roughness: 0.55 });
  body.position.y = bodyH / 2;
  g.add(body);
  // 標籤色帶
  const label = ctx.cyl('label', r * 1.01, r * 1.01, bodyH * 0.32, 16, STUDY_PALETTE.paper, { roughness: 0.9 });
  label.position.y = bodyH * 0.5;
  g.add(label);
  if (!isStateful) {
    const lid = ctx.cyl('lid', r * 1.06, r * 1.06, 0.02, 16, STUDY_PALETTE.lightWood, { roughness: 0.85 });
    lid.position.y = bodyH + 0.01;
    g.add(lid);
    return g;
  }
  const hinge = new THREE.Group();
  hinge.position.set(0, bodyH, -r);
  const lid = ctx.cyl('lid', r * 1.06, r * 1.06, 0.02, 16, STUDY_PALETTE.lightWood, { roughness: 0.85 });
  lid.position.set(0, 0.01, r);
  hinge.add(lid);
  g.add(hinge);
  hinge.userData.openAngle = ctx.anim?.lidOpen ?? ANIM_DEFAULTS.lidOpen;
  hinge.userData.damping = ctx.anim?.damping ?? ANIM_DEFAULTS.damping;
  lid.userData.duration = ctx.anim?.duration ?? ANIM_DEFAULTS.duration;
  attach({ panel: lid, hinge, kind: 'lid' });
  return g;
}

/** 窄身調味瓶：瓶身＋窄頸＋小蓋 */
function buildBottle(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const bodyR = Math.min(fp.w, fp.d) / 2;
  const bodyH = fp.h * 0.62;
  const body = ctx.cyl('body', bodyR, bodyR * 0.95, bodyH, 14, color, { roughness: 0.5 });
  body.position.y = bodyH / 2;
  g.add(body);
  const neckH = fp.h * 0.26;
  const neck = ctx.cyl('neck', bodyR * 0.36, bodyR * 0.5, neckH, 12, color, { roughness: 0.5 });
  neck.position.y = bodyH + neckH / 2;
  g.add(neck);
  // 瓶身標籤帶
  const label = ctx.cyl('label', bodyR * 1.01, bodyR * 1.01, bodyH * 0.3, 14, STUDY_PALETTE.paper, { roughness: 0.9 });
  label.position.y = bodyH * 0.45;
  g.add(label);
  const cap = ctx.cyl('cap', bodyR * 0.4, bodyR * 0.4, 0.016, 12, STUDY_PALETTE.ink, { roughness: 0.6 });
  cap.position.y = bodyH + neckH + 0.008;
  g.add(cap);
  return g;
}

/** 湯鍋：鍋身＋兩側小把手＋蓋 */
function buildPot(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const r = Math.min(fp.w, fp.d) / 2;
  const bodyH = Math.max(0.1, fp.h * 0.72);
  const body = ctx.cyl('body', r, r * 0.94, bodyH, 18, color, { roughness: 0.45, metalness: 0.3 });
  body.position.y = bodyH / 2;
  g.add(body);
  // 鍋沿圈
  const rim = ctx.torus('rim', r * 0.96, 0.008, 8, 18, STUDY_PALETTE.softShadow, { roughness: 0.45, metalness: 0.3 });
  rim.rotation.x = Math.PI / 2;
  rim.position.y = bodyH;
  g.add(rim);
  const handleL = ctx.box('handle-l', 0.05, 0.02, 0.04, STUDY_PALETTE.ink, { roughness: 0.5, metalness: 0.3 });
  handleL.position.set(-r - 0.02, bodyH * 0.6, 0);
  g.add(handleL);
  const handleR = ctx.box('handle-r', 0.05, 0.02, 0.04, STUDY_PALETTE.ink, { roughness: 0.5, metalness: 0.3 });
  handleR.position.set(r + 0.02, bodyH * 0.6, 0);
  g.add(handleR);
  // 把手鉚釘小點
  const rivetL = ctx.sphere('rivet-l', 0.008, STUDY_PALETTE.softShadow, { roughness: 0.5, metalness: 0.3 });
  rivetL.position.set(-r - 0.02, bodyH * 0.6, 0.02);
  g.add(rivetL);
  const rivetR = ctx.sphere('rivet-r', 0.008, STUDY_PALETTE.softShadow, { roughness: 0.5, metalness: 0.3 });
  rivetR.position.set(r + 0.02, bodyH * 0.6, 0.02);
  g.add(rivetR);
  const lid = ctx.cyl('lid', r * 0.92, r * 0.92, 0.02, 18, STUDY_PALETTE.lightWood, { roughness: 0.8 });
  lid.position.y = bodyH + 0.01;
  g.add(lid);
  const knob = ctx.sphere('knob', 0.018, STUDY_PALETTE.ink, { roughness: 0.5 });
  knob.position.y = bodyH + 0.035;
  g.add(knob);
  return g;
}

/** 平底鍋：鍋身＋長柄 */
function buildPan(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const r = Math.min(fp.w, fp.d) / 2;
  const body = ctx.cyl('body', r, r * 0.88, 0.05, 18, color, { roughness: 0.45, metalness: 0.3 });
  body.position.y = 0.025;
  g.add(body);
  // 鍋沿圈
  const rim = ctx.torus('rim', r * 0.95, 0.007, 8, 18, STUDY_PALETTE.softShadow, { roughness: 0.45, metalness: 0.3 });
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.05;
  g.add(rim);
  const handle = ctx.box('handle', 0.035, 0.02, 0.16, STUDY_PALETTE.ink, { roughness: 0.55 });
  handle.position.set(r + 0.08, 0.035, 0);
  g.add(handle);
  // 鉚釘小點
  const rivet = ctx.sphere('rivet', 0.008, STUDY_PALETTE.softShadow, { roughness: 0.5, metalness: 0.3 });
  rivet.position.set(r + 0.02, 0.035, 0.015);
  g.add(rivet);
  return g;
}

/** 湯匙：細柄＋扁球頭（直立擺放） */
function buildSpoon(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const handleH = fp.h * 0.7;
  const handle = ctx.cyl('handle', 0.007, 0.007, handleH, 10, STUDY_PALETTE.ink, { roughness: 0.5 });
  handle.position.y = handleH / 2;
  g.add(handle);
  // 頸部
  const neck = ctx.cyl('neck', 0.006, 0.008, 0.02, 10, STUDY_PALETTE.ink, { roughness: 0.5 });
  neck.position.y = handleH + 0.01;
  g.add(neck);
  const head = ctx.sphere('head', 0.022, color, { roughness: 0.4, metalness: 0.2 });
  head.scale.set(0.8, 1.15, 0.5);
  head.position.y = handleH + 0.018;
  g.add(head);
  return g;
}

/** 筷子：兩根細長方棒併列 */
function buildChopsticks(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const stickH = fp.h;
  const stickA = ctx.box('stick-a', 0.008, stickH, 0.008, color, { roughness: 0.7 });
  stickA.position.set(-0.008, stickH / 2, 0);
  stickA.rotation.z = 0.04;
  g.add(stickA);
  const stickB = ctx.box('stick-b', 0.008, stickH, 0.008, color, { roughness: 0.7 });
  stickB.position.set(0.008, stickH / 2, 0);
  stickB.rotation.z = -0.04;
  g.add(stickB);
  // 筷尾色帶
  const bandA = ctx.box('band-a', 0.01, 0.02, 0.01, STUDY_PALETTE.accent, { roughness: 0.8 });
  bandA.position.set(-0.008, stickH * 0.85, 0);
  g.add(bandA);
  const bandB = ctx.box('band-b', 0.01, 0.02, 0.01, STUDY_PALETTE.accent, { roughness: 0.8 });
  bandB.position.set(0.008, stickH * 0.85, 0);
  g.add(bandB);
  return g;
}

/** 餐叉：細柄＋叉頭＋兩齒 */
function buildFork(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const handleH = fp.h * 0.66;
  const handle = ctx.cyl('handle', 0.007, 0.007, handleH, 10, STUDY_PALETTE.ink, { roughness: 0.5 });
  handle.position.y = handleH / 2;
  g.add(handle);
  const head = ctx.box('head', 0.03, 0.03, 0.008, color, { roughness: 0.4, metalness: 0.2 });
  head.position.y = handleH + 0.015;
  g.add(head);
  const tineL = ctx.box('tine-l', 0.008, 0.035, 0.006, color, { roughness: 0.4, metalness: 0.2 });
  tineL.position.set(-0.009, handleH + 0.045, 0);
  g.add(tineL);
  const tineM = ctx.box('tine-m', 0.008, 0.035, 0.006, color, { roughness: 0.4, metalness: 0.2 });
  tineM.position.set(0, handleH + 0.045, 0);
  g.add(tineM);
  const tineR = ctx.box('tine-r', 0.008, 0.035, 0.006, color, { roughness: 0.4, metalness: 0.2 });
  tineR.position.set(0.009, handleH + 0.045, 0);
  g.add(tineR);
  return g;
}

/** 砧板：扁平板體＋提孔 */
function buildBoard(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const body = ctx.box('body', fp.w, 0.02, fp.d, color, { roughness: 0.85 });
  body.position.y = 0.01;
  g.add(body);
  // 板緣深色帶
  const edge = ctx.box('edge', fp.w, 0.006, fp.d * 0.12, STUDY_PALETTE.ink, { roughness: 0.85 });
  edge.position.set(0, 0.012, fp.d / 2 - 0.01);
  g.add(edge);
  const hole = ctx.circle('hole', 0.018, 12, STUDY_PALETTE.softShadow, { roughness: 0.9 });
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(0, 0.021, -fp.d / 2 + 0.035);
  g.add(hole);
  return g;
}

/** 托盤：盤底＋四周圍欄 */
function buildTray(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const base = ctx.box('base', fp.w, 0.016, fp.d, color, { roughness: 0.8 });
  base.position.y = 0.008;
  g.add(base);
  // 盤底內襯薄墊
  const liner = ctx.box('liner', fp.w * 0.86, 0.004, fp.d * 0.86, STUDY_PALETTE.softShadow, { roughness: 0.9 });
  liner.position.y = 0.018;
  g.add(liner);
  const rimH = Math.max(0.03, fp.h * 0.6);
  const rimF = ctx.box('rim-f', fp.w, rimH, 0.015, color, { roughness: 0.8 });
  rimF.position.set(0, rimH / 2 + 0.01, fp.d / 2 - 0.008);
  g.add(rimF);
  const rimB = ctx.box('rim-b', fp.w, rimH, 0.015, color, { roughness: 0.8 });
  rimB.position.set(0, rimH / 2 + 0.01, -fp.d / 2 + 0.008);
  g.add(rimB);
  const rimL = ctx.box('rim-l', 0.015, rimH, fp.d, color, { roughness: 0.8 });
  rimL.position.set(-fp.w / 2 + 0.008, rimH / 2 + 0.01, 0);
  g.add(rimL);
  const rimR = ctx.box('rim-r', 0.015, rimH, fp.d, color, { roughness: 0.8 });
  rimR.position.set(fp.w / 2 - 0.008, rimH / 2 + 0.01, 0);
  g.add(rimR);
  return g;
}

/** 茶杯：杯身＋小碟 */
function buildTeaCup(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const saucer = ctx.cyl('saucer', 0.06, 0.055, 0.008, 18, STUDY_PALETTE.paper, { roughness: 0.7 });
  saucer.position.y = 0.004;
  g.add(saucer);
  const r = Math.min(fp.w, fp.d) / 2;
  const bodyH = Math.max(0.07, fp.h);
  const body = ctx.cyl('body', r, r * 0.86, bodyH, 16, color, { roughness: 0.6 });
  body.position.y = 0.008 + bodyH / 2;
  g.add(body);
  // 杯內暗色面
  const inner = ctx.cyl('inner', r * 0.86, r * 0.8, 0.008, 16, STUDY_PALETTE.softShadow, { roughness: 0.8 });
  inner.position.y = 0.008 + bodyH - 0.004;
  g.add(inner);
  const handle = ctx.torus('handle', 0.02, 0.006, 8, 14, color, { roughness: 0.6 });
  handle.position.set(r + 0.018, 0.008 + bodyH * 0.55, 0);
  g.add(handle);
  return g;
}

/** 鍋鏟：長柄＋扁平鏟頭 */
function buildSpatula(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const handleH = fp.h * 0.68;
  const handle = ctx.box('handle', 0.016, handleH, 0.012, STUDY_PALETTE.ink, { roughness: 0.55 });
  handle.position.y = handleH / 2;
  g.add(handle);
  // 頸部窄段
  const neck = ctx.box('neck', 0.014, 0.02, 0.01, STUDY_PALETTE.ink, { roughness: 0.55 });
  neck.position.y = handleH + 0.01;
  g.add(neck);
  const blade = ctx.box('blade', 0.05, 0.05, 0.008, color, { roughness: 0.45, metalness: 0.2 });
  blade.position.y = handleH + 0.025;
  g.add(blade);
  return g;
}

/** 鍋蓋：淺盤蓋＋中央提鈕 */
function buildPotLid(fp: { w: number; d: number; h: number }, color: string, ctx: BuildCtx): THREE.Group {
  const g = new THREE.Group();
  const r = Math.min(fp.w, fp.d) / 2;
  const disc = ctx.cyl('disc', r, r * 0.9, 0.02, 18, color, { roughness: 0.45, metalness: 0.25 });
  disc.position.y = 0.01;
  g.add(disc);
  // 蓋沿圈
  const rim = ctx.torus('rim', r * 0.95, 0.007, 8, 18, STUDY_PALETTE.softShadow, { roughness: 0.45, metalness: 0.25 });
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.02;
  g.add(rim);
  const knob = ctx.sphere('knob', 0.018, STUDY_PALETTE.ink, { roughness: 0.5 });
  knob.position.y = 0.035;
  g.add(knob);
  return g;
}
