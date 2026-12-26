import { test } from 'node:test';
import assert from 'node:assert/strict';
import { InventoryController, SIDEBAR_CAPACITY } from '../modules/InventoryController';

test('暫存欄：先後分配格位，取回後釋放', () => {
  const inv = new InventoryController();
  assert.equal(inv.toSidebar('a'), 0);
  assert.equal(inv.toSidebar('b'), 1);
  assert.equal(inv.slotOf('a'), 0);
  inv.fromSidebar('a');
  assert.equal(inv.slotOf('a'), null);
  assert.equal(inv.toSidebar('c'), 0);
});

test('暫存欄：超出容量回傳 -1', () => {
  const inv = new InventoryController();
  for (let i = 0; i < SIDEBAR_CAPACITY; i += 1) inv.toSidebar(`x${i}`);
  assert.equal(inv.toSidebar('overflow'), -1);
  assert.equal(inv.size, SIDEBAR_CAPACITY);
});

test('暫存欄：clear 清空', () => {
  const inv = new InventoryController();
  inv.toSidebar('a');
  inv.clear();
  assert.equal(inv.size, 0);
  assert.deepEqual(inv.sidecarIds, []);
});

test('暫存欄：還原時優先保留偏好索引（空閒）', () => {
  const inv = new InventoryController();
  inv.toSidebar('a', 5);
  assert.equal(inv.toSidebar('a'), 5);
  assert.equal(inv.slotOf('a'), 5);
  inv.toSidebar('b', 5); // 5 已被佔用 → 退而找第一個空閒
  assert.equal(inv.toSidebar('b'), 0);
});

test('暫存欄：偏好索引被佔用／非法時重配備援', () => {
  const inv = new InventoryController();
  inv.toSidebar('a', 0);
  assert.equal(inv.toSidebar('b', 0), 1); // 0 被佔用
  assert.equal(inv.toSidebar('c', 99), 2); // 超出範圍
  assert.equal(inv.toSidebar('d', -1), 3); // 負索引
  assert.equal(inv.slotOf('b'), 1);
  assert.equal(inv.slotOf('c'), 2);
  assert.equal(inv.slotOf('d'), 3);
});

test('暫存欄：已在欄中者回傳現有格位，忽略偏好索引', () => {
  const inv = new InventoryController();
  inv.toSidebar('a', 2);
  assert.equal(inv.toSidebar('a', 6), 2);
  assert.equal(inv.size, 1);
});
