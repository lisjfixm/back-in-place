import * as THREE from 'three';
import type { Item } from '../../types';
import {
  standardMaterial,
  CATEGORY_COLOR,
  STUDY_PALETTE,
  AO_DISC_COLOR,
  AO_DISC_OPACITY,
} from './palette';

/**
 * 物件造型建造器（GDD 13.6.7）：依 asset.meshId 分派程序化低模幾何；
 * 缺省退回 footprint 方塊（fallback）。所有可見件 castShadow，無外部貼圖。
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

function makeBox(w: number, h: number, d: number, color: string, opts: Parameters<typeof standardMaterial>[1] = {}): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), standardMaterial(color, opts));
  mesh.castShadow = true;
  return mesh;
}

/** 主入口：由 Item 定義建造完整物件群組 */
export function buildItemMesh(item: Item): BuiltItem {
  const fp = item.size?.footprint ?? { w: 0.12, d: 0.1, h: 0.16 };
  const mainColor = item.asset.color ?? CATEGORY_COLOR[item.category] ?? '#9a8f7a';
  const meshId = item.asset.meshId ?? 'box';
  const anchor = resolveAnchor(item, meshId);

  const body = new THREE.Group();
  let stateful: BuiltItem['stateful'];
  let fallback = false;

  switch (meshId) {
    case 'book-box':
      body.add(buildBook(fp, mainColor, item));
      break;
    case 'frame-box':
      body.add(buildFrame(fp, mainColor));
      break;
    case 'pen-cylinder':
      body.add(buildPen(fp, mainColor, item));
      break;
    case 'scissors':
      body.add(buildScissors(fp, mainColor));
      break;
    case 'eraser-box':
      body.add(buildEraser(fp, mainColor));
      break;
    case 'letter-sheet':
      body.add(buildLetter(fp, mainColor));
      break;
    case 'paper-stack':
      body.add(buildPaperStack(fp, mainColor));
      break;
    case 'lamp':
      body.add(buildLamp(fp, mainColor));
      break;
    case 'plant-pot':
      body.add(buildPlant(fp, mainColor));
      break;
    case 'clock-round':
      body.add(buildClock(fp, mainColor));
      break;
    case 'rug-plane':
      body.add(buildPlane(fp, mainColor, 0.004));
      break;
    case 'mug-cup':
      body.add(buildMug(fp, mainColor));
      break;
    case 'bookend-block':
      body.add(buildBookend(fp, mainColor));
      break;
    case 'ornament-sphere':
      body.add(buildOrnament(fp, mainColor));
      break;
    case 'drawer-box':
      body.add(buildDrawer(fp, mainColor, (d) => { stateful = d; }));
      break;
    case 'box-lid':
      body.add(buildBoxLid(fp, mainColor, (d) => { stateful = d; }));
      break;
    case 'camera-box':
      body.add(buildCamera(fp, mainColor));
      break;
    case 'cloth-plane':
      body.add(buildPlane(fp, mainColor, 0.003));
      break;
    case 'cushion':
      body.add(buildCushion(fp, mainColor));
      break;
    case 'curtain-panel':
      body.add(buildCurtain(fp, mainColor, (d) => { stateful = d; }));
      break;
    case 'figurine':
      body.add(buildFigurine(fp, mainColor));
      break;
    case 'sculpture':
      body.add(buildSculpture(fp, mainColor));
      break;
    case 'mirror-panel':
      body.add(buildMirror(fp, mainColor));
      break;
    case 'ruler-box':
      body.add(buildRuler(fp, mainColor));
      break;
    case 'open-book':
      body.add(buildOpenBook(fp, mainColor));
      break;
    default:
      body.add(makeBox(fp.w, fp.h, fp.d, mainColor));
      fallback = true;
      break;
  }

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

  // 站立件底部接觸陰影暗盤（fake AO）
  if (anchor === 'base' && !FLAT_MESHES.has(meshId)) {
    const radius = Math.max(fp.w, fp.d) * 0.58;
    const ao = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 20),
      standardMaterial(AO_DISC_COLOR, { opacity: AO_DISC_OPACITY, roughness: 1 }),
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

function buildBook(fp: { w: number; d: number; h: number }, color: string, item: Item): THREE.Group {
  const g = new THREE.Group();
  const body = makeBox(fp.w, fp.h, fp.d, color);
  body.position.y = fp.h / 2;
  g.add(body);
  // 書頁前緣（fore-edge）
  const pages = makeBox(0.006, fp.h * 0.96, fp.d * 0.94, STUDY_PALETTE.paper);
  pages.position.set(fp.w / 2 - 0.003, fp.h / 2, 0);
  g.add(pages);
  // 書脊裝飾帶
  const band = makeBox(fp.w * 0.86, fp.h * 0.12, 0.006, accentFor(item), { roughness: 0.85 });
  band.position.set(0, fp.h * 0.76, fp.d / 2 + 0.002);
  g.add(band);
  return g;
}

function buildFrame(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const frame = makeBox(fp.w, fp.h, fp.d, color);
  g.add(frame);
  const inner = makeBox(fp.w * 0.74, fp.h * 0.74, 0.006, STUDY_PALETTE.paper, { roughness: 0.9 });
  inner.position.z = fp.d / 2 + 0.003;
  g.add(inner);
  return g;
}

function buildPen(fp: { w: number; d: number; h: number }, color: string, item: Item): THREE.Group {
  const g = new THREE.Group();
  const r = 0.008;
  const isPencil = item.subcategory === 'pencil';
  const bodyH = isPencil ? fp.h - 0.03 : fp.h;
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, bodyH, 10),
    standardMaterial(isPencil ? '#C89B4A' : color, { roughness: 0.6 }),
  );
  body.castShadow = true;
  body.position.y = bodyH / 2 + (isPencil ? 0.03 : 0);
  g.add(body);
  if (isPencil) {
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(r, 0.03, 10),
      standardMaterial('#8A6A44', { roughness: 0.8 }),
    );
    tip.rotation.x = Math.PI;
    tip.position.y = 0.015;
    tip.castShadow = true;
    g.add(tip);
  }
  return g;
}

