import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { Item, Level, Slot } from '../types';
import { buildRoom, type Surface } from '../modules/visual/roomBuilder';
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
} from '../modules/visual/palette';
import { SceneRenderer } from '../modules/SceneRenderer';
import { validateLevel } from '../schema/level.schema';
import { registry } from '../data/registry';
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
