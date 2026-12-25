import * as THREE from 'three';
import type { Item, Level, Slot } from '../types';

/**
 * 場景渲染器（GDD 13.4 SceneRenderer）：背景／燈光／槽位／物件層。
 * 素材以程序化幾何＋平塗色為主；GLB 容器接點保留。
 * WebGL 初始化失敗屬 headless 環境限制，初始化失敗時 ready=false，不視為程式碼錯誤。
 */

/** 書房包配色盤（GDD 13.6.2） */
export const STUDY_PALETTE = {
  background: '#F3E9D7',
  wood: '#B98A5E',
  lightWood: '#D9B98C',
  ink: '#3A322A',
  paper: '#FBF6EC',
  accent: '#C8623C',
  success: '#4E8C6A',
  error: '#C25A4E',
  softShadow: '#D9C9AE',
} as const;

const CATEGORY_COLOR: Record<string, string> = {
  book: '#7a5c3e',
  stationery: '#3f6b8a',
  document: '#d8cfb8',
  decor: '#8a6d9e',
  electronic: '#555f6b',
  tableware: '#c98a5a',
  bedding: '#b9c4a8',
  furniture: '#6b5844',
};

const SLOT_NORMAL_COLOR = '#cdbf9f';
const SLOT_HINT_COLOR = '#4E8C6A';

export class SceneRenderer {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private itemMeshes = new Map<string, THREE.Mesh>();
  private slotMeshes = new Map<string, THREE.Mesh>();
  private ready = false;
  private canvas: HTMLCanvasElement;
  private level: Level | null = null;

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
      const cam = level.scene.camera;
      this.camera.position.set(cam.position.x, cam.position.y, cam.position.z);
      this.camera.lookAt(cam.target.x, cam.target.y, cam.target.z);
      this.camera.fov = cam.fov;
      this.camera.near = cam.near;
      this.camera.far = cam.far;

      this.applyLights(level);
      this.buildSlots(level.slots);
      this.buildItems(level);
      this.scene.background = new THREE.Color(level.scene.background.color ?? STUDY_PALETTE.background);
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
    this.scene.add(dir);
    if (lights.fill) {
      const fill = new THREE.DirectionalLight(0xffffff, lights.fill.intensity);
      fill.position.set(lights.fill.position.x, lights.fill.position.y, lights.fill.position.z);
      this.scene.add(fill);
    }
  }

  private buildSlots(slots: Slot[]): void {
    const geo = new THREE.BoxGeometry(0.2, 0.02, 0.2);
    for (const slot of slots) {
      const mat = new THREE.MeshStandardMaterial({ color: SLOT_NORMAL_COLOR, transparent: true, opacity: 0.35 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(slot.position.x, slot.position.y, slot.position.z);
      mesh.userData.slotId = slot.id;
      this.scene.add(mesh);
      this.slotMeshes.set(slot.id, mesh);
    }
  }

  private buildItems(level: Level): void {
    for (const item of level.items) {
      const mesh = this.makeItemMesh(item);
      mesh.position.set(item.scrambled.position.x, item.scrambled.position.y, item.scrambled.position.z);
      mesh.userData.itemId = item.id;
      this.scene.add(mesh);
      this.itemMeshes.set(item.id, mesh);
    }
  }

  private makeItemMesh(item: Item): THREE.Mesh {
    const footprint = item.size?.footprint ?? { w: 0.12, d: 0.1, h: 0.16 };
    const geo = new THREE.BoxGeometry(footprint.w, footprint.h, footprint.d);
    const color = item.asset.color ?? CATEGORY_COLOR[item.category] ?? '#9a8f7a';
    const mat = new THREE.MeshStandardMaterial({ color });
    return new THREE.Mesh(geo, mat);
  }

  getItemMesh(itemId: string): THREE.Mesh | undefined {
    return this.itemMeshes.get(itemId);
  }

  get pickTargets(): THREE.Object3D[] {
    return [...this.itemMeshes.values()];
  }

  /** 槽位輪廓高亮（二級提示）；clearHighlight 還原 */
  highlightSlot(slotId: string | null): void {
    this.slotMeshes.forEach((mesh, id) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.set(id === slotId ? SLOT_HINT_COLOR : SLOT_NORMAL_COLOR);
      mat.opacity = id === slotId ? 0.7 : 0.35;
    });
  }

  /** 物件縮放回饋（懸浮／拖拽／上鎖狀態機，GDD 6.5） */
  setMeshScale(itemId: string, scale: number): void {
    const mesh = this.itemMeshes.get(itemId);
    if (mesh) mesh.scale.setScalar(scale);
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
    const saved = new Map<string, { position: THREE.Vector3; rotation: THREE.Euler }>();
    this.itemMeshes.forEach((mesh, id) => {
      saved.set(id, { position: mesh.position.clone(), rotation: mesh.rotation.clone() });
    });
    this.level?.items.forEach((item) => {
      const mesh = this.itemMeshes.get(item.id);
      if (mesh) {
        mesh.position.set(item.home.position.x, item.home.position.y, item.home.position.z);
        mesh.rotation.set(item.home.rotation.pitch, item.home.rotation.yaw, item.home.rotation.roll);
      }
    });
    const image = this.renderToImage(() => {
      saved.forEach((transform, id) => {
        const mesh = this.itemMeshes.get(id);
        if (mesh) {
          mesh.position.copy(transform.position);
          mesh.rotation.copy(transform.rotation);
        }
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
        obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      }
    });
    this.itemMeshes.clear();
    this.slotMeshes.clear();
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.ready = false;
    this.level = null;
  }
}