function buildScissors(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const bladeA = makeBox(0.005, fp.h * 0.7, 0.012, color, { roughness: 0.5, metalness: 0.3 });
  bladeA.position.set(0, fp.h * 0.62, 0);
  bladeA.rotation.z = 0.12;
  g.add(bladeA);
  const bladeB = makeBox(0.005, fp.h * 0.7, 0.012, color, { roughness: 0.5, metalness: 0.3 });
  bladeB.position.set(0, fp.h * 0.62, 0);
  bladeB.rotation.z = -0.12;
  g.add(bladeB);
  const ringGeo = new THREE.TorusGeometry(0.02, 0.006, 8, 16);
  const ringMat = standardMaterial(STUDY_PALETTE.ink, { roughness: 0.6, metalness: 0.2 });
  const ringL = new THREE.Mesh(ringGeo, ringMat);
  ringL.position.set(-0.025, 0.025, 0);
  ringL.castShadow = true;
  g.add(ringL);
  const ringR = new THREE.Mesh(ringGeo, ringMat);
  ringR.position.set(0.025, 0.025, 0);
  ringR.castShadow = true;
  g.add(ringR);
  return g;
}

function buildEraser(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const body = makeBox(fp.w, 0.03, fp.d, color);
  body.position.y = 0.015;
  g.add(body);
  const sleeve = makeBox(fp.w * 0.9, 0.012, fp.d * 0.9, STUDY_PALETTE.paper);
  sleeve.position.y = 0.024;
  g.add(sleeve);
  return g;
}

function buildLetter(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const sheet = makeBox(fp.w, 0.008, fp.d, color, { roughness: 0.95 });
  sheet.position.y = 0.004;
  g.add(sheet);
  return g;
}

function buildPaperStack(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const layers = 3;
  const layerH = fp.h / layers;
  for (let i = 0; i < layers; i += 1) {
    const sheet = makeBox(fp.w, layerH, fp.d, i === layers - 1 ? color : STUDY_PALETTE.paper, { roughness: 0.95 });
    sheet.position.set((i - 1) * 0.004, layerH * i + layerH / 2, (1 - i) * 0.004);
    g.add(sheet);
  }
  return g;
}

function buildLamp(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.07, 0.02, 16),
    standardMaterial(color, { roughness: 0.7 }),
  );
  base.position.y = 0.01;
  base.castShadow = true;
  g.add(base);
  const poleH = Math.max(0.12, fp.h - 0.16);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.008, poleH, 10),
    standardMaterial(STUDY_PALETTE.ink, { roughness: 0.6, metalness: 0.2 }),
  );
  pole.position.y = 0.02 + poleH / 2;
  pole.castShadow = true;
  g.add(pole);
  const shadeH = Math.min(0.12, fp.h - poleH - 0.02);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.075, shadeH, 16),
    standardMaterial(color, { roughness: 0.85 }),
  );
  shade.position.y = 0.02 + poleH + shadeH / 2;
  shade.castShadow = true;
  g.add(shade);
  return g;
}

