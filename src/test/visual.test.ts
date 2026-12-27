import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { Item, Level, Slot } from '../types';
import { buildRoom, type Surface, SURFACE_HEIGHT } from '../modules/visual/roomBuilder';
import { buildItemMesh } from '../modules/visual/itemBuilder';
import { MotionController, MOTION, breathFactor } from '../modules/visual/tween';
import { ParticleLayer, PARTICLE } from '../modules/visual/particles';
import {
  cachedGeometryCount,
  cachedMaterialCount,
  disposeCachedGeometries,
  disposeCachedMaterials,
  sharedBaseMaterial,
  isSharedMaterial,
  cloneForHighlight,
  gradeFor,
  addOutlineLines,
  batchStaticMeshes,
  isOutlineSharedMaterial,
  aoDiscOpacity,
  aoDiscRadius,
  OUTLINE_DEFAULTS,
} from '../modules/visual/palette';
import { SceneRenderer, resolveLightIntensity } from '../modules/SceneRenderer';
import { validateLevel } from '../schema/level.schema';
import { registry, getPack } from '../data/registry';
import { makeItem } from './fixtures';
import { level as level11 } from '../data/packs/study/levels/level-1-1';

const LEVELS: Level[] = registry.flatMap((entry) => entry.levels);

/** 中心錨點造型：掛牆件 */
const CENTER_MESH_IDS = new Set(['frame-box', 'clock-round', 'mirror-panel', 'curtain-panel']);

function itemByMeshId(meshId: string): Item | undefined {
  for (const level of LEVELS) {
    const found = level.items.find((it) => it.asset.meshId === meshId);
    if (found) return found;
  }
  return undefined;
}

function groundingSurface(slot: Slot, surfaces: Surface[]): Surface | null {
  const slotY = slot.position.y;
  const wantKind =
    slot.slotType === 'shelf'
      ? ['shelf', 'shelf-side']
      : slot.slotType === 'hook'
        ? ['rail']
        : Math.abs(slotY - 0.55) < 0.06
          ? ['sideboard']
          : ['desk'];
  let best: Surface | null = null;
  let bestDist = Infinity;
  for (const s of surfaces) {
    if (!wantKind.includes(s.kind)) continue;
    if (Math.abs(s.y - slotY) > 0.04) continue;
    const dist = Math.hypot(s.x - slot.position.x, s.z - slot.position.z);
    if (dist < bestDist) {
      bestDist = dist;
      best = s;
    }
  }
  return best;
}

describe('視覺建造器：書房八關逐校', () => {
  for (const level of LEVELS) {
  it(`${level.id}：房間、家具表面與全部物件成功建造`, () => {
    const { group, surfaces } = buildRoom(level);
    assert.ok(group instanceof THREE.Group);
    assert.ok(Array.isArray(surfaces));
    assert.ok(surfaces.some((s) => s.kind === 'floor'));

    const seenMeshIds = new Set<string>();
    for (const item of level.items) {
      const built = buildItemMesh(item);
      assert.ok(built.group instanceof THREE.Group, `${item.id} 缺少群組`);
      assert.ok(built.height > 0, `${item.id} 高度應大於 0`);
      assert.equal(built.hitProxy.userData.itemId, item.id);
      assert.ok(built.hitProxy instanceof THREE.Mesh);
      seenMeshIds.add(built.meshId);

      // 可見件具備 castShadow；材質為 MeshStandardMaterial
  let visible = 0;
      built.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const mat = obj.material as THREE.MeshStandardMaterial;
          assert.ok(mat instanceof THREE.MeshStandardMaterial, `${item.id} 材質應為標準材質`);
          if (obj.visible && !(mat.transparent && mat.opacity === 0)) visible += 1;
        }
      });
      assert.ok(visible > 0, `${item.id} 應有可見網格`);
    }
  });

  it(`${level.id}：錨點規則正確（掛牆件 center，其餘 base）`, () => {
    for (const item of level.items) {
      const built = buildItemMesh(item);
  const expectCenter = CENTER_MESH_IDS.has(item.asset.meshId ?? '') || item.tags.includes('hang');
      assert.equal(built.anchor, expectCenter ? 'center' : 'base', `${item.id} 錨點不符`);
    }
  });

  it(`${level.id}：槽位高度對應家具表面，無懸空`, () => {
    const { surfaces } = buildRoom(level);
    const deviations: string[] = [];
    for (const slot of level.slots) {
      const surface = groundingSurface(slot, surfaces);
      if (!surface) {
        deviations.push(`${slot.id}（${slot.slotType} y=${slot.position.y}）找不到對應表面`);
      }
    }
    assert.deepEqual(deviations, []);
  });
  }

  it('題庫所列 meshId 皆未退回 fallback 方塊', () => {
    const fallbackIds: string[] = [];
    for (const level of LEVELS) {
      for (const item of level.items) {
        const built = buildItemMesh(item);
        if (built.fallback) fallbackIds.push(`${level.id}/${item.id}:${built.meshId}`);
      }
    }
    assert.deepEqual(fallbackIds, []);
  });

  it('建造結果可完整 dispose 不拋錯', () => {
  for (const level of LEVELS) {
    const { group } = buildRoom(level);
    for (const item of level.items) {
      const built = buildItemMesh(item);
      group.add(built.group);
    }
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      }
    });
  }
    assert.ok(true);
  });
});

