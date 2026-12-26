import * as THREE from 'three';
import type { Item, Level, Slot } from '../types';
import type { RuntimeItem } from '../state/runtime.types';
import { STUDY_PALETTE, standardMaterial } from './visual/palette';
import { buildRoom, type Surface } from './visual/roomBuilder';
import { buildItemMesh, type Anchor, type BuiltItem } from './visual/itemBuilder';
import { MotionController, MOTION, breathFactor, type Easing, type MotionState } from './visual/tween';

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

const SLOT_NORMAL_COLOR = '#cdbf9f';
const SLOT_HINT_COLOR = STUDY_PALETTE.success;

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

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 30);
  }

  /** 初始化渲染器；失敗回傳 false（環境無 WebGL） */
  init(level: Level): boolean {
    this.level = level;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', canvas: this.canvas });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const cam = level.scene.camera;
      this.camera.position.set(cam.position.x, cam.position.y, cam.position.z);
      this.camera.lookAt(cam.target.x, cam.target.y, cam.target.z);
      this.camera.fov = cam.fov;
      this.camera.near = cam.near;
      this.camera.far = cam.far;

      this.scene.background = new THREE.Color(level.scene.background.color ?? STUDY_PALETTE.background);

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
    this.scene.add(new THREE.AmbientLight(0xffffff, lights.ambient));

    const dir = new THREE.DirectionalLight(0xffffff, lights.directional.intensity);
    dir.position.set(lights.directional.position.x, lights.directional.position.y, lights.directional.position.z);
    dir.castShadow = lights.directional.shadow;
    if (dir.castShadow) {
      dir.shadow.mapSize.set(lights.shadowMapSize, lights.shadowMapSize);
      dir.shadow.camera.left = -3.5;
      dir.shadow.camera.right = 3.5;
      dir.shadow.camera.top = 3;
      dir.shadow.camera.bottom = -1;
      dir.shadow.camera.near = 0.5;
      dir.shadow.camera.far = 12;
      dir.shadow.bias = -0.0008;
    }
    this.scene.add(dir);

    if (lights.fill) {
      const fill = new THREE.DirectionalLight(0xfff2e0, lights.fill.intensity);
      fill.position.set(lights.fill.position.x, lights.fill.position.y, lights.fill.position.z);
      this.scene.add(fill);
    }
  }

  private buildSlots(slots: Slot[]): void {
    slots.forEach((slot) => {
      const isHook = slot.slotType === 'hook';
      let mesh: THREE.Mesh;
      if (isHook) {
        const geo = new THREE.CylinderGeometry(0.018, 0.018, 0.05, 10);
        const mat = standardMaterial(SLOT_NORMAL_COLOR, { opacity: 0.5 });
        mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = Math.PI / 2;
      } else {
        const geo = new THREE.BoxGeometry(0.2, 0.02, 0.2);
        const mat = standardMaterial(SLOT_NORMAL_COLOR, { opacity: 0.35 });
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
      this.applyStatefulPanel(entry, item.scrambled.state);
    }
  }

  /** 同步執行期狀態到補間器：依互動旗標計算目標 position／rotation／scale */
  syncRuntime(runtimeItems: RuntimeItem[], flags: SyncFlags, reduceMotion: boolean): void {
    this.flags = flags;
    this.reduceMotion = reduceMotion;
    for (const rt of runtimeItems) {
      const entry = this.items.get(rt.id);
      if (!entry) continue;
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

      this.applyStatefulPanel(entry, state.state);
    }
  }

  /** 狀態化面板：抽屜外滑／盒蓋開啟，依離散 state 滑動 */
  private applyStatefulPanel(entry: ItemEntry, state: string | undefined): void {
    const panel = entry.built.stateful?.panel;
    if (!panel) return;
    const open = state === 'open' || state === 'leveled';
    const offset = open ? 0.1 : 0;
    if (entry.meshId === 'box-lid') {
      panel.position.y = panel.userData.baseY + (open ? 0.05 : 0);
    } else {
      panel.position.z = panel.userData.baseZ + offset;
    }
  }

  /** 逐幀更新：推進補間、提示呼吸、槽位輪廓脈衝 */
  update(dt: number): void {
    this.hintTime += dt;
    this.motion.update(dt, this.reduceMotion);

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
      const active = glow && id === hintId;
      entry.built.group.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mat = obj.material as THREE.MeshStandardMaterial;
        if (!mat || !mat.emissive) return;
        if (active) {
          mat.emissive.set(STUDY_PALETTE.success);
          mat.emissiveIntensity = 0.15 + breath * 0.35;
        } else {
          mat.emissiveIntensity = 0;
        }
      });
    });

    this.slots.forEach((entry, slotId) => {
      const mat = entry.mesh.material as THREE.MeshStandardMaterial;
      const active = this.flags.hintReveal === 'outline' && slotId === this.flags.hintTargetId;
      if (active) {
        mat.color.set(SLOT_HINT_COLOR);
        mat.opacity = 0.5 + breath * 0.35;
      } else {
        mat.color.set(SLOT_NORMAL_COLOR);
        mat.opacity = 0.35;
      }
    });
  }

  getItemMesh(itemId: string): THREE.Object3D | undefined {
    return this.items.get(itemId)?.built.group;
  }

  get pickTargets(): THREE.Object3D[] {
    return [...this.items.values()].map((e) => e.built.hitProxy);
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
      mat.opacity = id === slotId ? 0.7 : 0.35;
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
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => disposeMaterial(m));
        else disposeMaterial(mat);
      }
    });
    this.items.clear();
    this.slots.clear();
    this.roomSurfaces = [];
    this.motion.clear();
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
