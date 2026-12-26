import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { registry, registryErrors } from '../data/registry';
import { V1_MECHANISMS } from '../types';
import { distance3 } from '../utils/tolerance';

const EXPECTED_LEVELS: Record<string, number> = {
  'pack-study': 8,
  'pack-kitchen': 10,
};

describe('題庫註冊表', () => {
  for (const entry of registry) {
    describe(`包 ${entry.pack.id}`, () => {
      it('所有關卡通過 zod 校驗', () => {
        assert.deepEqual(registryErrors[entry.pack.id] ?? [], []);
        const expected = EXPECTED_LEVELS[entry.pack.id];
        if (expected !== undefined) {
          assert.equal(entry.levels.length, expected);
        }
      });

      for (const level of entry.levels) {
        describe(`關卡 ${level.id}`, () => {
          it('物件 id 與槽位 id 唯一', () => {
            const itemIds = level.items.map((i) => i.id);
            const slotIds = level.slots.map((s) => s.id);
            assert.equal(new Set(itemIds).size, itemIds.length);
            assert.equal(new Set(slotIds).size, slotIds.length);
          });

          it('機制皆為 v1.0 合法清單', () => {
            for (const item of level.items) {
              for (const mechanism of item.mechanism) {
                assert.ok(V1_MECHANISMS.includes(mechanism));
              }
            }
          });

          it('home 槽位歸屬與槽位座標一致', () => {
            const slotMap = new Map(level.slots.map((s) => [s.id, s]));
            for (const item of level.items) {
              if (!item.home.slotId) continue;
              const slot = slotMap.get(item.home.slotId);
              assert.ok(slot);
              assert.ok(distance3(item.home.position, slot!.position) <= 0.001);
            }
          });

          it('座標落在房間 bounds 內', () => {
            const bounds = level.scene.room.bounds;
            for (const item of level.items) {
              const p = item.home.position;
              assert.ok(Math.abs(p.x) <= bounds.w / 2 + 0.01);
              assert.ok(Math.abs(p.z) <= bounds.d / 2 + 0.01);
              assert.ok(p.y >= -0.01);
              assert.ok(p.y <= bounds.h + 0.01);
            }
          });
        });
      }
    });
  }
});
