import * as THREE from 'three';
import type { Item, Level, Slot } from '../../types';
import { getPack } from '../../data/registry';
import { cachedMaterial, standardMaterial, addOutlineLines, batchStaticMeshes, STUDY_PALETTE } from './palette';

/**
 * 房間與家具建造器（GDD 13.6.1／13.6.3）：程序化 low-poly 房間殼體，
 * 家具表面高度對齊槽位 home y，避免槽位或物件懸空。無外部貼圖。
 * 配色由所屬 pack theme.palette 派生；取不到 pack 時退回書房暖色盤。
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

/** 由 pack theme 派生的房間配色 */
type RoomPalette = {
  background: string;
  /** 主木色：accent 壓暗一階 */
  wood: string;
  /** 受光面淺木：accent 混 paper */
  lightWood: string;
  ink: string;
  paper: string;
  softShadow: string;
  accent: string;
};

function colorHex(c: THREE.Color): string {
  return `#${c.getHexString()}`;
}

/** 色階壓暗（factor <1） */
function shade(hexColor: string, factor: number): string {
  return colorHex(new THREE.Color(hexColor).multiplyScalar(factor));
}

/** 兩色混合（t 為後色佔比） */
function mix(hexA: string, hexB: string, t: number): string {
  return colorHex(new THREE.Color(hexA).lerp(new THREE.Color(hexB), t));
}

/** 解析房間配色：優先 pack theme.palette，缺省退回 STUDY_PALETTE 原色 */
function resolvePalette(level: Level): RoomPalette {
  const pack = getPack(level.packId);
  const t = pack?.theme.palette;
  if (!t) {
    return {
      background: STUDY_PALETTE.background,
      wood: STUDY_PALETTE.wood,
      lightWood: STUDY_PALETTE.lightWood,
      ink: STUDY_PALETTE.ink,
      paper: STUDY_PALETTE.paper,
      softShadow: STUDY_PALETTE.softShadow,
      accent: STUDY_PALETTE.accent,
    };
  }
  return {
    background: t.background,
    wood: shade(t.accent, 0.82),
    lightWood: mix(t.accent, STUDY_PALETTE.paper, 0.35),
    ink: t.ink,
    paper: STUDY_PALETTE.paper,
    softShadow: STUDY_PALETTE.softShadow,
    accent: t.accent,
  };
}

function box(
  w: number,
  h: number,
  d: number,
  color: string,
  opts: Parameters<typeof cachedMaterial>[1] = {},
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cachedMaterial(color, opts));
  mesh.receiveShadow = true;
  return mesh;
}

