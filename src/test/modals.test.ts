import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { useGameStore } from '../state/useGameStore';
import ResultModal from '../components/ResultModal';
import PauseModal from '../components/PauseModal';

/** 還原浮層相關 UI 切片，避免跨測試污染 */
function resetUi() {
  useGameStore.setState({
    ui: { ...useGameStore.getState().ui, result: null, paused: false },
  });
}

describe('浮層：空狀態回傳 null', () => {
  it('ResultModal 在 result 為 null 時渲染為空', () => {
    resetUi();
    const html = renderToString(createElement(ResultModal));
    assert.equal(html, '');
  });

  it('PauseModal 在 paused 為 false 時渲染為空', () => {
    resetUi();
    const html = renderToString(createElement(PauseModal));
    assert.equal(html, '');
  });
});
