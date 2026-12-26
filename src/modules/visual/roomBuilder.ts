import * as THREE from 'three';
import type { Item, Level, Slot } from '../../types';
import { standardMaterial, STUDY_PALETTE } from './palette';

/**
 * 房間與家具建造器（GDD 13.6.1／13.6.3）：程序化 low-poly 房間殼體，
 * 家具表面高度對齊槽位 home y，避免槽位或物件懸空。無外部貼圖。
 */

export type SurfaceKind = 'floor' | 'shelf' | 'desk' | 'sideboard' | 'rail' | 'plinth' | 'shelf-side';

export type Surface = {
  x: number;
  y: number;
  z: number;
  kind: SurfaceKind;
};

/** 家具表面基準高度（公尺，對齊題庫槽位 y） */
export const SURFACE_HEIGHT = {
  shelf: 0.88,
  desk: 0.73,
  deskPad: 0.78,
  sideboard: 0.55,
  rail: 1.7,
} as const;

function box(
  w: number,
  h: number,
  d: number,
  color: string,
  opts: Parameters<typeof standardMaterial>[1] = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), standardMaterial(color, opts));
  mesh.receiveShadow = true;
  return mesh;
}

function clusterBounds(points: Array<{ x: number; z: number }>): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const xs = points.map((p) => p.x);
  const zs = points.map((p) => p.z);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minZ: Math.min(...zs),
    maxZ: Math.max(...zs),
  };
}

/** 由關卡定義建造房間群組與家具表面清單 */
export function buildRoom(level: Level): { group: THREE.Group; surfaces: Surface[] } {
  const group = new THREE.Group();
  const surfaces: Surface[] = [];
  const bounds = level.scene.room.bounds;
  const { w, d, h } = bounds;

  // 地板（暖色木質平面）
  const floor = box(w, 0.04, d, STUDY_PALETTE.wood, { roughness: 0.9 });
  floor.position.y = -0.02;
  group.add(floor);
  surfaces.push({ x: 0, y: 0, z: 0, kind: 'floor' });

  // 後牆與左右牆（背景底紙色）
  const backWall = box(w, h, 0.05, STUDY_PALETTE.background, { roughness: 0.95 });
  backWall.position.set(0, h / 2, -d / 2 - 0.025);
  group.add(backWall);
  const leftWall = box(0.05, h, d, STUDY_PALETTE.background, { roughness: 0.95 });
  leftWall.position.set(-w / 2 - 0.025, h / 2, 0);
  group.add(leftWall);
  const rightWall = box(0.05, h, d, STUDY_PALETTE.background, { roughness: 0.95 });
  rightWall.position.set(w / 2 + 0.025, h / 2, 0);
  group.add(rightWall);

  // 踢腳線
  const baseboardMat = { roughness: 0.9 };
  const bbBack = box(w, 0.08, 0.03, STUDY_PALETTE.softShadow, baseboardMat);
  bbBack.position.set(0, 0.04, -d / 2 + 0.015);
  group.add(bbBack);
  const bbLeft = box(0.03, 0.08, d, STUDY_PALETTE.softShadow, baseboardMat);
  bbLeft.position.set(-w / 2 + 0.015, 0.04, 0);
  group.add(bbLeft);
  const bbRight = box(0.03, 0.08, d, STUDY_PALETTE.softShadow, baseboardMat);
  bbRight.position.set(w / 2 - 0.015, 0.04, 0);
  group.add(bbRight);

  const slots = level.slots;
  const fixed = level.items.filter((it) => !it.interactable);

  buildShelves(group, slots, surfaces);
  buildSideShelves(group, fixed, surfaces);
  buildDesk(group, slots, fixed, surfaces);
  buildSideboard(group, slots, fixed, surfaces);
  buildRail(group, slots, d, surfaces);
  buildPlinths(group, fixed, surfaces);

  return { group, surfaces };
}