describe('補間狀態機（GDD 6.5）', () => {
  it('reduceMotion 開啟時目標值直接套用，不做補間', () => {
    const motion = new MotionController();
    motion.track('a', 'base', {
      position: { x: 0, y: 0, z: 0 },
      rotation: { yaw: 0, pitch: 0, roll: 0 },
      scale: 1,
    });
    motion.push(
      'a',
      { position: { x: 1, y: MOTION.hoverLift, z: 0 }, rotation: { yaw: 10, pitch: 0, roll: 0 }, scale: MOTION.reducedHoverScale },
      { state: 'hover', easing: 'easeOut', duration: MOTION.hoverDuration },
    );
    motion.update(0.016, true);
    const entry = motion.get('a');
    assert.ok(entry);
    assert.equal(entry.current.position.x, 1);
    assert.equal(entry.current.position.y, MOTION.hoverLift);
    assert.equal(entry.current.rotation.yaw, 10);
    assert.equal(entry.current.scale, MOTION.reducedHoverScale);
  });

  it('idle 目標縮放為 1；hover 目標縮放 1.06（非減免動作）', () => {
    const motion = new MotionController();
    motion.track('idle', 'base', { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: 1 });
    motion.push(
      'idle',
      { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: MOTION.lockedScale },
      { state: 'idle', easing: 'easeOut', duration: MOTION.hoverDuration },
    );
    motion.update(0.016, false);
    assert.equal(motion.get('idle')?.current.scale, MOTION.lockedScale);

    motion.track('hover', 'base', { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: 1 });
    motion.push(
      'hover',
      { position: { x: 0, y: MOTION.hoverLift, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: MOTION.hoverScale },
      { state: 'hover', easing: 'easeOut', duration: MOTION.hoverDuration },
    );
    motion.update(0, false);
    const hover = motion.get('hover');
    assert.ok(hover);
    assert.equal(hover.target.scale, MOTION.hoverScale);
    assert.equal(hover.target.position.y, MOTION.hoverLift);
  });

  it('線性拖拽不做位置緩動；ease-in-out 用於彈回', () => {
  const motion = new MotionController();
    motion.track('drag', 'base', { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: MOTION.dragScale });
    motion.push(
      'drag',
      { position: { x: 0.5, y: MOTION.dragLift, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: MOTION.dragScale },
      { state: 'drag', easing: 'linear', duration: 0 },
    );
    motion.update(0.016, false);
    const drag = motion.get('drag');
    assert.equal(drag?.current.position.x, 0.5);
    assert.equal(drag?.current.position.y, MOTION.dragLift);
  });

  it('breathFactor：減免動作回固定中間值，否則 0–1 正弦循環', () => {
    assert.equal(breathFactor(0, true), 0.5);
    const b = breathFactor(0.3, false);
    assert.ok(b >= 0 && b <= 1);
  });
});

describe('彈回軌道（GDD 6.5 bounce-back）', () => {
  it('playBounce 走 bounce 狀態、ease-in-out、180ms，目標座標還原拖拽前位置', () => {
    const motion = new MotionController();
    motion.track('a', 'base', { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: 1 });
    motion.push(
      'a',
      { position: { x: 0.5, y: MOTION.dragLift, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: MOTION.dragScale },
      { state: 'drag', easing: 'linear', duration: 0 },
    );
    const restore = { position: { x: 0.1, y: 0.2, z: -0.3 }, rotation: { yaw: 10, pitch: 0, roll: 0 } };
    motion.playBounce('a', restore);
    const entry = motion.get('a');
    assert.ok(entry);
    assert.equal(entry.state, 'bounce');
    assert.equal(entry.easing, 'easeInOut');
    assert.equal(entry.duration, MOTION.bounceDuration);
    assert.equal(entry.target.position.x, restore.position.x);
    assert.equal(entry.target.position.y, restore.position.y);
    assert.equal(entry.target.position.z, restore.position.z);
    assert.equal(entry.target.rotation.yaw, restore.rotation.yaw);
    assert.equal(motion.isBouncing('a'), true);
  });

  it('補間跑完後位置還原至拖拽前座標，抖動收束歸零', () => {
    const motion = new MotionController();
    motion.track('a', 'base', { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: 1 });
    motion.push(
      'a',
      { position: { x: 0.5, y: MOTION.dragLift, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: 1.1 },
      { state: 'drag', easing: 'linear', duration: 0 },
    );
    const restore = { position: { x: 0.1, y: 0.2, z: -0.3 }, rotation: { yaw: 0, pitch: 0, roll: 0 } };
    motion.playBounce('a', restore);
    let t = 0;
    while (t < MOTION.bounceDuration + 0.05) {
      motion.update(0.016, false);
      t += 0.016;
    }
    const entry = motion.get('a');
    assert.ok(entry);
    assert.ok(Math.abs(entry.current.position.x - restore.position.x) < 1e-6);
    assert.ok(Math.abs(entry.current.position.y - restore.position.y) < 1e-6);
    assert.ok(Math.abs(entry.current.position.z - restore.position.z) < 1e-6);
    assert.equal(motion.isBouncing('a'), false);
  });

  it('reduceMotion 下直設最終值，不做抖動', () => {
    const motion = new MotionController();
    motion.track('a', 'base', { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: 1 });
    motion.push(
      'a',
      { position: { x: 0.5, y: MOTION.dragLift, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, scale: 1.1 },
      { state: 'drag', easing: 'linear', duration: 0 },
    );
    const restore = { position: { x: 0.1, y: 0.2, z: -0.3 }, rotation: { yaw: 0, pitch: 0, roll: 0 } };
    motion.playBounce('a', restore);
    motion.update(0.016, true);
    const entry = motion.get('a');
    assert.ok(entry);
    assert.equal(entry.current.position.x, restore.position.x);
    assert.equal(entry.current.position.y, restore.position.y);
    assert.equal(entry.current.position.z, restore.position.z);
    assert.equal(motion.isBouncing('a'), false);
  });

  it('bounce 抖動振幅常數為 ±0.03m 上界', () => {
    assert.equal(MOTION.bounceShake, 0.03);
    assert.ok(MOTION.bounceFlash > 0 && MOTION.bounceFlash <= 0.25);
  });
});

describe('狀態件面板軌跡（抽屜／盒蓋／窗簾）', () => {
  it('抽屜面板沿 z 軸滑出，記錄 baseZ', () => {
    const item = itemByMeshId('drawer-box');
    assert.ok(item);
    const built = buildItemMesh(item);
    assert.ok(built.stateful);
    assert.equal(built.stateful.kind, 'drawer');
    const panel = built.stateful.panel;
    assert.equal(panel.position.z, panel.userData.baseZ);
  });

  it('盒蓋掛在鉸鏈樞紐群組下，起始翻角為 0', () => {
    const item = itemByMeshId('box-lid');
    assert.ok(item);
    const built = buildItemMesh(item);
    assert.ok(built.stateful);
    assert.equal(built.stateful.kind, 'lid');
    assert.ok(built.stateful.hinge instanceof THREE.Group);
    assert.equal(built.stateful.hinge?.rotation.x, 0);
  });

  it('窗簾面板沿 x 位移，記錄 baseX 與收攏偏移 openX', () => {
    const item = itemByMeshId('curtain-panel');
    assert.ok(item);
    const built = buildItemMesh(item);
    assert.ok(built.stateful);
    assert.equal(built.stateful.kind, 'curtain');
    const panel = built.stateful.panel;
    assert.equal(panel.userData.baseX, 0);
    assert.ok(Number(panel.userData.openX) < 0);
  });

  it('面板補間時長落在 GDD 6.5 區間 120–180ms', () => {
    assert.ok(MOTION.panelDuration >= 0.12 && MOTION.panelDuration <= 0.18);
  });
});

describe('慶祝粒子層（GDD 6.5）', () => {
  it('enabled=false 時不生成粒子', () => {
    const scene = new THREE.Scene();
    const layer = new ParticleLayer(scene);
    layer.spawn([{ x: 0, y: 1, z: 0 }], { enabled: false });
    assert.equal(layer.activeCount, 0);
    layer.dispose();
  });

  it('enabled=true 時生成 24–40 顆，update 推進後臨壽命移除', () => {
    const scene = new THREE.Scene();
    const layer = new ParticleLayer(scene);
    layer.spawn([{ x: 0, y: 1, z: 0 }, { x: 0.2, y: 1.2, z: -0.1 }], { enabled: true, count: 30 });
    assert.ok(layer.activeCount >= PARTICLE.minCount);
    assert.ok(layer.activeCount <= PARTICLE.maxCount);
    let t = 0;
    while (t < PARTICLE.lifetime + 0.1) {
      layer.update(0.016);
      t += 0.016;
    }
    assert.equal(layer.activeCount, 0);
    layer.dispose();
  });

  it('dispose 釋放群組與共享資源，重複 dispose 不拋錯', () => {
    const scene = new THREE.Scene();
    const layer = new ParticleLayer(scene);
    layer.spawn([{ x: 0, y: 1, z: 0 }], { enabled: true });
    layer.dispose();
    layer.dispose();
    assert.equal(layer.activeCount, 0);
  });
});

describe('粒子 billboard（Sprite 永遠面向相機）', () => {
  it('粒子物件為 THREE.Sprite，材質為 SpriteMaterial，共享一份材質', () => {
    const scene = new THREE.Scene();
    const layer = new ParticleLayer(scene);
    layer.spawn([{ x: 0, y: 1, z: 0 }, { x: 0.2, y: 1.2, z: -0.1 }], { enabled: true, count: 30 });
    assert.ok(layer.activeCount >= PARTICLE.minCount);
    const sprites: THREE.Sprite[] = [];
    scene.traverse((o) => {
      if (o instanceof THREE.Sprite) sprites.push(o);
    });
    assert.ok(sprites.length > 0, '應生成 Sprite 粒子');
    const materials = new Set<THREE.SpriteMaterial>();
    for (const s of sprites) {
      assert.ok(s instanceof THREE.Sprite);
      assert.ok(s.material instanceof THREE.SpriteMaterial);
      materials.add(s.material);
    }
    assert.equal(materials.size, 1, '全層應共享同一份 SpriteMaterial');
    layer.dispose();
    layer.dispose();
    assert.equal(layer.activeCount, 0);
  });

  it('粒子隨壽命收縮縮放，過期移除', () => {
    const scene = new THREE.Scene();
    const layer = new ParticleLayer(scene);
    layer.spawn([{ x: 0, y: 1, z: 0 }], { enabled: true, count: 24 });
    const first = () => {
      let sprite: THREE.Sprite | undefined;
      scene.traverse((o) => { if (o instanceof THREE.Sprite && !sprite) sprite = o; });
      return sprite;
    };
    const start = first();
    assert.ok(start);
    assert.ok(start.scale.x > 0);
    let t = 0;
    while (t < PARTICLE.lifetime + 0.1) {
      layer.update(0.016);
      t += 0.016;
    }
    assert.equal(layer.activeCount, 0);
    layer.dispose();
  });
});

describe('狀態件動畫參數（item.anim 資料驅動）', () => {
  function statefulItem(meshId: string, anim: Item['anim']): Item {
    return makeItem({
      asset: { kind: 'procedural', id: 'asset-x', meshId },
      size: { tier: 'S', footprint: { w: 0.12, d: 0.1, h: 0.16 } },
      stateful: true,
      anim,
    });
  }

  it('抽屜：anim.drawerOut／duration 覆寫預設值並寫入 userData', () => {
    const built = buildItemMesh(statefulItem('drawer-box', { drawerOut: 0.2, duration: 0.18 }));
    assert.ok(built.stateful);
    assert.equal(built.stateful.kind, 'drawer');
    assert.equal(Number(built.stateful.panel.userData.openZ), 0.2);
    assert.equal(Number(built.stateful.panel.userData.duration), 0.18);
  });

  it('盒蓋：anim.lidOpen／damping／duration 覆寫並寫入鉸鏈 userData', () => {
    const built = buildItemMesh(statefulItem('box-lid', { lidOpen: -1.4, damping: 0.6, duration: 0.12 }));
    assert.ok(built.stateful);
    assert.ok(built.stateful.hinge);
    assert.equal(Number(built.stateful.hinge?.userData.openAngle), -1.4);
    assert.equal(Number(built.stateful.hinge?.userData.damping), 0.6);
    assert.equal(Number(built.stateful.panel.userData.duration), 0.12);
  });

  it('窗簾：anim.curtainOpenX 覆寫收攏偏移', () => {
    const built = buildItemMesh(statefulItem('curtain-panel', { curtainOpenX: -0.3, duration: 0.15 }));
    assert.ok(built.stateful);
    assert.equal(built.stateful.kind, 'curtain');
    assert.equal(Number(built.stateful.panel.userData.openX), -0.3);
    assert.equal(Number(built.stateful.panel.userData.duration), 0.15);
  });

  it('未填 anim 時回程式內預設值', () => {
    const drawer = buildItemMesh(statefulItem('drawer-box', undefined));
    assert.equal(Number(drawer.stateful?.panel.userData.openZ), 0.1);
    assert.equal(Number(drawer.stateful?.panel.userData.duration), MOTION.panelDuration);

    const lid = buildItemMesh(statefulItem('box-lid', undefined));
    assert.equal(Number(lid.stateful?.hinge?.userData.openAngle), -1.15);
    assert.equal(Number(lid.stateful?.hinge?.userData.damping), 0.2);

    const curtain = buildItemMesh(statefulItem('curtain-panel', undefined));
    assert.ok(Math.abs(Number(curtain.stateful?.panel.userData.openX) - -0.12 * 0.55) < 1e-9);
  });
});

describe('共享幾何快取與生命週期', () => {
  function collectGeometries(built: ReturnType<typeof buildItemMesh>): THREE.BufferGeometry[] {
    const geos: THREE.BufferGeometry[] = [];
    built.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry) geos.push(o.geometry);
    });
    return geos;
  }

  function collectMaterials(built: ReturnType<typeof buildItemMesh>): THREE.MeshStandardMaterial[] {
    const mats: THREE.MeshStandardMaterial[] = [];
    built.group.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.userData.itemId) mats.push(o.material as THREE.MeshStandardMaterial);
    });
    return mats;
  }

  function resetCache(): void {
    disposeCachedMaterials();
    disposeCachedGeometries();
  }

  function sampleBook(): Item {
    return makeItem({
      asset: { kind: 'procedural', id: 'g', meshId: 'book-box' },
      size: { tier: 'S', footprint: { w: 0.12, d: 0.1, h: 0.16 } },
    });
  }

  it('同尺寸分級同款 Item 共享至少一份幾何實例', () => {
    resetCache();
    const a = buildItemMesh(sampleBook());
    const b = buildItemMesh(sampleBook());
    const ga = collectGeometries(a);
    const gb = collectGeometries(b);
    const shared = ga.find((x) => gb.includes(x));
    assert.ok(shared, '兩個同款同尺寸書本應共享幾何');
    assert.ok(cachedGeometryCount() > 0);
    resetCache();
  });

  it('SceneRenderer.dispose 後共享幾何與材質快取清空，重複 dispose 不拋錯', () => {
    resetCache();
    buildItemMesh(sampleBook());
    assert.ok(cachedGeometryCount() > 0);
    assert.ok(cachedMaterialCount() > 0);
    const renderer = new SceneRenderer({} as HTMLCanvasElement);
    renderer.dispose();
    assert.equal(cachedGeometryCount(), 0);
    assert.equal(cachedMaterialCount(), 0);
    renderer.dispose();
  });

  it('不透明基礎材質：同 color/roughness/metalness 兩件共用同一材質實例', () => {
    resetCache();
    const a = buildItemMesh(sampleBook());
    const b = buildItemMesh(sampleBook());
    const matsA = collectMaterials(a);
    const matsB = collectMaterials(b);
    const shared = matsA.find((m) => matsB.includes(m));
    assert.ok(shared, '兩個同款書本應共享基礎材質');
    assert.ok(isSharedMaterial(shared));
    assert.ok(cachedMaterialCount() > 0);
    resetCache();
  });

  it('粗糙度／金屬度不同的基礎材質不入同一共享實例', () => {
    resetCache();
    const a = sharedBaseMaterial('#7a5c3e', { roughness: 0.5, metalness: 0.3 });
    const b = sharedBaseMaterial('#7a5c3e', { roughness: 0.8 });
    assert.ok(a !== b);
    assert.ok(isSharedMaterial(a) && isSharedMaterial(b));
    resetCache();
  });

  it('透明件（拾取代理／AO 盤）材質各自建立，不進共享快取', () => {
    resetCache();
    const a = buildItemMesh(sampleBook());
    const b = buildItemMesh(sampleBook());
    assert.ok(a.hitProxy.material !== b.hitProxy.material);
    assert.equal(isSharedMaterial(a.hitProxy.material as THREE.Material), false);
    const aoA = collectMaterials(a).find((m) => m.transparent && m.opacity < 1);
    const aoB = collectMaterials(b).find((m) => m.transparent && m.opacity < 1);
    assert.ok(aoA, '應存在 AO 盤透明材質');
    assert.ok(aoB, '應存在 AO 盤透明材質');
    assert.ok(aoA !== aoB);
    assert.equal(isSharedMaterial(aoA), false);
    resetCache();
  });

  it('sharedBaseMaterial 對 opacity < 1 退回逐件材質，不進共享快取', () => {
    resetCache();
    const a = sharedBaseMaterial('#000000', { opacity: 0, roughness: 1 });
    const b = sharedBaseMaterial('#000000', { opacity: 0, roughness: 1 });
    assert.ok(a !== b);
    assert.equal(isSharedMaterial(a), false);
    assert.equal(isSharedMaterial(b), false);
    resetCache();
  });

  it('cloneForHighlight：寫入克隆體的 emissive／opacity 不影響共享基礎材質', () => {
    resetCache();
    const base = sharedBaseMaterial('#7a5c3e', { roughness: 0.8 });
    assert.ok(isSharedMaterial(base));
    const clone = cloneForHighlight(base);
    assert.ok(clone !== base);
    assert.equal(isSharedMaterial(clone), false);
    clone.emissive.set('#C25A4E');
    clone.emissiveIntensity = 0.35;
    clone.transparent = true;
    clone.opacity = 0.85;
    assert.equal(base.emissive.getHex(), 0);
    assert.equal(base.emissiveIntensity, 0);
    assert.equal(base.transparent, false);
    assert.equal(base.opacity, 1);
    resetCache();
  });

  it('disposeCachedMaterials 清空共享材質追蹤，釋放後不再被視為共享', () => {
    resetCache();
    const base = sharedBaseMaterial('#7a5c3e', { roughness: 0.8 });
    assert.ok(isSharedMaterial(base));
    disposeCachedMaterials();
    assert.equal(cachedMaterialCount(), 0);
    assert.equal(isSharedMaterial(base), false);
  });
});

