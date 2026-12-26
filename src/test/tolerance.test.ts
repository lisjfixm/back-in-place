import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateItem, evaluateLevel, angleDiffDeg, checkPosition, checkRotation } from '../utils/tolerance';
import { makeItem } from './fixtures';

const tolerance = { position: 0.1, rotation: 3, flip: true, state: false };

describe('容差判定', () => {
  it('位置在容差內視為通過', () => {
    const check = checkPosition({ x: 0, y: 0, z: 0 }, { x: 0.05, y: 0, z: 0 }, 'M', 0.1);
    assert.ok(check.ok);
  });

  it('位置超出容差視為不通過', () => {
    const check = checkPosition({ x: 0, y: 0, z: 0 }, { x: 0.2, y: 0, z: 0 }, 'M', 0.1);
    assert.ok(!check.ok);
  });

  it('自由旋轉在 3 度內通過', () => {
    const check = checkRotation(
      { yaw: 0, pitch: 0, roll: 0 },
      { yaw: 2, pitch: 0, roll: 0 },
      undefined,
      3,
    );
    assert.ok(check.ok);
  });

  it('步進件只認合法步進角度', () => {
    const check = checkRotation(
      { yaw: 90, pitch: 0, roll: 0 },
      { yaw: 185, pitch: 0, roll: 0 },
      90,
      3,
    );
    assert.ok(!check.ok);
  });

  it('roll 軸件：roll 偏差判定不通過，yaw 偏差不影響', () => {
    const home = { yaw: 0, pitch: 0, roll: 0 };
    const rollOff = checkRotation(home, { yaw: 0, pitch: 0, roll: 12 }, undefined, 3, 'roll');
    assert.ok(!rollOff.ok);
    const yawOff = checkRotation(home, { yaw: 15, pitch: 0, roll: 0 }, undefined, 3, 'roll');
    assert.ok(yawOff.ok);
  });

  it('pitch 軸件：只比對 pitch，其餘兩軸不參與', () => {
    const home = { yaw: 0, pitch: 0, roll: 0 };
    const pitchOff = checkRotation(home, { yaw: 0, pitch: 8, roll: 0 }, undefined, 3, 'pitch');
    assert.ok(!pitchOff.ok);
    const rollOff = checkRotation(home, { yaw: 0, pitch: 0, roll: 20 }, undefined, 3, 'pitch');
    assert.ok(rollOff.ok);
  });

  it('軸向省略時預設 yaw', () => {
    const home = { yaw: 0, pitch: 0, roll: 0 };
    const yawOff = checkRotation(home, { yaw: 10, pitch: 0, roll: 0 }, undefined, 3);
    assert.ok(!yawOff.ok);
    const rollOff = checkRotation(home, { yaw: 0, pitch: 0, roll: 10 }, undefined, 3);
    assert.ok(rollOff.ok);
  });

  it('evaluateItem 依 item.rotationAxis 判定旋轉', () => {
    const item = makeItem({
      rotationAxis: 'roll',
      rotatable: true,
      home: { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: false },
    });
    const bad = evaluateItem(
      item,
      { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 20, pitch: 0, roll: 12 }, flip: false },
      tolerance,
    );
    assert.ok(!bad.rotationOk);
    const ok = evaluateItem(
      item,
      { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 20, pitch: 0, roll: 0 }, flip: false },
      tolerance,
    );
    assert.ok(ok.rotationOk);
  });

  it('角度差正規化到 ±180 度', () => {
    assert.equal(angleDiffDeg(350, 10), -20);
    assert.equal(angleDiffDeg(10, 350), 20);
  });

  it('逐件比對：位置、角度、翻轉、狀態分開判定', () => {
    const item = makeItem({
      flippable: true,
      home: { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: false },
    });
    const ok = evaluateItem(item, { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: false }, tolerance);
    assert.ok(ok.overall);

    const flipped = evaluateItem(item, { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: true }, tolerance);
    assert.ok(!flipped.flipOk);
    assert.ok(!flipped.overall);
  });

  it('整體判定：全部互動件歸位才算通關', () => {
    const a = makeItem({ id: 'a' });
    const b = makeItem({ id: 'b' });
    const current = {
      a: { position: { x: 0, y: 0, z: 0 }, rotation: { yaw: 0, pitch: 0, roll: 0 }, flip: false },
      b: { position: { x: 0.3, y: 0.02, z: 0.3 }, rotation: { yaw: 15, pitch: 0, roll: 0 }, flip: false },
    };
    const result = evaluateLevel([a, b], current, tolerance);
    assert.ok(!result.cleared);
  });
});