function buildPlant(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const potH = Math.min(0.12, fp.h * 0.45);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.06, potH, 14),
    standardMaterial(color, { roughness: 0.9 }),
  );
  pot.position.y = potH / 2;
  pot.castShadow = true;
  g.add(pot);
  const foliageY = potH + 0.05;
  const leafGeo = new THREE.SphereGeometry(0.07, 12, 10);
  const leafMat = standardMaterial('#5E7A4E', { roughness: 0.9 });
  const leaves: Array<[number, number, number, number]> = [
    [0, foliageY, 0, 1],
    [0.05, foliageY - 0.03, 0.02, 0.7],
    [-0.05, foliageY - 0.02, -0.01, 0.75],
  ];
  leaves.forEach(([x, y, z, s]) => {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(x, y, z);
    leaf.scale.setScalar(s);
    leaf.castShadow = true;
    g.add(leaf);
  });
  return g;
}

function buildClock(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const r = fp.w / 2;
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.04, 20),
    standardMaterial(color, { roughness: 0.8 }),
  );
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  g.add(disc);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(r * 0.86, 20),
    standardMaterial(STUDY_PALETTE.paper, { roughness: 0.9 }),
  );
  face.position.z = 0.022;
  g.add(face);
  const handMat = standardMaterial(STUDY_PALETTE.ink, { roughness: 0.7 });
  const handA = new THREE.Mesh(new THREE.BoxGeometry(0.008, r * 0.6, 0.004), handMat);
  handA.position.z = 0.026;
  handA.rotation.z = 0.5;
  g.add(handA);
  const handB = new THREE.Mesh(new THREE.BoxGeometry(0.008, r * 0.42, 0.004), handMat);
  handB.position.z = 0.026;
  handB.rotation.z = -1.1;
  g.add(handB);
  return g;
}

function buildPlane(fp: { w: number; d: number }, color: string, y: number): THREE.Group {
  const g = new THREE.Group();
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(fp.w, fp.d),
    standardMaterial(color, { roughness: 0.95 }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = y;
  plane.castShadow = false;
  g.add(plane);
  return g;
}

function buildMug(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const r = Math.min(0.045, fp.w / 2);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r * 0.92, fp.h, 16),
    standardMaterial(color, { roughness: 0.7 }),
  );
  body.position.y = fp.h / 2;
  body.castShadow = true;
  g.add(body);
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.007, 8, 16),
    standardMaterial(color, { roughness: 0.7 }),
  );
  handle.position.set(r + 0.024, fp.h * 0.55, 0);
  handle.castShadow = true;
  g.add(handle);
  return g;
}

function buildBookend(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const base = makeBox(fp.w, 0.02, fp.d, color);
  base.position.y = 0.01;
  g.add(base);
  const plate = makeBox(0.02, fp.h, fp.d, color);
  plate.position.set(-fp.w / 2 + 0.01, fp.h / 2 + 0.01, 0);
  g.add(plate);
  return g;
}

function buildOrnament(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.045, 0.02, 12),
    standardMaterial(STUDY_PALETTE.wood, { roughness: 0.85 }),
  );
  base.position.y = 0.01;
  base.castShadow = true;
  g.add(base);
  const r = Math.min(fp.w / 2, fp.h - 0.02);
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(r, 14, 12),
    standardMaterial(color, { roughness: 0.35, metalness: 0.4 }),
  );
  orb.position.y = 0.02 + r;
  orb.castShadow = true;
  g.add(orb);
  return g;
}

function buildDrawer(
  fp: { w: number; d: number; h: number },
  color: string,
  attach: (d: { panel: THREE.Mesh; kind: PanelKind }) => void,
): THREE.Group {
  const g = new THREE.Group();
  const cabinet = makeBox(fp.w, fp.h, fp.d, color);
  cabinet.position.y = fp.h / 2;
  g.add(cabinet);
  const panel = makeBox(fp.w * 0.92, fp.h * 0.7, 0.02, STUDY_PALETTE.lightWood, { roughness: 0.85 });
  panel.position.set(0, fp.h / 2, fp.d / 2 + 0.01);
  panel.userData.baseZ = panel.position.z;
  attach({ panel, kind: 'drawer' });
  g.add(panel);
  return g;
}

function buildBoxLid(
  fp: { w: number; d: number; h: number },
  color: string,
  attach: (d: { panel: THREE.Mesh; hinge: THREE.Group; kind: PanelKind }) => void,
): THREE.Group {
  const g = new THREE.Group();
  const bodyH = fp.h * 0.7;
  const body = makeBox(fp.w, bodyH, fp.d, color);
  body.position.y = bodyH / 2;
  g.add(body);
  // 鉸鏈樞紐：後緣頂部，盒蓋繞 x 軸小角度翻轉（非垂直平移）
  const hinge = new THREE.Group();
  hinge.position.set(0, bodyH, -fp.d / 2);
  const lid = makeBox(fp.w * 0.96, fp.h * 0.3, fp.d * 0.96, STUDY_PALETTE.lightWood, { roughness: 0.85 });
  lid.position.set(0, fp.h * 0.15, fp.d / 2);
  hinge.add(lid);
  g.add(hinge);
  attach({ panel: lid, hinge, kind: 'lid' });
  return g;
}

