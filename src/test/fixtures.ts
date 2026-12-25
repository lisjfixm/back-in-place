import type { Item } from '../types';

/** 測試用最小物件建構器；可覆寫任意欄位 */
export function makeItem(overrides: Partial<Item> = {}): Item {
  return {
    id: 'item-1',
    name: { zh: '測試件', en: 'Test Item' },
    category: 'book',
    asset: { kind: 'procedural', id: 'asset-1', meshId: 'box' },
    tags: ['book'],
    mechanism: ['drag'],
    home: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { yaw: 0, pitch: 0, roll: 0 },
      flip: false,
    },
    scrambled: {
      position: { x: 0.3, y: 0.02, z: 0.3 },
      rotation: { yaw: 15, pitch: 0, roll: 0 },
      flip: false,
    },
    rotatable: false,
    flippable: false,
    stateful: false,
    interactable: true,
    ...overrides,
  };
}
