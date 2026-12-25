import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { SaveStore } from '../modules/SaveStore';
import { SAVE_KEY, defaultSaveData, type SaveData } from '../state/save.types';

/** node 環境無 localStorage，提供記憶體模擬 */
function installLocalStorage(): void {
  const map = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => map.set(k, v),
      removeItem: (k: string) => map.delete(k),
    },
  });
}

describe('存檔進出', () => {
  beforeEach(() => {
    installLocalStorage();
    localStorage.removeItem(SAVE_KEY);
  });

  it('無存檔時回傳預設值', () => {
    const data = SaveStore.load();
    assert.equal(data.meta.version, defaultSaveData().meta.version);
    assert.equal(data.settings.sfxVolume, 70);
  });

  it('寫入後可完整讀回', () => {
    const data: SaveData = defaultSaveData();
    data.progress.unlockedPacks = ['pack-study'];
    data.settings.reduceMotion = true;
    SaveStore.write(data);

    const loaded = SaveStore.load();
    assert.deepEqual(loaded.progress.unlockedPacks, ['pack-study']);
    assert.equal(loaded.settings.reduceMotion, true);
  });

  it('缺層時逐層補預設，不整檔失效', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ meta: { version: 1, createdAt: 'a', updatedAt: 'b' } }));
    const loaded = SaveStore.load();
    assert.equal(loaded.stats.totalPlaced, 0);
    assert.equal(loaded.draft.levelId, null);
  });

  it('毀損 JSON 回傳預設', () => {
    localStorage.setItem(SAVE_KEY, '{not-json');
    assert.equal(SaveStore.load().stats.totalClears, 0);
  });
});
