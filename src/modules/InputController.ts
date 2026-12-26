import * as THREE from 'three';

/**
 * 拾取輸入：指標事件 → NDC → Raycaster 射線 → 場景物件。
 * 拖拽平面為懸浮抬升高度的水平面；世界座標與螢幕解析度解耦（GDD 2.7／4.5）。
 */

export type PointerSample = {
  ndc: THREE.Vector2;
  clientX: number;
  clientY: number;
  pointerType: 'mouse' | 'touch' | 'pen';
};

export class InputController {
  private camera: THREE.PerspectiveCamera;
  private dom: HTMLElement;
  private raycaster = new THREE.Raycaster();
  private dragPlane: THREE.Plane;

  constructor(camera: THREE.PerspectiveCamera, dom: HTMLElement, liftHeight: number) {
    this.camera = camera;
    this.dom = dom;
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -liftHeight);
  }

  /** 由指標事件取得 NDC 座標 */
  sample(event: PointerEvent): PointerSample {
    const rect = this.dom.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    return {
      ndc: new THREE.Vector2(x, y),
      clientX: event.clientX,
      clientY: event.clientY,
      pointerType: event.pointerType === 'touch' ? 'touch' : event.pointerType === 'pen' ? 'pen' : 'mouse',
    };
  }

  /** 射線拾取；遞迴走訪子節點，向上追溯掛在群組上的 userData.itemId */
  pick(objects: THREE.Object3D[], sample: PointerSample): { object: THREE.Object3D; point: THREE.Vector3 } | null {
    this.raycaster.setFromCamera(sample.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(objects, true);
    if (hits.length === 0) return null;
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj && obj.userData.itemId === undefined) obj = obj.parent;
    if (obj) return { object: obj, point: hits[0].point };
    return { object: hits[0].object, point: hits[0].point };
  }

  /** 射線與拖拽平面求交；回傳世界座標 */
  intersectDragPlane(sample: PointerSample, out: THREE.Vector3): boolean {
    this.raycaster.setFromCamera(sample.ndc, this.camera);
    return this.raycaster.ray.intersectPlane(this.dragPlane, out) !== null;
  }

  setDragPlaneHeight(y: number): void {
    this.dragPlane.set(new THREE.Vector3(0, 1, 0), -y);
  }
}
