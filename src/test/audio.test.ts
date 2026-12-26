import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AudioManager } from '../audio/AudioManager';
import { audioBus, playSfx, startAmbient, stopAmbient } from '../audio/audioBus';

test('無 AudioContext 時 SFX／BGM／ducking 全部安靜降級，不拋錯', () => {
  const manager = new AudioManager();
  assert.doesNotThrow(() => {
    manager.setSfxVolume(0.7);
    manager.setMusicVolume(0.7);
    manager.setSfxMuted(false);
    manager.setMusicMuted(false);
    manager.playSfx('level-clear');
    manager.playSfx('star-pop', 2);
    manager.playSfx('lock-success');
    manager.playSfx('error-bounce');
    manager.startMusicAmbient();
    manager.stopMusicAmbient();
    manager.duckMusic();
    manager.dispose();
  });
});

test('舊占位方法名仍可呼叫，內部轉接氛圍循環', () => {
  const manager = new AudioManager();
  assert.doesNotThrow(() => {
    manager.startMusicPlaceholder();
    manager.stopMusicPlaceholder();
    manager.dispose();
  });
});

test('audioBus 單例：無 ctx 時播放與啟停皆不拋錯', () => {
  assert.doesNotThrow(() => {
    playSfx('level-clear');
    playSfx('star-pop', 1);
    startAmbient();
    stopAmbient();
  });
  // 單例 dispose 後仍須可再呼叫（上層重複初始化路徑）
  assert.doesNotThrow(() => audioBus.dispose());
});

test('BGM 路徑不再持有 setInterval 計時器欄位（改緩衝循環）', () => {
  const manager = new AudioManager();
  const ownKeys = Object.getOwnPropertyNames(manager);
  for (const legacy of ['ambientTimer', 'ambientPlucks', 'arpStep']) {
    assert.ok(!ownKeys.includes(legacy), `不應再保留舊欄位 ${legacy}`);
  }
  // 不得有任何名稱含 interval 的自有欄位（duckTimer 為 setTimeout，允許保留）
  assert.ok(!ownKeys.some((k) => /interval/i.test(k)), 'BGM 不得持有 interval 計時器');
  assert.doesNotThrow(() => {
    manager.startMusicAmbient();
    manager.stopMusicAmbient();
    manager.dispose();
  });
});
