import * as THREE from 'three';
import type { Euler, Level, Slot, Vec3 } from '../types';
import type { RuntimeItem } from '../state/runtime.types';
import {
  STUDY_PALETTE,
  standardMaterial,
  disposeCachedMaterials,
  disposeCachedGeometries,
  isCachedGeometry,
  isSharedMaterial,
  isOutlineSharedMaterial,
  cloneForHighlight,
} from './visual/palette';
import { buildRoom, type Surface } from './visual/roomBuilder';
import { buildItemMesh, type Anchor, type BuiltItem, type PanelKind } from './visual/itemBuilder';
import { MotionController, MOTION, breathFactor, type Easing, type MotionState } from './visual/tween';
import { ParticleLayer } from './visual/particles';

/**
 * 場景渲染器（GDD 13.4 SceneRenderer）：房間／家具／槽位／物件層，
 * 程序化 low-poly 幾何＋方向光投影＋rAF 補間狀態機。
 * WebGL 初始化失敗屬 headless 環境限制，初始化失敗時 ready=false，不視為程式碼錯誤。
 */

export { STUDY_PALETTE } from './visual/palette';

/** 執行期同步旗標 */
export type SyncFlags = {
  hoverId: string | null;
  dragId: string | null;
  selectedId: string | null;
  hintTargetId: string | null;
  hintReveal: 'glow' | 'outline' | 'thumbnail' | null;
};

type ItemEntry = {
  built: BuiltItem;
  anchor: Anchor;
  meshId: string;
};

type SlotEntry = {
  mesh: THREE.Mesh;
  slotType?: Slot['slotType'];
};

/** 狀態件面板補間：離散開合對應軌跡起訖；抽屜／窗簾 ease-out，盒蓋可帶過衝回彈 */
type PanelAnim = {
  kind: PanelKind;
  from: number;
  to: number;
  elapsed: number;
  duration: number;
  /** 盒蓋過衝回彈係數（0＝純 ease-out）；僅作用盒蓋 */
  damping: number;
};

const SLOT_NORMAL_COLOR = '#B7A47E';
const SLOT_HINT_COLOR = STUDY_PALETTE.success;
/** 抽屜滑出距離預設（公尺；item.anim.drawerOut 可覆寫） */
const PANEL_DRAWER_OPEN = 0.1;
/** 盒蓋翻轉開角預設（弧度，繞鉸鏈 x 軸；item.anim.lidOpen 可覆寫） */
const PANEL_LID_OPEN = -1.15;

/** 燈光／曝光／fog 視覺基準（第九輪視覺重做：暖色低模繪本風） */
const LIGHT_TUNING = {
  /** 環境光強度（原 0.5，降為低基線，避免整體發灰） */
  ambient: 0.25,
  /** 半球光：天空暖黃／地面木棕 */
  hemiSky: '#FFF3D9',
  hemiGround: '#8A6A4A',
  hemiIntensity: 0.5,
  /** 主方向光：偏暖白光 */
  keyColor: '#FFF1DC',
  keyIntensity: 1.1,
  /** 補光：偏冷淡藍，平衡主光暖調 */
  fillColor: '#DDE8F0',
  fillIntensity: 0.3,
  /** 陰影偏移：消除貼面漂浮與齒邊 */
  shadowBias: -0.0005,
  shadowNormalBias: 0.02,
} as const;

/** 曝光與色階：ACESFilmic 色調映射＋sRGB 輸出，避免平塗色過曝 */
const RENDERER_TUNING = {
  toneMappingExposure: 1.05,
} as const;