describe('anim 欄位 schema 校驗', () => {
  it('含 anim 覆寫與不含 anim 的關卡皆可解析', () => {
    const withAnim = structuredClone(level11);
    withAnim.items[0].anim = { drawerOut: 0.2, duration: 0.16, damping: 0.3 };
    const r1 = validateLevel(withAnim);
    assert.equal(r1.ok, true);

    const r2 = validateLevel(structuredClone(level11));
    assert.equal(r2.ok, true);
  });

  it('超出邊界的 anim 數值校驗失敗', () => {
    const bad = structuredClone(level11);
    bad.items[0].anim = { duration: 0.5 };
    const r = validateLevel(bad);
    assert.equal(r.ok, false);

    const badDamping = structuredClone(level11);
    badDamping.items[0].anim = { damping: 1.5 };
    const r2 = validateLevel(badDamping);
    assert.equal(r2.ok, false);
  });
});

describe('材質分級 gradeFor（第九輪視覺重做）', () => {
  it('書本／文件／紙類回傳紙張等級：roughness 0.95、metalness 0', () => {
    assert.deepEqual(gradeFor('book'), { roughness: 0.95, metalness: 0 });
    assert.deepEqual(gradeFor('document'), { roughness: 0.95, metalness: 0 });
    assert.deepEqual(gradeFor('book', 'letter-sheet'), { roughness: 0.95, metalness: 0 });
    assert.deepEqual(gradeFor('stationery', undefined, 'paper'), { roughness: 0.95, metalness: 0 });
  });

  it('餐具／杯盤碗罐回傳陶瓷等級：roughness 0.5、metalness 0', () => {
    assert.deepEqual(gradeFor('tableware'), { roughness: 0.5, metalness: 0 });
    assert.deepEqual(gradeFor('kitchenware', undefined, 'cup'), { roughness: 0.5, metalness: 0 });
    assert.deepEqual(gradeFor('decor', 'mug-cup'), { roughness: 0.5, metalness: 0 });
  });

  it('電子件／鍋具／金屬餐具回傳金屬等級：roughness 0.35、metalness 0.35', () => {
    assert.deepEqual(gradeFor('electronic'), { roughness: 0.35, metalness: 0.35 });
    assert.deepEqual(gradeFor('cookware'), { roughness: 0.35, metalness: 0.35 });
    assert.deepEqual(gradeFor('utensil', undefined, 'spoon'), { roughness: 0.35, metalness: 0.35 });
    assert.deepEqual(gradeFor('decor', 'pot-body'), { roughness: 0.35, metalness: 0.35 });
  });

  it('寢具／布料枕墊回傳織品等級：roughness 0.95、metalness 0', () => {
    assert.deepEqual(gradeFor('bedding'), { roughness: 0.95, metalness: 0 });
    assert.deepEqual(gradeFor('decor', undefined, 'fabric'), { roughness: 0.95, metalness: 0 });
    assert.deepEqual(gradeFor('decor', 'cushion'), { roughness: 0.95, metalness: 0 });
  });

  it('鏡面件回傳玻璃等級：roughness 0.15、metalness 0.6', () => {
    assert.deepEqual(gradeFor('decor', undefined, 'mirror'), { roughness: 0.15, metalness: 0.6 });
    assert.deepEqual(gradeFor('decor', 'mirror-panel'), { roughness: 0.15, metalness: 0.6 });
  });

  it('其餘分類兜底木質：roughness 0.8、metalness 0', () => {
    assert.deepEqual(gradeFor('decor'), { roughness: 0.8, metalness: 0 });
    assert.deepEqual(gradeFor('furniture'), { roughness: 0.8, metalness: 0 });
    assert.deepEqual(gradeFor('unknown-category'), { roughness: 0.8, metalness: 0 });
  });

  it('分級結果只含 roughness／metalness，不帶 color／emissive', () => {
  const opts = gradeFor('book', 'book-box', 'hardcover');
    assert.deepEqual(Object.keys(opts).sort(), ['metalness', 'roughness']);
  });
});

