import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HistoryController } from '../modules/HistoryController';
import { UNDO_LIMIT } from '../utils/constants';

describe('Undo 歷史', () => {
  it('依後進先出撤回快照', () => {
    const history = new HistoryController();
    history.push([{ itemId: 'a', state: { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 } }, locked: false, inSidebar: false }]);
    history.push([{ itemId: 'b', state: { position: { x: 1, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 } }, locked: false, inSidebar: false }]);
    const last = history.undo();
    assert.equal(last?.[0].itemId, 'b');
    const prev = history.undo();
    assert.equal(prev?.[0].itemId, 'a');
    assert.equal(history.undo(), null);
  });

  it('步數超過上限時丟棄最早一步', () => {
    const history = new HistoryController();
    for (let i = 0; i < UNDO_LIMIT + 5; i += 1) {
      history.push([{ itemId: `item-${i}`, state: { position: { x: i, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 } }, locked: false, inSidebar: false }]);
    }
    assert.equal(history.size, UNDO_LIMIT);
    const first = history.undo();
    assert.equal(first?.[0].itemId, `item-${UNDO_LIMIT + 4}`);
  });
});