/** 透明細條材質（地板縫／飾條），不進共享基礎材質快取 */
function stripMaterial(color: string, opacity: number): THREE.MeshStandardMaterial {
  return standardMaterial(color, { opacity, roughness: 0.9 });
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
  const pal = resolvePalette(level);

  // 家具獨立成群組：描邊只套家具，不含地板牆面
  const furniture = new THREE.Group();
  group.add(furniture);

  // 地板（主木色平面）＋板縫細條
  const floor = box(w, 0.04, d, pal.wood, { roughness: 0.9 });
  floor.position.y = -0.02;
  group.add(floor);
  surfaces.push({ x: 0, y: 0, z: 0, kind: 'floor' });

  // 地板縫條：沿 z 方向等分，低不透明深色細條
  const seamCount = 5;
  for (let i = 1; i < seamCount; i += 1) {
    const x = -w / 2 + (w / seamCount) * i;
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.002, d), stripMaterial(pal.ink, 0.12));
    seam.position.set(x, 0.001, 0);
    group.add(seam);
  }

  // 地毯：地坪前側可見空隙的低飽和暖調平面（fabric 等級）；不進 surfaces、不掛拾取標記
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.5, d * 0.28),
    standardMaterial(mix(pal.softShadow, pal.accent, 0.18), { roughness: 0.95, opacity: 0.85 }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.004, d * 0.22);
  rug.receiveShadow = true;
  group.add(rug);

  // 後牆與左右牆（背景底紙色）
  const backWall = box(w, h, 0.05, pal.background, { roughness: 0.95 });
  backWall.position.set(0, h / 2, -d / 2 - 0.025);
  group.add(backWall);
  const leftWall = box(0.05, h, d, pal.background, { roughness: 0.95 });
  leftWall.position.set(-w / 2 - 0.025, h / 2, 0);
  group.add(leftWall);
  const rightWall = box(0.05, h, d, pal.background, { roughness: 0.95 });
  rightWall.position.set(w / 2 + 0.025, h / 2, 0);
  group.add(rightWall);

  // 後牆護牆板：0.9 以下木色板＋上沿壓條
  const wainscot = box(w, 0.9, 0.02, pal.wood, { roughness: 0.9 });
  wainscot.position.set(0, 0.45, -d / 2 + 0.015);
  group.add(wainscot);
  const wainscotRail = box(w, 0.04, 0.03, pal.ink, { roughness: 0.85 });
  wainscotRail.position.set(0, 0.9, -d / 2 + 0.02);
  group.add(wainscotRail);

  // 踢腳線：較家具木色再壓暗一階
  const baseboardMat = { roughness: 0.9 };
  const baseboardColor = shade(pal.wood, 0.8);
  const bbBack = box(w, 0.08, 0.03, baseboardColor, baseboardMat);
  bbBack.position.set(0, 0.04, -d / 2 + 0.015);
  group.add(bbBack);
  const bbLeft = box(0.03, 0.08, d, baseboardColor, baseboardMat);
  bbLeft.position.set(-w / 2 + 0.015, 0.04, 0);
  group.add(bbLeft);
  const bbRight = box(0.03, 0.08, d, baseboardColor, baseboardMat);
  bbRight.position.set(w / 2 - 0.015, 0.04, 0);
  group.add(bbRight);

  const slots = level.slots;
  const fixed = level.items.filter((it) => !it.interactable);

  buildShelves(furniture, slots, surfaces, pal);
  buildSideShelves(furniture, fixed, surfaces, pal);
  buildDesk(furniture, slots, fixed, surfaces, pal);
  buildSideboard(furniture, slots, fixed, surfaces, pal);
  buildRail(furniture, slots, d, surfaces, pal);
  buildPlinths(furniture, fixed, surfaces, pal);

  // 同材質靜態板塊先批次合併，再生成描邊（避免合併後矩陣被二次烘焙）
  batchStaticMeshes(group, { castShadow: false });
  batchStaticMeshes(furniture, { castShadow: false });

  // 家具可見件統一稜角描邊（透明飾條／槽位預覽不在此產生）；指紋取關卡 id，家具描邊幾何隨關卡快取
  addOutlineLines(furniture, { key: `room-${level.id}` });

  return { group, surfaces };
}

/** 書架：shelf 槽群，層板頂面對齊 0.88 */
function buildShelves(
  furniture: THREE.Group,
  slots: Slot[],
  surfaces: Surface[],
  pal: RoomPalette,
): void {
  const shelfSlots = slots.filter((s) => s.slotType === 'shelf');
  if (shelfSlots.length === 0) return;
  const b = clusterBounds(shelfSlots.map((s) => ({ x: s.position.x, z: s.position.z })));
  const width = b.maxX - b.minX + 0.16;
  const depth = 0.42;
  const zCenter = (b.minZ + b.maxZ) / 2;
  const xCenter = (b.minX + b.maxX) / 2;
  const shelfHeight = 1.5;

  const sideL = box(0.04, shelfHeight, depth, pal.wood);
  sideL.position.set(b.minX - 0.06, shelfHeight / 2, zCenter);
  furniture.add(sideL);
  const sideR = box(0.04, shelfHeight, depth, pal.wood);
  sideR.position.set(b.maxX + 0.06, shelfHeight / 2, zCenter);
  furniture.add(sideR);

  const board = box(width, 0.04, depth, pal.lightWood);
  board.position.set(xCenter, SURFACE_HEIGHT.shelf - 0.02, zCenter);
  furniture.add(board);

  const top = box(width, 0.04, depth, pal.wood);
  top.position.set(xCenter, shelfHeight - 0.02, zCenter);
  furniture.add(top);

  const back = box(width, shelfHeight, 0.02, pal.wood);
  back.position.set(xCenter, shelfHeight / 2, zCenter - depth / 2 + 0.01);
  furniture.add(back);

  // 層板與頂板前緣壓條：略凸的深色細條
  const boardTrim = box(width, 0.025, 0.02, pal.ink);
  boardTrim.position.set(xCenter, SURFACE_HEIGHT.shelf - 0.01, zCenter + depth / 2 - 0.01);
  furniture.add(boardTrim);
  const topTrim = box(width, 0.025, 0.02, pal.ink);
  topTrim.position.set(xCenter, shelfHeight - 0.01, zCenter + depth / 2 - 0.01);
  furniture.add(topTrim);

  surfaces.push({ x: xCenter, y: SURFACE_HEIGHT.shelf, z: zCenter, kind: 'shelf' });
}

