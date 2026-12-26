import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { registry } from '../data/registry';
import type { Item, Level, Slot } from '../types';

/**
 * 可玩性資料層審計（GDD 4.2／4.3）：在不啟動 3D 場景的前提下，
 * 逐關核對槽位容納規則、機制旗標、狀態離散值、座標與排序鍵一致性。
 */

function slotAccepts(slot: Slot, item: Item): boolean {
  if (slot.accept.itemIds && slot.accept.itemIds.includes(item.id)) return true;
  if (slot.accept.itemTags && slot.accept.itemTags.some((tag) => item.tags.includes(tag))) return true;
  return false;
}

function isDistractor(item: Item): boolean {
  return item.distractor?.isDistractor === true;
}

function hasAcceptingSlot(level: Level, item: Item): Slot | undefined {
  return level.slots.find((slot) => slotAccepts(slot, item));
}

function assertNumericVec3(v: unknown, label: string): asserts v is { x: number; y: number; z: number } {
  assert.ok(v && typeof v === 'object', `${label} 座標缺欄位`);
  const p = v as Record<string, unknown>;
  for (const k of ['x', 'y', 'z']) {
    assert.ok(typeof p[k] === 'number' && Number.isFinite(p[k]), `${label}.${k} 須為有限數字`);
  }
}

function assertNumericEuler(v: unknown, label: string): asserts v is { yaw: number; pitch: number; roll: number } {
  assert.ok(v && typeof v === 'object', `${label} 角度缺欄位`);
  const p = v as Record<string, unknown>;
  for (const k of ['yaw', 'pitch', 'roll']) {
    assert.ok(typeof p[k] === 'number' && Number.isFinite(p[k]), `${label}.${k} 須為有限數字`);
  }
}

const auditPacks = registry.filter((e) => e.levels.length > 0);

describe('可玩性資料層審計（書房／廚房題庫）', () => {
  assert.ok(auditPacks.length >= 2, '應載入書房與廚房題庫');

  for (const entry of auditPacks) {
    for (const level of entry.levels) {
    describe(`包 ${entry.pack.id} 關卡 ${level.id}`, () => {
      const slotMap = new Map(level.slots.map((s) => [s.id, s]));

      it('每個互動件皆有相容槽位（干擾物除外）', () => {
        for (const item of level.items) {
          if (isDistractor(item) || !item.interactable) continue;
          assert.ok(
            hasAcceptingSlot(level, item),
            `物件 ${item.id}（標籤 ${item.tags.join('、')}）找不到相容槽位`,
          );
        }
      });

      it('每個槽位的容納規則都有對應物件', () => {
        for (const slot of level.slots) {
          const matched = level.items.find((item) => !isDistractor(item) && slotAccepts(slot, item));
          assert.ok(matched, `槽位 ${slot.id} 的容納規則（${[...(slot.accept.itemIds ?? []), ...(slot.accept.itemTags ?? [])].join('、')}）無對應物件`);
        }
      });

      it('干擾物不被任何互動槽位接受', () => {
        for (const item of level.items) {
          if (!isDistractor(item)) continue;
          const acceptedBy = level.slots.find((slot) => slotAccepts(slot, item));
          assert.ok(!acceptedBy, `干擾物 ${item.id} 不應被槽位 ${acceptedBy?.id} 接受`);
        }
      });

      it('旋轉／翻轉機制與旗標一致', () => {
        for (const item of level.items) {
          const wantsRotate = item.mechanism.includes('rotate');
          const wantsFlip = item.mechanism.includes('flip');
          assert.equal(item.rotatable, wantsRotate, `${item.id} rotatable 與 rotate 機制不一致`);
          assert.equal(item.flippable, wantsFlip, `${item.id} flippable 與 flip 機制不一致`);
        }
      });

      it('stateful 件具 states 且 home／scrambled 狀態合法', () => {
        for (const item of level.items) {
          if (!item.stateful) {
            assert.ok(!item.home.state && !item.scrambled.state, `${item.id} 非 stateful 不應附 state`);
            continue;
          }
          assert.ok(Array.isArray(item.states) && item.states.length > 0, `${item.id} stateful 須有 states`);
          const states = item.states!;
          if (item.home.state) assert.ok(states.includes(item.home.state), `${item.id} home.state 不在 states`);
          if (item.scrambled.state) assert.ok(states.includes(item.scrambled.state), `${item.id} scrambled.state 不在 states`);
        }
      });

      it('狀態目標件以 state 機制標記', () => {
        for (const item of level.items) {
          if (item.mechanism.includes('state')) {
            assert.ok(item.stateful, `${item.id} 具 state 機制但 stateful 為 false`);
          }
        }
      });

      it('home／scrambled 座標與角度欄位完整', () => {
        for (const item of level.items) {
          assertNumericVec3(item.home.position, `${item.id} home.position`);
          assertNumericEuler(item.home.rotation, `${item.id} home.rotation`);
          assert.ok(typeof item.home.flip === 'boolean', `${item.id} home.flip 須為布林`);
          assertNumericVec3(item.scrambled.position, `${item.id} scrambled.position`);
          assertNumericEuler(item.scrambled.rotation, `${item.id} scrambled.rotation`);
          assert.ok(typeof item.scrambled.flip === 'boolean', `${item.id} scrambled.flip 須為布林`);
          if (item.scrambled.slotId) assert.ok(slotMap.has(item.scrambled.slotId), `${item.id} scrambled.slotId 引用非法槽位`);
        }
      });

      it('排序鍵同列唯一', () => {
        const sortKeys = level.items
          .filter((item) => item.sortKey !== undefined)
          .map((item) => String(item.sortKey));
        assert.equal(new Set(sortKeys).size, sortKeys.length, 'sortKey 不得重複');
      });

      it('成對參考互補（左右角色成對）', () => {
        const byPair = new Map<string, Set<string>>();
        for (const item of level.items) {
          if (!item.pair) continue;
          const roles = byPair.get(item.pair.pairId) ?? new Set<string>();
          roles.add(item.pair.role);
          byPair.set(item.pair.pairId, roles);
        }
        for (const [pairId, roles] of byPair) {
          assert.ok(roles.has('left') && roles.has('right'), `成對 ${pairId} 缺少 left／right 互補`);
        }
      });
    });
    }
  }
});
