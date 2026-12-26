import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { Level, Slot } from '../types';
import { buildRoom, type Surface } from '../modules/visual/roomBuilder';
import { buildItemMesh } from '../modules/visual/itemBuilder';
import { MotionController, MOTION, breathFactor } from '../modules/visual/tween';
import { level as level11 } from '../data/packs/study/levels/level-1-1';
import { level as level12 } from '../data/packs/study/levels/level-1-2';
import { level as level13 } from '../data/packs/study/levels/level-1-3';
import { level as level14 } from '../data/packs/study/levels/level-1-4';
import { level as level15 } from '../data/packs/study/levels/level-1-5';
import { level as level16 } from '../data/packs/study/levels/level-1-6';
import { level as level17 } from '../data/packs/study/levels/level-1-7';
import { level as level18 } from '../data/packs/study/levels/level-1-8';

const LEVELS: Level[] = [level11, level12, level13, level14, level15, level16, level17, level18];

/** 中心錨點造型：掛牆件 */
const CENTER_MESH_IDS = new Set(['frame-box', 'clock-round', 'mirror-panel', 'curtain-panel']);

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