/** 側邊層板：後半、y≈0.88 的固定擺飾（雕塑／杯盞等）託底 */
function buildSideShelves(
  furniture: THREE.Group,
  fixed: Item[],
  surfaces: Surface[],
  pal: RoomPalette,
): void {
  const sideItems = fixed.filter((it) => {
    const y = it.home.position.y;
    return y >= 0.85 && y <= 0.92 && it.home.position.z < 0;
  });
  sideItems.forEach((it) => {
    const fp = it.size?.footprint ?? { w: 0.16, d: 0.16, h: 0.16 };
    const board = box(fp.w + 0.14, 0.03, fp.d + 0.1, pal.lightWood);
    board.position.set(it.home.position.x, SURFACE_HEIGHT.shelf - 0.015, it.home.position.z);
    furniture.add(board);
    // 前緣壓條
    const trim = box(fp.w + 0.14, 0.02, 0.02, pal.ink);
    trim.position.set(it.home.position.x, SURFACE_HEIGHT.shelf - 0.005, it.home.position.z + (fp.d + 0.1) / 2 - 0.01);
    furniture.add(trim);
    surfaces.push({ x: it.home.position.x, y: SURFACE_HEIGHT.shelf, z: it.home.position.z, kind: 'shelf-side' });
  });
}

/** 書桌：surface（0.73）／rack（0.78 薄墊）槽與固定桌燈盆栽等 */
function buildDesk(
  furniture: THREE.Group,
  slots: Slot[],
  fixed: Item[],
  surfaces: Surface[],
  pal: RoomPalette,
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

  const desktop = box(width, 0.05, depth, pal.wood);
  desktop.position.set(xCenter, SURFACE_HEIGHT.desk - 0.025, zCenter);
  furniture.add(desktop);
  // 桌面受光面淺木薄板（兩階木色）
  const desktopTop = box(width - 0.02, 0.012, depth - 0.02, pal.lightWood);
  desktopTop.position.set(xCenter, SURFACE_HEIGHT.desk - 0.006, zCenter);
  furniture.add(desktopTop);
  // 桌沿前後壓條
  const edgeF = box(width, 0.03, 0.02, pal.ink);
  edgeF.position.set(xCenter, SURFACE_HEIGHT.desk - 0.015, zCenter + depth / 2 - 0.01);
  furniture.add(edgeF);
  const edgeB = box(width, 0.03, 0.02, pal.ink);
  edgeB.position.set(xCenter, SURFACE_HEIGHT.desk - 0.015, zCenter - depth / 2 + 0.01);
  furniture.add(edgeB);

  const legW = 0.05;
  const legH = SURFACE_HEIGHT.desk - 0.05;
  const legPositions: Array<[number, number]> = [
    [b.minX - 0.1, zCenter - depth / 2 + 0.05],
    [b.maxX + 0.1, zCenter - depth / 2 + 0.05],
    [b.minX - 0.1, zCenter + depth / 2 - 0.05],
    [b.maxX + 0.1, zCenter + depth / 2 - 0.05],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = box(legW, legH, legW, pal.wood);
    leg.position.set(lx, legH / 2, lz);
    furniture.add(leg);
  });
  // 桌腿後橫撐
  const brace = box(width, 0.03, 0.03, pal.wood);
  brace.position.set(xCenter, legH * 0.5, zCenter - depth / 2 + 0.05);
  furniture.add(brace);

  surfaces.push({ x: xCenter, y: SURFACE_HEIGHT.desk, z: zCenter, kind: 'desk' });

  // 筆筒／架槽薄墊，頂面對齊 0.78
  if (rackSlots.length > 0) {
    const rb = clusterBounds(rackSlots.map((s) => ({ x: s.position.x, z: s.position.z })));
    const pad = box(rb.maxX - rb.minX + 0.2, 0.05, 0.24, pal.lightWood);
    pad.position.set((rb.minX + rb.maxX) / 2, SURFACE_HEIGHT.deskPad - 0.025, (rb.minZ + rb.maxZ) / 2);
    furniture.add(pad);
    surfaces.push({ x: (rb.minX + rb.maxX) / 2, y: SURFACE_HEIGHT.deskPad, z: (rb.minZ + rb.maxZ) / 2, kind: 'desk' });
  }
}