/** 燈光強度回讀關卡資料；缺欄位／非有限數值時退回視覺基準常數（向後相容） */
export function resolveLightIntensity(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** 遠景霧：貼背景色，near／far 依相機距離設定，不遮擋中景 */
const FOG_TUNING = { near: 6, far: 12 } as const;

/** 盒蓋緩動：damping=0 純 ease-out；>0 走 back-out 微過衝後回穩 */
function lidEase(t: number, damping: number): number {
  if (damping <= 0) return 1 - Math.pow(1 - t, 3);
  const s = 1.70158 * damping;
  return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
}

export class SceneRenderer {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private items = new Map<string, ItemEntry>();
  private slots = new Map<string, SlotEntry>();
  private roomSurfaces: Surface[] = [];
  private motion = new MotionController();
  private ready = false;
  private canvas: HTMLCanvasElement;
  private level: Level | null = null;
  private flags: SyncFlags = { hoverId: null, dragId: null, selectedId: null, hintTargetId: null, hintReveal: null };
  private reduceMotion = false;
  private hintTime = 0;
  private particles: ParticleLayer;
  private panels = new Map<string, PanelAnim>();
  private snapSlotId: string | null = null;
  private snapItemId: string | null = null;
  private bounceFlash = new Map<string, number>();
  /** 暫存欄中的物件：舞台隱藏且不參與拾取 */
  private hiddenIds = new Set<string>();
  /** 場景燈光參照：dispose 時一併從場景移除 */
  private lights: THREE.Light[] = [];
  /** 場景霧參照：dispose 時釋放 */
  private fog: THREE.Fog | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 30);
    this.particles = new ParticleLayer(this.scene);
  }

  /** 初始化渲染器；失敗回傳 false（環境無 WebGL） */
  init(level: Level): boolean {
    this.level = level;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', canvas: this.canvas });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // 色調映射與輸出色彩空間：ACESFilmic 收束高光，sRGB 輸出匹配書房暖色盤
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMappingExposure = RENDERER_TUNING.toneMappingExposure;

      const cam = level.scene.camera;
      this.camera.position.set(cam.position.x, cam.position.y, cam.position.z);
      this.camera.lookAt(cam.target.x, cam.target.y, cam.target.z);
      this.camera.fov = cam.fov;
      this.camera.near = cam.near;
      this.camera.far = cam.far;

      this.scene.background = new THREE.Color(level.scene.background.color ?? STUDY_PALETTE.background);

      // 極淡遠景霧：色取背景色，near／far 包住中景之外的遠端，不遮擋物件
      const fogColor = new THREE.Color(level.scene.background.color ?? STUDY_PALETTE.background);
      this.fog = new THREE.Fog(fogColor, FOG_TUNING.near, FOG_TUNING.far);
      this.scene.fog = this.fog;

      this.applyLights(level);

      const room = buildRoom(level);
      this.roomSurfaces = room.surfaces;
      this.scene.add(room.group);

      this.buildSlots(level.slots);
      this.buildItems(level);

      this.ready = true;
      return true;
    } catch {
      this.renderer = null;
      this.ready = false;
      return false;
    }
  }

  private applyLights(level: Level): void {
    const lights = level.scene.lights;
    const bounds = level.scene.room.bounds;
    this.lights = [];

    // 環境光降為低基線，整體明暗交給半球光與主光塑造；強度回讀關卡資料，缺欄位退回常數
    const ambient = new THREE.AmbientLight(0xffffff, resolveLightIntensity(lights.ambient, LIGHT_TUNING.ambient));
    this.scene.add(ambient);
    this.lights.push(ambient);

    // 半球光：天空暖黃補上向光面，地面木棕回饋陰暗面，避免純環境光發灰
    const hemi = new THREE.HemisphereLight(LIGHT_TUNING.hemiSky, LIGHT_TUNING.hemiGround, LIGHT_TUNING.hemiIntensity);
    this.scene.add(hemi);
    this.lights.push(hemi);

    const dir = new THREE.DirectionalLight(LIGHT_TUNING.keyColor, resolveLightIntensity(lights.directional.intensity, LIGHT_TUNING.keyIntensity));
    dir.position.set(lights.directional.position.x, lights.directional.position.y, lights.directional.position.z);
    dir.castShadow = lights.directional.shadow;
    if (dir.castShadow) {
      dir.shadow.mapSize.set(lights.shadowMapSize, lights.shadowMapSize);
      // 陰影視錐依房間 bounds 貼合：左右跨房間寬，上下覆蓋地坪至頂部
      dir.shadow.camera.left = -bounds.w / 2;
      dir.shadow.camera.right = bounds.w / 2;
      dir.shadow.camera.top = bounds.h;
      dir.shadow.camera.bottom = -bounds.d / 4;
      dir.shadow.camera.near = 0.5;
      dir.shadow.camera.far = 12;
      dir.shadow.bias = LIGHT_TUNING.shadowBias;
      dir.shadow.normalBias = LIGHT_TUNING.shadowNormalBias;
    }
    this.scene.add(dir);
    this.lights.push(dir);

    // 補光偏冷淡藍，位置沿用關卡資料；強度回讀關卡資料，缺欄位退回常數
    const fill = new THREE.DirectionalLight(LIGHT_TUNING.fillColor, resolveLightIntensity(lights.fill?.intensity, LIGHT_TUNING.fillIntensity));
    const fillPos = lights.fill?.position;
    fill.position.set(fillPos?.x ?? -2.5, fillPos?.y ?? 2.0, fillPos?.z ?? 1.5);
    this.scene.add(fill);
    this.lights.push(fill);
  }

  private buildSlots(slots: Slot[]): void {
    slots.forEach((slot) => {
      const isHook = slot.slotType === 'hook';
      let mesh: THREE.Mesh;
      if (isHook) {
        const geo = new THREE.CylinderGeometry(0.018, 0.018, 0.05, 10);
        const mat = standardMaterial(SLOT_NORMAL_COLOR, { opacity: 0.55 });
        mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = Math.PI / 2;
      } else {
        const geo = new THREE.BoxGeometry(0.2, 0.02, 0.2);
        const mat = standardMaterial(SLOT_NORMAL_COLOR, { opacity: 0.5 });
        mesh = new THREE.Mesh(geo, mat);
      }
      mesh.position.set(slot.position.x, slot.position.y, slot.position.z);
      mesh.userData.slotId = slot.id;
      this.scene.add(mesh);
      this.slots.set(slot.id, { mesh, slotType: slot.slotType });
    });
  }

  private buildItems(level: Level): void {
    for (const item of level.items) {
      const built = buildItemMesh(item);
      const start = item.scrambled;
      built.group.position.set(start.position.x, start.position.y, start.position.z);
      built.group.rotation.set(start.rotation.pitch, start.rotation.yaw, start.rotation.roll);
      this.scene.add(built.group);
      this.motion.track(item.id, built.anchor, {
        position: { ...start.position },
        rotation: { ...start.rotation },
        scale: 1,
      });
      const entry: ItemEntry = { built, anchor: built.anchor, meshId: built.meshId };
      this.items.set(item.id, entry);
      this.applyStatefulPanel(entry, item.scrambled.state, item.id);
    }
  }

  /** 同步執行期狀態到補間器：依互動旗標計算目標 position／rotation／scale */
  syncRuntime(runtimeItems: RuntimeItem[], flags: SyncFlags, reduceMotion: boolean): void {
    this.flags = flags;
    this.reduceMotion = reduceMotion;
    this.hiddenIds.clear();
    for (const rt of runtimeItems) {
      const entry = this.items.get(rt.id);
      if (!entry) continue;

      // 暫存欄物件移出舞台：隱藏群組並排除拾取代理
      if (rt.inSidebar) {
        entry.built.group.visible = false;
        this.hiddenIds.add(rt.id);
        continue;
      }
      entry.built.group.visible = true;

      // bounce 彈回軌道進行中：不讓一般狀態 push 打斷彈回
      if (this.motion.isBouncing(rt.id)) continue;

      const state = rt.state;

      let stateName: MotionState = 'idle';
      let easing: Easing = 'easeOut';
      let duration: number = MOTION.hoverDuration;
      let scale: number = MOTION.lockedScale;
      let lift = 0;

      if (rt.locked) {
        stateName = 'locked';
        easing = 'easeOut';
        duration = MOTION.lockedDuration;
        scale = MOTION.lockedScale;
      } else if (rt.id === flags.dragId) {
        stateName = 'drag';
        easing = 'linear';
        duration = 0;
        scale = reduceMotion ? MOTION.reducedDragScale : MOTION.dragScale;
        lift = MOTION.dragLift;
      } else if (rt.id === flags.hoverId || rt.id === flags.selectedId) {
        stateName = 'hover';
        easing = 'easeOut';
        duration = MOTION.hoverDuration;
        scale = reduceMotion ? MOTION.reducedHoverScale : MOTION.hoverScale;
        lift = MOTION.hoverLift;
      }

      this.motion.push(
        rt.id,
        {
          position: { x: state.position.x, y: state.position.y + lift, z: state.position.z },
          rotation: { ...state.rotation },
          scale,
        },
        { state: stateName, easing, duration },
      );

      this.applyStatefulPanel(entry, state.state, rt.id);
    }
  }

  /** 狀態化面板：抽屜 z 滑出／盒蓋鉸鏈翻轉／窗簾 x 位移，依離散 state 走補間 */
  private applyStatefulPanel(entry: ItemEntry, state: string | undefined, itemId: string): void {
    const sf = entry.built.stateful;
    if (!sf) return;
    const open = state === 'open' || state === 'leveled';
    const target = this.panelTarget(sf, open);
    const panelDuration = Number(sf.panel.userData.duration ?? MOTION.panelDuration);
    const damping = sf.kind === 'lid' && sf.hinge ? Number(sf.hinge.userData.damping ?? 0) : 0;
    const existing = this.panels.get(itemId);
    if (!existing) {
      // 首次套用：直設端點，不補間
      this.applyPanelValue(entry, sf.kind, target);
      this.panels.set(itemId, { kind: sf.kind, from: target, to: target, elapsed: 0, duration: panelDuration, damping });
      return;
    }
    const current = this.currentPanelValue(entry, sf);
    const duration = this.reduceMotion ? 0 : panelDuration;
    this.panels.set(itemId, { kind: sf.kind, from: current, to: target, elapsed: 0, duration, damping });
  }

  /** 各種面板開合目標值（抽屜 z 偏移／盒蓋鉸鏈角／窗簾 x 偏移）；優先取 anim 覆寫值 */
  private panelTarget(sf: NonNullable<BuiltItem['stateful']>, open: boolean): number {
    switch (sf.kind) {
      case 'drawer':
        return open ? Number(sf.panel.userData.openZ ?? PANEL_DRAWER_OPEN) : 0;
      case 'lid':
        return open ? Number(sf.hinge?.userData.openAngle ?? PANEL_LID_OPEN) : 0;
      case 'curtain':
        return open ? Number(sf.panel.userData.openX ?? 0) : 0;
    }
  }

  private currentPanelValue(entry: ItemEntry, sf: NonNullable<BuiltItem['stateful']>): number {
    switch (sf.kind) {
      case 'drawer':
        return sf.panel.position.z - Number(sf.panel.userData.baseZ ?? 0);
      case 'curtain':
        return sf.panel.position.x - Number(sf.panel.userData.baseX ?? 0);
      case 'lid':
        return sf.hinge ? sf.hinge.rotation.x : 0;
    }
  }

  private applyPanelValue(entry: ItemEntry, kind: PanelKind, value: number): void {
    const sf = entry.built.stateful;
    if (!sf) return;
    if (kind === 'drawer') {
      sf.panel.position.z = Number(sf.panel.userData.baseZ ?? 0) + value;
    } else if (kind === 'curtain') {
      sf.panel.position.x = Number(sf.panel.userData.baseX ?? 0) + value;
    } else if (kind === 'lid' && sf.hinge) {
      sf.hinge.rotation.x = value;
    }
  }

  /** 逐幀推進狀態件面板補間；抽屜／窗簾 ease-out，盒蓋依 damping 可微過衝回彈 */
  private updatePanels(dt: number): void {
    this.panels.forEach((anim, id) => {
      const entry = this.items.get(id);
      if (!entry) return;
      anim.elapsed += dt;
      const t = Math.min(1, anim.duration <= 0 ? 1 : anim.elapsed / anim.duration);
      const k = anim.kind === 'lid' ? lidEase(t, anim.damping) : 1 - Math.pow(1 - t, 3);
      this.applyPanelValue(entry, anim.kind, anim.from + (anim.to - anim.from) * k);
    });
  }

  /** 彈回錯誤紅邊倒數（約 200ms 收束） */
  private updateBounceFlash(dt: number): void {
    this.bounceFlash.forEach((left, id) => {
      const next = left - dt;
      if (next <= 0) this.bounceFlash.delete(id);
      else this.bounceFlash.set(id, next);
    });
  }

  /** 逐幀更新：推進補間、面板補間、粒子、提示呼吸、槽位輪廓脈衝 */
  update(dt: number): void {
    this.hintTime += dt;
    this.motion.update(dt, this.reduceMotion);
    this.updatePanels(dt);
    this.particles.update(dt);
    this.updateBounceFlash(dt);

    this.items.forEach((entry, id) => {
      const m = this.motion.get(id);
      if (!m) return;
      const group = entry.built.group;
      group.position.set(m.current.position.x, m.current.position.y, m.current.position.z);
      group.rotation.set(m.current.rotation.pitch, m.current.rotation.yaw, m.current.rotation.roll);
      group.scale.setScalar(m.current.scale);
    });

    this.updateHintVisuals();
  }

  private updateHintVisuals(): void {
    const hintId = this.flags.hintTargetId;
    const glow = this.flags.hintReveal === 'glow';
    const breath = breathFactor(this.hintTime, this.reduceMotion);

    this.items.forEach((entry, id) => {
      const isSnap = id === this.snapItemId;
      const flashing = (this.bounceFlash.get(id) ?? 0) > 0;
      const isGlow = glow && id === hintId;
      entry.built.group.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (obj.userData.itemId) return; // 拾取代理不著色
        let mat = obj.material as THREE.MeshStandardMaterial;
        if (!mat || !mat.emissive) return;
        // 共享基礎材質首次被寫入高亮參數前，克隆成該件專用材質；寫入克隆體不影響共享實例
        if (isSharedMaterial(mat)) {
          mat = cloneForHighlight(mat);
          obj.material = mat;
        }
        if (flashing) {
          mat.emissive.set(STUDY_PALETTE.error);
          mat.emissiveIntensity = 0.35;
        } else if (isSnap) {
          mat.emissive.set(STUDY_PALETTE.success);
          mat.emissiveIntensity = 0.25 + breath * 0.2;
        } else if (isGlow) {
          mat.emissive.set(STUDY_PALETTE.success);
          mat.emissiveIntensity = 0.15 + breath * 0.35;
        } else {
          mat.emissiveIntensity = 0;
        }
        // 預覽熱區內物件略微透明；離開還原
        const targetOpacity = isSnap ? 0.85 : 1;
        if (mat.transparent || targetOpacity < 1) {
          mat.transparent = true;
          mat.opacity = targetOpacity;
        }
      });
    });

    this.slots.forEach((entry, slotId) => {
      const mat = entry.mesh.material as THREE.MeshStandardMaterial;
      const isSnap = slotId === this.snapSlotId;
      const activeHint = this.flags.hintReveal === 'outline' && slotId === this.flags.hintTargetId;
      if (isSnap) {
        mat.color.set(STUDY_PALETTE.success);
        mat.opacity = 0.6 + breath * 0.3;
      } else if (activeHint) {
        mat.color.set(SLOT_HINT_COLOR);
        mat.opacity = 0.5 + breath * 0.35;
      } else {
        mat.color.set(SLOT_NORMAL_COLOR);
        mat.opacity = 0.5;
      }
    });
  }

  getItemMesh(itemId: string): THREE.Object3D | undefined {
    return this.items.get(itemId)?.built.group;
  }

  get pickTargets(): THREE.Object3D[] {
    return [...this.items.entries()]
      .filter(([id]) => !this.hiddenIds.has(id))
      .map(([, e]) => e.built.hitProxy);
  }

  /** 房間家具表面清單（接地校對用） */
  get surfaces(): Surface[] {
    return this.roomSurfaces;
  }

  /** 槽位輪廓高亮（二級提示）；clearHighlight 還原 */
  highlightSlot(slotId: string | null): void {
    this.slots.forEach((entry, id) => {
      const mat = entry.mesh.material as THREE.MeshStandardMaterial;
      mat.color.set(id === slotId ? SLOT_HINT_COLOR : SLOT_NORMAL_COLOR);
      mat.opacity = id === slotId ? 0.7 : 0.5;
    });
  }

  /** 物件縮放回饋（懸浮／拖拽／上鎖狀態機，GDD 6.5） */
  setMeshScale(itemId: string, scale: number): void {
    const entry = this.items.get(itemId);
    if (!entry) return;
    entry.built.group.scale.setScalar(scale);
    const m = this.motion.get(itemId);
    if (m) m.target.scale = scale;
  }

  /**
   * 吸附預覽（GDD 6.5 snap-preview）：候選槽輪廓轉成功色並提高亮度脈動；
   * itemId 為拖拽中進入熱區的物件（可選），描邊轉成功色並略微透明。
   * 候選槽由上層傳入，本層不做距離判定。
   */
  setSnapPreview(slotId: string | null, itemId?: string | null): void {
    this.snapSlotId = slotId;
    this.snapItemId = itemId ?? null;
  }

  /** 彈回軌道：補間回拖拽前座標，疊約 200ms 錯誤紅邊閃現；與 locked 軌道分軌 */
  playBounce(itemId: string, restore: { position: Vec3; rotation: Euler }): void {
    this.motion.playBounce(itemId, restore);
    this.bounceFlash.set(itemId, MOTION.bounceFlash);
  }

  /** 過關慶祝：生成暖色光點粒子；enabled=false 時不生成（settings 旗標由上層傳入） */
  celebrate(origins: Array<{ x: number; y: number; z: number }>, enabled: boolean): void {
    this.particles.spawn(origins, { enabled });
  }

  /** 效能觀測：draw call 與三角形數；headless 未 init 時回 0 */
  performanceStats(): { drawCalls: number; triangles: number } {
    if (!this.renderer) return { drawCalls: 0, triangles: 0 };
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }

  resize(width: number, height: number): void {
    if (!this.renderer) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  render(): void {
    if (this.renderer) this.renderer.render(this.scene, this.camera);
  }

  get cameraRef(): THREE.PerspectiveCamera {
    return this.camera;
  }

  get isReady(): boolean {
    return this.ready;
  }

  /**
   * 離屏快照（GDD 7.6.2）：把當前場景渲染到 WebGLRenderTarget 並讀回 ImageData。
   * 快照後即釋放 render target；無 WebGL 環境回傳 null。
   */
  captureCurrent(): ImageData | null {
    return this.renderToImage(() => undefined);
  }

  /** home 狀態快照：暫存當下變換，套用 home 正解位置後渲染再還原 */
  captureHome(): ImageData | null {
    const saved = new Map<string, { position: THREE.Vector3; rotation: THREE.Euler; scale: number }>();
    this.items.forEach((entry, id) => {
      const group = entry.built.group;
      saved.set(id, { position: group.position.clone(), rotation: group.rotation.clone(), scale: group.scale.x });
    });
    this.level?.items.forEach((def) => {
      const entry = this.items.get(def.id);
      if (!entry) return;
      const home = def.home;
      const group = entry.built.group;
      group.position.set(home.position.x, home.position.y, home.position.z);
      group.rotation.set(home.rotation.pitch, home.rotation.yaw, home.rotation.roll);
      group.scale.setScalar(1);
    });
    const image = this.renderToImage(() => {
      saved.forEach((transform, id) => {
        const entry = this.items.get(id);
        if (!entry) return;
        const group = entry.built.group;
        group.position.copy(transform.position);
        group.rotation.copy(transform.rotation);
        group.scale.setScalar(transform.scale);
      });
    });
    return image;
  }

  private renderToImage(restore: () => void): ImageData | null {
    if (!this.renderer) return null;
    try {
      const width = this.canvas.clientWidth || 640;
      const height = this.canvas.clientHeight || 480;
      const rt = new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.LinearFilter, generateMipmaps: false });
      this.renderer.setRenderTarget(rt);
      this.renderer.render(this.scene, this.camera);
      const pixels = new Uint8Array(width * height * 4);
      this.renderer.readRenderTargetPixels(rt, 0, 0, width, height, pixels);
      this.renderer.setRenderTarget(null);
      rt.dispose();
      restore();
      return new ImageData(new Uint8ClampedArray(pixels), width, height);
    } catch {
      restore();
      return null;
    }
  }

  dispose(): void {
    this.particles.dispose();
    this.panels.clear();
    this.snapSlotId = null;
    this.snapItemId = null;
    this.bounceFlash.clear();
    this.hiddenIds.clear();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        // 共享快取幾何統一由 disposeCachedGeometries 釋放，此處略過避免重複 dispose
        if (obj.geometry && !isCachedGeometry(obj.geometry)) obj.geometry.dispose();
        const mat = obj.material;
        // 共享基礎材質由 disposeCachedMaterials 統一釋放；逐件克隆材質與獨材質在此釋放本件
        const disposeOne = (m: THREE.Material) => {
          if (isSharedMaterial(m)) return;
          disposeMaterial(m);
        };
        if (Array.isArray(mat)) mat.forEach(disposeOne);
        else disposeOne(mat);
      } else if (obj instanceof THREE.LineSegments) {
        // 稜角描邊線段：邊緣幾何入共享幾何快取、線材質共享，均由快取統一釋放
        if (obj.geometry && !isCachedGeometry(obj.geometry)) obj.geometry.dispose();
        const mat = obj.material;
        if (!isOutlineSharedMaterial(mat)) disposeMaterial(mat);
      }
    });
    // 燈光與霧從場景移除並釋放參照
    this.lights.forEach((light) => this.scene.remove(light));
    this.lights = [];
    this.fog = null;
    this.scene.fog = null;
    this.items.clear();
    this.slots.clear();
    this.roomSurfaces = [];
    this.motion.clear();
    disposeCachedMaterials();
    disposeCachedGeometries();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.ready = false;
    this.level = null;
  }
}

function disposeMaterial(mat: THREE.Material): void {
  const std = mat as THREE.MeshStandardMaterial;
  if (std.map) std.map.dispose();
  mat.dispose();
}