/** 書架：shelf 槽群，層板頂面對齊 0.88 */
function buildShelves(group: THREE.Group, slots: Slot[], surfaces: Surface[]): void {
  const shelfSlots = slots.filter((s) => s.slotType === 'shelf');
  if (shelfSlots.length === 0) return;
  const b = clusterBounds(shelfSlots.map((s) => ({ x: s.position.x, z: s.position.z })));
  const width = b.maxX - b.minX + 0.16;
  const depth = 0.42;
  const zCenter = (b.minZ + b.maxZ) / 2;
  const xCenter = (b.minX + b.maxX) / 2;
  const shelfHeight = 1.5;

  const sideL = box(0.04, shelfHeight, depth, STUDY_PALETTE.wood);
  sideL.position.set(b.minX - 0.06, shelfHeight / 2, zCenter);
  group.add(sideL);
  const sideR = box(0.04, shelfHeight, depth, STUDY_PALETTE.wood);
  sideR.position.set(b.maxX + 0.06, shelfHeight / 2, zCenter);
  group.add(sideR);

  const board = box(width, 0.04, depth, STUDY_PALETTE.lightWood);
  board.position.set(xCenter, SURFACE_HEIGHT.shelf - 0.02, zCenter);
  group.add(board);

  const top = box(width, 0.04, depth, STUDY_PALETTE.wood);
  top.position.set(xCenter, shelfHeight - 0.02, zCenter);
  group.add(top);

  const back = box(width, shelfHeight, 0.02, STUDY_PALETTE.wood);
  back.position.set(xCenter, shelfHeight / 2, zCenter - depth / 2 + 0.01);
  group.add(back);

  surfaces.push({ x: xCenter, y: SURFACE_HEIGHT.shelf, z: zCenter, kind: 'shelf' });
}

/** 側邊層板：後半、y≈0.88 的固定擺飾（雕塑／杯盞等）託底 */
function buildSideShelves(group: THREE.Group, fixed: Item[], surfaces: Surface[]): void {
  const sideItems = fixed.filter((it) => {
    const y = it.home.position.y;
    return y >= 0.85 && y <= 0.92 && it.home.position.z < 0;
  });
  sideItems.forEach((it) => {
    const fp = it.size?.footprint ?? { w: 0.16, d: 0.16, h: 0.16 };
    const board = box(fp.w + 0.14, 0.03, fp.d + 0.1, STUDY_PALETTE.lightWood);
    board.position.set(it.home.position.x, SURFACE_HEIGHT.shelf - 0.015, it.home.position.z);
    group.add(board);
    surfaces.push({ x: it.home.position.x, y: SURFACE_HEIGHT.shelf, z: it.home.position.z, kind: 'shelf-side' });
  });
}

/** 書桌：surface（0.73）／rack（0.78 薄墊）槽與固定桌燈盆栽等 */
function buildDesk(
  group: THREE.Group,
  slots: Slot[],
  fixed: Item[],
  surfaces: Surface[],
): void {
  const deskSlots = slots.filter((s) => s.slotType === 'surface' && Math.abs(s.position.y - SURFACE_HEIGHT.desk) < 0.06);
  const rackSlots = slots.filter((s) => s.slotType === 'rack');
  const deskProps = fixed.filter((it) => {
    const y = it.home.position.y;
    return y >= 0.7 && y <= SURFACE_HEIGHT.deskPad + 0.02 && it.home.position.z > -1.6;
  });

  const points = [
    ...deskSlots.map((s) => ({ x: s.position.x, z: s.position.z })),
    ...rackSlots.map((s) => ({ x: s.position.x, z: s.position.z })),
    ...deskProps.map((it) => ({ x: it.home.position.x, z: it.home.position.z })),
  ];
  if (points.length === 0) return;

  const b = clusterBounds(points);
  const width = b.maxX - b.minX + 0.3;
  const depth = 0.5;
  const xCenter = (b.minX + b.maxX) / 2;
  const zCenter = (b.minZ + b.maxZ) / 2;

  const desktop = box(width, 0.05, depth, STUDY_PALETTE.wood);
  desktop.position.set(xCenter, SURFACE_HEIGHT.desk - 0.025, zCenter);
  group.add(desktop);

  const legW = 0.05;
  const legH = SURFACE_HEIGHT.desk - 0.05;
  const legPositions: Array<[number, number]> = [
    [b.minX - 0.1, zCenter - depth / 2 + 0.05],
    [b.maxX + 0.1, zCenter - depth / 2 + 0.05],
    [b.minX - 0.1, zCenter + depth / 2 - 0.05],
    [b.maxX + 0.1, zCenter + depth / 2 - 0.05],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = box(legW, legH, legW, STUDY_PALETTE.wood);
    leg.position.set(lx, legH / 2, lz);
    group.add(leg);
  });

  surfaces.push({ x: xCenter, y: SURFACE_HEIGHT.desk, z: zCenter, kind: 'desk' });

  // 筆筒／架槽薄墊，頂面對齊 0.78
  if (rackSlots.length > 0) {
    const rb = clusterBounds(rackSlots.map((s) => ({ x: s.position.x, z: s.position.z })));
    const pad = box(rb.maxX - rb.minX + 0.2, 0.05, 0.24, STUDY_PALETTE.lightWood);
    pad.position.set((rb.minX + rb.maxX) / 2, SURFACE_HEIGHT.deskPad - 0.025, (rb.minZ + rb.maxZ) / 2);
    group.add(pad);
    surfaces.push({ x: (rb.minX + rb.maxX) / 2, y: SURFACE_HEIGHT.deskPad, z: (rb.minZ + rb.maxZ) / 2, kind: 'desk' });
  }
}