describe('稜角描邊工廠 addOutlineLines（第九輪視覺重做）', () => {
  function resetCaches(): void {
    disposeCachedMaterials();
    disposeCachedGeometries();
  }

  it('方塊 Mesh 產生單一條 LineSegments，合併幾何含邊緣頂點', () => {
    resetCaches();
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.12, 0.08),
      sharedBaseMaterial('#7a5c3e'),
    );
    group.add(mesh);

    const lines = addOutlineLines(group);
    assert.equal(lines.length, 1);
    assert.ok(lines[0] instanceof THREE.LineSegments);
    const pos = lines[0].geometry.getAttribute('position');
    assert.ok(pos && pos.count > 0);
    assert.ok(isOutlineSharedMaterial(lines[0].material as THREE.Material));
    resetCaches();
  });

  it('多個 Mesh 合併為同一條 LineSegments（單一群組單一線段）', () => {
    resetCaches();
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.08), sharedBaseMaterial('#7a5c3e')));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), sharedBaseMaterial('#7a5c3e')));

    const lines = addOutlineLines(group);
    assert.equal(lines.length, 1, '群組只應掛一條合併後的 LineSegments');
    const pos = lines[0].geometry.getAttribute('position');
    assert.ok(pos.count > 24, '兩個方塊的邊緣頂點應都進同一份合併幾何');
    resetCaches();
  });

  it('微小副件（最小邊長 < 0.012）豁免描邊', () => {
    resetCaches();
    const group = new THREE.Group();
    const big = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.08), sharedBaseMaterial('#7a5c3e'));
    const tiny = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.008, 0.05), sharedBaseMaterial('#7a5c3e'));
    group.add(big, tiny);

    const lines = addOutlineLines(group);
    assert.equal(lines.length, 1);
    // 僅大方塊入鏈：方塊 12 條邊＝24 頂點
    const pos = lines[0].geometry.getAttribute('position');
    assert.equal(pos.count, 24);
    resetCaches();
  });

  it('子網格變換烘焙進合併幾何（群組空間座標）', () => {
    resetCaches();
    const group = new THREE.Group();
    const inner = new THREE.Group();
    inner.position.y = 0.5;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), sharedBaseMaterial('#7a5c3e'));
    inner.add(mesh);
    group.add(inner);

    const lines = addOutlineLines(group);
    assert.equal(lines.length, 1);
    const box = new THREE.Box3().setFromBufferAttribute(lines[0].geometry.getAttribute('position') as THREE.BufferAttribute);
    assert.ok(Math.abs(box.min.y - 0.45) < 1e-6, `min.y=${box.min.y}`);
    assert.ok(Math.abs(box.max.y - 0.55) < 1e-6, `max.y=${box.max.y}`);
    resetCaches();
  });

  it('不同群組各自獨立合併幾何，線材質仍共享', () => {
    resetCaches();
    const geo = new THREE.BoxGeometry(0.1, 0.12, 0.08);
    const g1 = new THREE.Group();
    g1.add(new THREE.Mesh(geo, sharedBaseMaterial('#7a5c3e')));
    const g2 = new THREE.Group();
    g2.add(new THREE.Mesh(geo, sharedBaseMaterial('#7a5c3e')));

    const l1 = addOutlineLines(g1);
    const l2 = addOutlineLines(g2);
    assert.equal(l1.length, 1);
    assert.equal(l2.length, 1);
    assert.notEqual(l1[0].geometry, l2[0].geometry, '合併幾何逐群組獨立');
    assert.equal(l1[0].material, l2[0].material, '描邊應共享同一份 LineBasicMaterial');
    resetCaches();
  });

  it('同指紋 key 共用同一合併描邊幾何，不同指紋各自獨立', () => {
    resetCaches();
    const g1 = new THREE.Group();
    g1.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.08), sharedBaseMaterial('#7a5c3e')));
    const g2 = new THREE.Group();
    g2.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.08), sharedBaseMaterial('#7a5c3e')));
    const g3 = new THREE.Group();
    g3.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.08), sharedBaseMaterial('#7a5c3e')));

    const l1 = addOutlineLines(g1, { key: 'book-box|M|0.12x0.1x0.16' });
    const l2 = addOutlineLines(g2, { key: 'book-box|M|0.12x0.1x0.16' });
    const l3 = addOutlineLines(g3, { key: 'other|M|0.12x0.1x0.16' });
    assert.equal(l1[0].geometry, l2[0].geometry, '同指紋應共享描邊幾何');
    assert.notEqual(l1[0].geometry, l3[0].geometry, '不同指紋應各自獨立');
    resetCaches();
  });

  it('縮放後的小件豁免描邊（實際尺寸扣除 mesh.scale）', () => {
    resetCaches();
    const group = new THREE.Group();
    const big = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.08), sharedBaseMaterial('#7a5c3e'));
    const scaled = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.08), sharedBaseMaterial('#7a5c3e'));
    scaled.scale.set(1, 0.05, 1); // 實際高 0.006 < 0.012
    group.add(big, scaled);

    const lines = addOutlineLines(group);
    assert.equal(lines.length, 1);
  // 僅大方塊入鏈：24 頂點
    assert.equal(lines[0].geometry.getAttribute('position').count, 24);
    resetCaches();
  });

  it('透明件（AO 盤／預覽）與拾取代理不描邊', () => {
    resetCaches();
    const group = new THREE.Group();
    const ao = new THREE.Mesh(
      new THREE.CircleGeometry(0.06, 20),
      sharedBaseMaterial('#6B5B45', { opacity: 0.22 }),
    );
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.16, 0.1),
      sharedBaseMaterial('#000000', { opacity: 0 }),
    );
    proxy.userData.itemId = 'proxy-1';
    group.add(ao, proxy);

    const lines = addOutlineLines(group);
    assert.equal(lines.length, 0);
    resetCaches();
  });

  it('預設描邊常數：墨線色、透明度 0.3、門檻 20°', () => {
    assert.equal(OUTLINE_DEFAULTS.color, '#3A322A');
    assert.equal(OUTLINE_DEFAULTS.opacity, 0.3);
    assert.equal(OUTLINE_DEFAULTS.thresholdAngle, 20);
  });

  it('dispose 後共享幾何與線材質追蹤清空，重複 dispose 不拋錯', () => {
    resetCaches();
    const geo = new THREE.BoxGeometry(0.1, 0.12, 0.08);
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geo, sharedBaseMaterial('#7a5c3e')));
    const lines = addOutlineLines(group);
    assert.ok(lines.length > 0);

  disposeCachedGeometries();
    disposeCachedMaterials();
    assert.equal(cachedGeometryCount(), 0);
    assert.equal(cachedMaterialCount(), 0);
    disposeCachedGeometries();
    disposeCachedMaterials();
  });
});

