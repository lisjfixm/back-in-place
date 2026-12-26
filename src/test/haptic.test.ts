import { test } from 'node:test';
import assert from 'node:assert/strict';
import { triggerHaptic } from '../utils/haptic';

type NavigatorLike = Navigator & { vibrate?: (pattern: number | number[]) => boolean };

function currentNavigator(): NavigatorLike {
  return globalThis.navigator as NavigatorLike;
}

function setNavigatorVibrate(vibrate: unknown): void {
  const nav = currentNavigator();
  if (!nav) {
    Object.defineProperty(globalThis, 'navigator', { value: { vibrate }, configurable: true });
    return;
  }
  Object.defineProperty(nav, 'vibrate', { value: vibrate, configurable: true, writable: true });
}

test('振動設定關閉時不呼叫 navigator.vibrate', () => {
  let calls = 0;
  setNavigatorVibrate(() => {
    calls += 1;
    return true;
  });
  triggerHaptic('lock', { vibration: false });
  assert.equal(calls, 0);
  setNavigatorVibrate(undefined);
});

test('環境無 vibrate 函式時安靜降級，不拋錯', () => {
  setNavigatorVibrate(undefined);
  assert.doesNotThrow(() => triggerHaptic('error', { vibration: true }));
});

test('開啟且支援振動時，依模式觸發對應圖案', () => {
  const seen: number[][] = [];
  setNavigatorVibrate((pattern: number | number[]) => {
    seen.push(Array.isArray(pattern) ? pattern : [pattern]);
    return true;
  });
  triggerHaptic('lock', { vibration: true });
  triggerHaptic('error', { vibration: true });
  triggerHaptic('clear', { vibration: true });
  assert.deepEqual(seen[0], [15]);
  assert.deepEqual(seen[1], [30, 40, 30]);
  assert.deepEqual(seen[2], [20, 30, 20]);
  setNavigatorVibrate(undefined);
});
