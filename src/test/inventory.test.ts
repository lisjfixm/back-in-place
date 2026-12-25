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