describe('靜態板塊批次化 batchStaticMeshes（第十輪視覺打磨）', () => {
  function resetCaches(): void {
    disposeCachedMaterials();
    disposeCachedGeometries();
  }

  it('同材質直接子網合併為單一 Mesh；透明件與可動面板保留獨立', () => {
    resetCaches();
    const parent = new THREE.Group();
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), sharedBaseMaterial('#7a5c3e'));
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), sharedBaseMaterial('#7a5c3e'));
    m2.position.x = 0.2;
    const transparent = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), sharedBaseMaterial('#7a5c3e', { opacity: 0.4 }));
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), sharedBaseMaterial('#7a5c3e'));
    panel.userData.baseZ = 0;
    parent.add(m1, m2, transparent, panel);

    batchStaticMeshes(parent);

    const meshes: THREE.Mesh[] = [];
    parent.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
    assert.equal(meshes.length, 3, '兩個同材質實體合併，透明件與面板保留');
  resetCaches();
  });
});

describe('燈光強度回讀關卡資料（第十輪視覺打磨）', () => {
  it('有值且有限時取自資料；缺欄位／NaN／Infinity 退回常數', () => {
    assert.equal(resolveLightIntensity(0.8, 0.25), 0.8);
    assert.equal(resolveLightIntensity(undefined, 0.25), 0.25);
    assert.equal(resolveLightIntensity(NaN, 0.3), 0.3);
    assert.equal(resolveLightIntensity(Infinity, 0.3), 0.3);
  });
});

