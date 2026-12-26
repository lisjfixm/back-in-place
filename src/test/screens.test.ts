import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { useGameStore } from '../state/useGameStore';
import { defaultSaveData } from '../state/save.types';
import { registry } from '../data/registry';
import MainMenu from '../app/screens/MainMenu';
import PackMenu from '../app/screens/PackMenu';
import LevelSelect from '../app/screens/LevelSelect';
import LevelPreview from '../app/screens/LevelPreview';

/**
 * 注意：zustand v5 在 SSR 下 getServerSnapshot 讀取 store 初始狀態，
 * 因此本檔只渲染 store 初始狀態可覆蓋的分支；positive 分支（已選包／已選關）
 * 由 registry／schema 與 store 既有測試覆蓋。
 */
function resetUi() {
  useGameStore.getState().actions.hydrate(defaultSaveData());
  useGameStore.setState({
    ui: {
      screen: 'menu',
      selectedPackId: null,
      selectedLevelId: null,
      paused: false,
      result: null,
      referenceOpen: false,
      previousScreen: 'menu',
    },
  });
}

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function buttonTags(html: string): string[] {
  return html.match(/<button[^>]*>/g) ?? [];
}

describe('主選單 MainMenu（預設無存檔）', () => {
  it('英雄小景、標題組與四個動作按鈕按契約渲染', () => {
    resetUi();
    const html = renderToString(createElement(MainMenu));

    assert.ok(html.includes('screen menu-screen'));
    assert.ok(html.includes('menu-hero-art'));
    assert.ok(html.includes('menu-title'));
    assert.ok(html.includes('物歸原位'));
    assert.ok(html.includes('menu-subtitle'));
    assert.ok(html.includes('Back in Place'));
    assert.ok(html.includes('menu-tagline'));
    assert.ok(html.includes('把散亂的物件一件件送回它們該在的地方。'));
    assert.ok(html.includes('menu-actions'));

    const buttons = buttonTags(html);
    assert.equal(buttons.length, 4);

    // 繼續遊玩：無存檔 → disabled
    assert.ok(buttons[0].includes('btn btn-primary'));
    assert.ok(buttons[0].includes('disabled'));
    assert.ok(html.includes('繼續遊玩'));

    // 開始遊玩 / 設定：可點
    assert.ok(buttons[1].includes('class="btn"'));
    assert.ok(!buttons[1].includes('disabled'));
    assert.ok(html.includes('開始遊玩'));
    assert.ok(buttons[2].includes('class="btn"'));
    assert.ok(!buttons[2].includes('disabled'));
    assert.ok(html.includes('設定'));

    // 相簿：占位 disabled，附說明
    assert.ok(buttons[3].includes('disabled'));
    assert.ok(buttons[3].includes('title="後續輪次開放"'));
    assert.ok(html.includes('相簿'));
  });
});

describe('主題包選擇 PackMenu', () => {
  it('逐包渲染卡片，書房解鎖；鎖定包附鎖頭且不可點', () => {
    resetUi();
    const html = renderToString(createElement(PackMenu));
    // React SSR 在文字之間插入 HTML 註記，比對前先剝除
    const clean = html.replace(/<!--\s*-->/g, '');

    const cards = html.match(/<button[^>]*class="pack-card[^>]*>/g) ?? [];
    assert.equal(cards.length, registry.length);

    const locked = cards.filter((tag) => tag.includes('is-locked'));
    assert.ok(locked.length >= 1, '應至少有一個鎖定包');
    assert.ok(locked.every((tag) => tag.includes('disabled')));
    assert.equal(countOccurrences(clean, '尚未解鎖'), locked.length);
    // 每張卡片一幀插畫橫幅 SVG，另每個鎖定包一幀鎖頭 SVG，加上 header 返回圖示一幀
    assert.equal(
      countOccurrences(html, '<svg'),
      countOccurrences(html, 'pack-card-banner') + locked.length + 1,
    );

    // 首包（書房）解鎖：通關進度文字與 0 長度進度條
    const first = cards[0];
    assert.ok(first);
    assert.ok(first.includes('class="pack-card"'));
    assert.ok(!first.includes('disabled'));
    assert.ok(clean.includes('已過 0 / 8 關'));
    assert.ok(html.includes('pack-card-progress'));
    assert.ok(html.includes('pack-card-progress-bar'));
    assert.ok(/width:\s*0%/.test(html));

    // 標題與返回鈕
    assert.ok(html.includes('選擇主題包'));
    assert.ok(html.includes('screen-header'));
  });
});

describe('關卡列表 LevelSelect', () => {
  it('未選主題包時不渲染關卡卡片', () => {
    resetUi();
    const html = renderToString(createElement(LevelSelect));
    assert.equal(countOccurrences(html, 'level-card'), 0);
    assert.ok(html.includes('關卡列表'));
  });
});

describe('關卡預覽 LevelPreview', () => {
  it('找不到關卡時走 fallback 分支並保留返回鈕與標題', () => {
    resetUi();
    const html = renderToString(createElement(LevelPreview));
    assert.ok(html.includes('找不到關卡'));
    assert.ok(html.includes('screen-header'));
    assert.ok(html.includes('screen-title'));
  });
});
