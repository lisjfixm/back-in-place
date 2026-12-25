import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ReferenceViewer } from '../modules/ReferenceViewer';

test('unlimited：可反覆開啟，剩餘次數不設限', () => {
  const viewer = new ReferenceViewer({ mode: 'unlimited' });
  assert.equal(viewer.canOpen(), true);
  assert.equal(viewer.open(), true);
  assert.equal(viewer.getState().viewCount, 1);
  viewer.close();
  assert.equal(viewer.open(), true);
  assert.equal(viewer.getState().viewCount, 2);
  assert.equal(viewer.getState().remaining, null);
});

test('limited-count：達次數上限後不可再開', () => {
  const viewer = new ReferenceViewer({ mode: 'limited-count', maxViews: 3 });
  assert.equal(viewer.open(), true);
  viewer.close();
  assert.equal(viewer.open(), true);
  viewer.close();
  assert.equal(viewer.open(), true);
  assert.equal(viewer.getState().remaining, 0);
  assert.equal(viewer.open(), false);
  assert.equal(viewer.getState().viewCount, 3);
});

test('preview-only：倒數歸零自動關閉', () => {
  const viewer = new ReferenceViewer({ mode: 'preview-only', previewSeconds: 5 });
  assert.equal(viewer.open(), true);
  assert.equal(viewer.getState().previewSecondsLeft, 5);
  assert.equal(viewer.tick(3), true);
  assert.equal(viewer.getState().previewSecondsLeft, 2);
  assert.equal(viewer.tick(2), false);
  assert.equal(viewer.getState().open, false);
});

test('none：按鈕永不可開', () => {
  const viewer = new ReferenceViewer({ mode: 'none' });
  assert.equal(viewer.canOpen(), false);
  assert.equal(viewer.open(), false);
  assert.equal(viewer.getState().open, false);
});