/** 低邊櫃：surface 槽 y=0.55（盆栽花架／邊櫃） */
function buildSideboard(
  furniture: THREE.Group,
  slots: Slot[],
  fixed: Item[],
  surfaces: Surface[],
  pal: RoomPalette,
): void {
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
  const cabinet = box(width, SURFACE_HEIGHT.sideboard, depth, pal.wood);
  cabinet.position.set(xCenter, SURFACE_HEIGHT.sideboard / 2, zCenter);
  furniture.add(cabinet);

  // 正面兩塊略凸門板＋中縫＋小把手
  const doorH = SURFACE_HEIGHT.sideboard - 0.08;
  const doorW = (width - 0.04) / 2;
  const doorL = box(doorW, doorH, 0.015, pal.lightWood);
  doorL.position.set(xCenter - doorW / 2 - 0.005, SURFACE_HEIGHT.sideboard / 2, zCenter + depth / 2 + 0.005);
  furniture.add(doorL);
  const doorR = box(doorW, doorH, 0.015, pal.lightWood);
  doorR.position.set(xCenter + doorW / 2 + 0.005, SURFACE_HEIGHT.sideboard / 2, zCenter + depth / 2 + 0.005);
  furniture.add(doorR);
  const seam = box(0.012, doorH, 0.02, pal.ink);
  seam.position.set(xCenter, SURFACE_HEIGHT.sideboard / 2, zCenter + depth / 2 + 0.008);
  furniture.add(seam);
  const handleL = box(0.025, 0.05, 0.02, pal.ink);
  handleL.position.set(xCenter - 0.05, SURFACE_HEIGHT.sideboard / 2, zCenter + depth / 2 + 0.02);
  furniture.add(handleL);
  const handleR = box(0.025, 0.05, 0.02, pal.ink);
  handleR.position.set(xCenter + 0.05, SURFACE_HEIGHT.sideboard / 2, zCenter + depth / 2 + 0.02);
  furniture.add(handleR);

  surfaces.push({ x: xCenter, y: SURFACE_HEIGHT.sideboard, z: zCenter, kind: 'sideboard' });
}

/** 掛軌：hook 槽 y=1.7，貼後牆 */
function buildRail(
  furniture: THREE.Group,
  slots: Slot[],
  roomDepth: number,
  surfaces: Surface[],
  pal: RoomPalette,
): void {
  const hookSlots = slots.filter((s) => s.slotType === 'hook');
  if (hookSlots.length === 0) return;
  const b = clusterBounds(hookSlots.map((s) => ({ x: s.position.x, z: s.position.z })));
  const width = b.maxX - b.minX + 0.24;
  const rail = box(width, 0.08, 0.04, pal.wood);
  rail.position.set((b.minX + b.maxX) / 2, SURFACE_HEIGHT.rail, -roomDepth / 2 + 0.03);
  furniture.add(rail);
  // 軌下沿細條
  const railTrim = box(width, 0.02, 0.02, pal.ink);
  railTrim.position.set((b.minX + b.maxX) / 2, SURFACE_HEIGHT.rail - 0.03, -roomDepth / 2 + 0.05);
  furniture.add(railTrim);
  surfaces.push({ x: (b.minX + b.maxX) / 2, y: SURFACE_HEIGHT.rail, z: (b.minZ + b.maxZ) / 2, kind: 'rail' });
}

/** 浮動擺飾板：後半、y 1.2–1.7 的固定 figurine／sculpture */
function buildPlinths(
  furniture: THREE.Group,
  fixed: Item[],
  surfaces: Surface[],
  pal: RoomPalette,
): void {
  const plinthItems = fixed.filter((it) => {
    const y = it.home.position.y;
    return (it.subcategory === 'figurine' || it.subcategory === 'sculpture') && y >= 1.2 && y <= 1.7 && it.home.position.z < 0;
  });
  plinthItems.forEach((it) => {
    const fp = it.size?.footprint ?? { w: 0.2, d: 0.2, h: 0.2 };
    const board = box(fp.w + 0.12, 0.03, fp.d + 0.1, pal.lightWood);
    board.position.set(it.home.position.x, it.home.position.y - 0.015, it.home.position.z);
    furniture.add(board);
    // 前緣壓條
    const trim = box(fp.w + 0.12, 0.02, 0.02, pal.ink);
    trim.position.set(it.home.position.x, it.home.position.y - 0.005, it.home.position.z + (fp.d + 0.1) / 2 - 0.01);
    furniture.add(trim);
    surfaces.push({ x: it.home.position.x, y: it.home.position.y, z: it.home.position.z, kind: 'plinth' });
  });
}