function buildCamera(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const body = makeBox(fp.w, fp.h, fp.d, color, { roughness: 0.6, metalness: 0.25 });
  body.position.y = fp.h / 2;
  g.add(body);
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.035, 0.05, 14),
    standardMaterial(STUDY_PALETTE.ink, { roughness: 0.4, metalness: 0.4 }),
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, fp.h / 2, fp.d / 2 + 0.025);
  lens.castShadow = true;
  g.add(lens);
  return g;
}

function buildCushion(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const body = makeBox(fp.w, fp.h, fp.d, color, { roughness: 0.95 });
  body.position.y = fp.h / 2;
  g.add(body);
  return g;
}

function buildCurtain(
  fp: { w: number; d: number; h: number },
  color: string,
  attach: (d: { panel: THREE.Mesh; kind: PanelKind }) => void,
): THREE.Group {
  const g = new THREE.Group();
  const panel = makeBox(fp.w, fp.h, 0.02, color, { roughness: 0.95 });
  panel.userData.baseX = 0;
  // 開合沿 x 位移：打開時向一側收攏的偏移量（公尺）
  panel.userData.openX = -fp.w * 0.55;
  const folds = 4;
  for (let i = 0; i < folds; i += 1) {
    const x = -fp.w / 2 + (fp.w / (folds - 1)) * i;
    const fold = makeBox(0.015, fp.h, 0.024, STUDY_PALETTE.lightWood, { roughness: 0.95 });
    fold.position.x = x;
    panel.add(fold);
  }
  g.add(panel);
  attach({ panel, kind: 'curtain' });
  return g;
}

function buildFigurine(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.055, 0.02, 12),
    standardMaterial(STUDY_PALETTE.softShadow, { roughness: 0.9 }),
  );
  base.position.y = 0.01;
  base.castShadow = true;
  g.add(base);
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, fp.h * 0.55, 12),
    standardMaterial(color, { roughness: 0.85 }),
  );
  torso.position.y = 0.02 + fp.h * 0.275;
  torso.castShadow = true;
  g.add(torso);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 12, 10),
    standardMaterial(color, { roughness: 0.85 }),
  );
  head.position.y = 0.02 + fp.h * 0.55 + 0.03;
  head.castShadow = true;
  g.add(head);
  return g;
}

function buildSculpture(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const bottom = makeBox(fp.w * 0.7, fp.h * 0.3, fp.d * 0.7, color);
  bottom.position.y = fp.h * 0.15;
  g.add(bottom);
  const mid = new THREE.Mesh(
    new THREE.SphereGeometry(fp.w * 0.26, 12, 10),
    standardMaterial(STUDY_PALETTE.lightWood, { roughness: 0.8 }),
  );
  mid.position.y = fp.h * 0.52;
  mid.castShadow = true;
  g.add(mid);
  const top = makeBox(fp.w * 0.4, fp.h * 0.22, fp.d * 0.5, color);
  top.position.y = fp.h * 0.82;
  g.add(top);
  return g;
}

function buildMirror(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const frame = makeBox(fp.w, fp.h, fp.d, color, { roughness: 0.7 });
  g.add(frame);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(fp.w * 0.78, fp.h * 0.78),
    standardMaterial('#B9C2C4', { roughness: 0.15, metalness: 0.6 }),
  );
  glass.position.z = fp.d / 2 + 0.003;
  g.add(glass);
  return g;
}

function buildRuler(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const body = makeBox(fp.w, 0.01, fp.d, color, { roughness: 0.8 });
  body.position.y = 0.005;
  g.add(body);
  return g;
}

function buildOpenBook(fp: { w: number; d: number; h: number }, color: string): THREE.Group {
  const g = new THREE.Group();
  const halfW = fp.w / 2;
  const pageGeo = new THREE.BoxGeometry(halfW, 0.012, fp.d);
  const left = new THREE.Mesh(pageGeo, standardMaterial(color, { roughness: 0.95 }));
  left.position.set(-halfW / 2, 0.03, 0);
  left.rotation.z = 0.18;
  left.castShadow = true;
  g.add(left);
  const right = new THREE.Mesh(pageGeo, standardMaterial(color, { roughness: 0.95 }));
  right.position.set(halfW / 2, 0.03, 0);
  right.rotation.z = -0.18;
  right.castShadow = true;
  g.add(right);
  return g;
}