describe('AO 暗盤分級參數（第九輪視覺重做）', () => {
  it('小件略深、大件略淺，M tier 維持預設 0.22', () => {
    assert.equal(aoDiscOpacity('S'), 0.24);
    assert.equal(aoDiscOpacity('M'), 0.22);
    assert.equal(aoDiscOpacity('L'), 0.2);
    assert.equal(aoDiscOpacity('X'), 0.22);
  });

  it('半徑隨 tier 微調，大件放大、小件收縮', () => {
    const w = 0.12;
    const d = 0.1;
    const s = aoDiscRadius('S', w, d);
    const m = aoDiscRadius('M', w, d);
    const l = aoDiscRadius('L', w, d);
    assert.ok(Math.abs(s / m - 0.96) < 1e-9);
    assert.ok(Math.abs(l / m - 1.04) < 1e-9);
    assert.ok(m > 0);
  });
});

describe('造型與家具描邊覆蓋（第二輪視覺重做）', () => {
  const OUTLINE_MESH_IDS = ['book-box', 'mug-cup', 'bowl-taper', 'pot-body'];

  for (const meshId of OUTLINE_MESH_IDS) {
    it(`${meshId}：群組內存在 LineSegments 描邊`, () => {
      const item = itemByMeshId(meshId);
      assert.ok(item, `題庫應含 ${meshId}`);
      const built = buildItemMesh(item);
      const lines: THREE.LineSegments[] = [];
      built.group.traverse((o) => {
        if (o instanceof THREE.LineSegments) lines.push(o);
      });
      assert.ok(lines.length > 0, '應至少一條描邊線段');
      // 描邊材質為共享 LineBasicMaterial
      for (const line of lines) {
        assert.ok(line.material instanceof THREE.LineBasicMaterial);
      }
    });
  }

  it('書房關卡家具群組產生描邊線段', () => {
    const level = LEVELS[0];
    const { group } = buildRoom(level);
    const lines: THREE.LineSegments[] = [];
    group.traverse((o) => {
      if (o instanceof THREE.LineSegments) lines.push(o);
    });
    assert.ok(lines.length > 0, '家具應有描邊線段');
  });
});