/** 低邊櫃：surface 槽 y=0.55（盆栽花架／邊櫃） */
function buildSideboard(group: THREE.Group, slots: Slot[], fixed: Item[], surfaces: Surface[]): void {
  const sideSlots = slots.filter((s) => s.slotType === 'surface' && Math.abs(s.position.y - SURFACE_HEIGHT.sideboard) < 0.06);
  const sideProps = fixed.filter((it) => Math.abs(it.home.position.y - SURFACE_HEIGHT.sideboard) < 0.06);
  const points = [
    ...sideSlots.map((s) => ({ x: s.position.x, z: s.position.z })),
    ...sideProps.map((it) => ({ x: it.home.position.x, z: it.home.position.z })),
  ];
  if (points.length === 0) return;
  const b = clusterBounds(points);
  const width = b.maxX - b.minX + 0.24;
  const depth = 0.4;
  const xCenter = (b.minX + b.maxX) / 2;
  const zCenter = (b.minZ + b.maxZ) / 2;
  const cabinet = box(width, SURFACE_HEIGHT.sideboard, depth, STUDY_PALETTE.wood);
  cabinet.position.set(xCenter, SURFACE_HEIGHT.sideboard / 2, zCenter);
  group.add(cabinet);
  surfaces.push({ x: xCenter, y: SURFACE_HEIGHT.sideboard, z: zCenter, kind: 'sideboard' });
}

/** 掛軌：hook 槽 y=1.7，貼後牆 */
function buildRail(group: THREE.Group, slots: Slot[], roomDepth: number, surfaces: Surface[]): void {
  const hookSlots = slots.filter((s) => s.slotType === 'hook');
  if (hookSlots.length === 0) return;
  const b = clusterBounds(hookSlots.map((s) => ({ x: s.position.x, z: s.position.z })));
  const width = b.maxX - b.minX + 0.24;
  const rail = box(width, 0.08, 0.04, STUDY_PALETTE.wood);
  rail.position.set((b.minX + b.maxX) / 2, SURFACE_HEIGHT.rail, -roomDepth / 2 + 0.03);
  group.add(rail);
  surfaces.push({ x: (b.minX + b.maxX) / 2, y: SURFACE_HEIGHT.rail, z: (b.minZ + b.maxZ) / 2, kind: 'rail' });
}

/** 浮動擺飾板：後半、y 1.2–1.7 的固定 figurine／sculpture */
function buildPlinths(group: THREE.Group, fixed: Item[], surfaces: Surface[]): void {
  const plinthItems = fixed.filter((it) => {
    const y = it.home.position.y;
    return (it.subcategory === 'figurine' || it.subcategory === 'sculpture') && y >= 1.2 && y <= 1.7 && it.home.position.z < 0;
  });
  plinthItems.forEach((it) => {
    const fp = it.size?.footprint ?? { w: 0.2, d: 0.2, h: 0.2 };
    const board = box(fp.w + 0.12, 0.03, fp.d + 0.1, STUDY_PALETTE.lightWood);
    board.position.set(it.home.position.x, it.home.position.y - fp.h / 2 - 0.015, it.home.position.z);
    group.add(board);
    surfaces.push({ x: it.home.position.x, y: it.home.position.y - fp.h / 2, z: it.home.position.z, kind: 'plinth' });
  });
}