describe('房間表面契約與 pack 配色（第二輪視覺重做）', () => {
  it('surfaces 各筆 y 對齊基準高度，不隨家具細節飄移', () => {
    for (const level of LEVELS) {
      const { surfaces } = buildRoom(level);
      for (const s of surfaces) {
        switch (s.kind) {
          case 'floor':
            assert.equal(s.y, 0, `${level.id} floor y`);
            break;
          case 'shelf':
            assert.equal(s.y, SURFACE_HEIGHT.shelf, `${level.id} shelf y`);
            break;
          case 'desk':
            assert.ok(
              Math.abs(s.y - SURFACE_HEIGHT.desk) < 1e-9 || Math.abs(s.y - SURFACE_HEIGHT.deskPad) < 1e-9,
              `${level.id} desk y`,
            );
            break;
          case 'sideboard':
            assert.equal(s.y, SURFACE_HEIGHT.sideboard, `${level.id} sideboard y`);
            break;
          case 'rail':
            assert.equal(s.y, SURFACE_HEIGHT.rail, `${level.id} rail y`);
            break;
          case 'plinth':
          case 'shelf-side':
            break;
        }
      }
    }
  });

  it('房間牆面背景色取自 pack theme.palette.background', () => {
    const level = LEVELS[0];
    const pack = getPack(level.packId);
    assert.ok(pack);
    const bg = new THREE.Color(pack.theme.palette.background);
    const { group } = buildRoom(level);
    let hit = false;
    group.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        const m = o.material as THREE.MeshStandardMaterial;
        if (m.color.equals(bg)) hit = true;
      }
    });
    assert.ok(hit, '應有牆面使用 pack 背景色');
  });

  it('房間含地毯平面，不進 surfaces 且不掛拾取／槽位標記', () => {
    const level = LEVELS[0];
    const { group, surfaces } = buildRoom(level);
    const rugs: THREE.Mesh[] = [];
    group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry instanceof THREE.PlaneGeometry) rugs.push(o);
    });
    assert.ok(rugs.length > 0, '應存在地毯平面');
    for (const rug of rugs) {
      assert.equal(rug.userData.itemId, undefined);
      assert.equal(rug.userData.slotId, undefined);
      assert.ok(!surfaces.some((s) => s.kind !== 'floor' && Math.abs(s.y - rug.position.y) < 0.05), '地毯不應進 surfaces');
    }
  });
});
