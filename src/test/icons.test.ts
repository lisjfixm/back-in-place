import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement, type ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import {
  IconBack, IconSettings, IconAlbum, IconLock, IconStar, IconTimer, IconHint,
  IconUndo, IconSound, IconMute, IconParticles, IconReduceMotion, IconPause,
  IconPlay, IconClose, IconCheck, IconChevronRight, IconCamera,
  IconBook, IconFrame, IconPen, IconLamp, IconMug, IconPlant, IconPlantPot,
  IconClock, IconRug, IconBookend, IconOrnament, IconDrawer, IconCurtain,
  IconCloth, IconCushion, IconFigurine, IconSculpture, IconMirror, IconRuler,
  IconOpenBook, IconEraser, IconLetter, IconPaper, IconScissors, IconGeneric,
  IconPlate, IconBowl, IconJar, IconBottle, IconPot, IconPan, IconSpoon,
  IconCutlery, IconCuttingBoard, IconTray, IconSpatula,
  ItemIcon, LevelIcon, PackArt, PackSceneArt, HeroStudyScene,
  LevelArtCluster, ScatterPreviewArt, NeatPreviewArt,
  resolveItemIcon, resolveLevelIcon, resolveItemColor,
} from '../components/icons';
import type { IconProps } from '../components/icons/shared';
import { itemSchema, levelSchema, packSchema } from '../schema/level.schema';

/** 全部應匯出的純圖示元件（UI＋物件） */
const ALL_ICONS: ComponentType<IconProps>[] = [
  IconBack, IconSettings, IconAlbum, IconLock, IconStar, IconTimer, IconHint,
  IconUndo, IconSound, IconMute, IconParticles, IconReduceMotion, IconPause,
  IconPlay, IconClose, IconCheck, IconChevronRight, IconCamera,
  IconBook, IconFrame, IconPen, IconLamp, IconMug, IconPlant, IconPlantPot,
  IconClock, IconRug, IconBookend, IconOrnament, IconDrawer, IconCurtain,
  IconCloth, IconCushion, IconFigurine, IconSculpture, IconMirror, IconRuler,
  IconOpenBook, IconEraser, IconLetter, IconPaper, IconScissors, IconGeneric,
  IconPlate, IconBowl, IconJar, IconBottle, IconPot, IconPan, IconSpoon,
  IconCutlery, IconCuttingBoard, IconTray, IconSpatula,
];

describe('圖示元件渲染（無 WebGL 相依）', () => {
  it('每個圖示皆可渲染為 SVG 並接受 size／className／title', () => {
    for (const Icon of ALL_ICONS) {
      const html = renderToString(
        createElement(Icon, { size: 20, className: 'test-icon', title: '測試' }),
      );
      assert.ok(html.includes('<svg'), `應輸出 svg：${Icon.name}`);
      assert.ok(html.includes('width="20"'), 'size 應反映為 width');
      assert.ok(html.includes('height="20"'), 'size 應反映為 height');
      assert.ok(html.includes('class="test-icon"'), 'className 應被套用');
      assert.ok(html.includes('<title>測試</title>'), 'title 應輸出無障礙名稱');
    }
  });

  it('IconStar 路徑與 StarRating 五角星一致', () => {
    const starPath =
      'M12 2.5l2.9 5.9 6.5.95-4.7 4.58 1.11 6.47L12 17.45 6.19 20.4l1.11-6.47-4.7-4.58 6.5-.95z';
    const html = renderToString(createElement(IconStar));
    assert.ok(html.includes(starPath));
  });

  it('PackArt 六包皆可渲染，未知 packId 兜底通用紙張', () => {
    for (const packId of ['pack-study', 'pack-kitchen', 'pack-studio', 'pack-bedroom', 'pack-shop', 'pack-bathroom']) {
      const html = renderToString(createElement(PackArt, { packId, size: 48 }));
      assert.ok(html.includes('<svg'), `${packId} 應輸出 svg`);
    }
    const fallback = renderToString(createElement(PackArt, { packId: 'pack-unknown' }));
    assert.ok(fallback.includes('<svg'));
    const alias = renderToString(createElement(PackArt, { packId: 'pack-study', art: 'kitchen' }));
    assert.ok(alias.includes('<svg'));
  });

  it('HeroStudyScene 英雄小景可渲染', () => {
    const html = renderToString(createElement(HeroStudyScene, { size: 120 }));
    assert.ok(html.includes('<svg'));
    assert.ok(html.includes('width="120"'));
  });
});

describe('ItemIcon 解析器 fallback 鏈', () => {
  it('優先 asset.meshId 對照', () => {
    assert.equal(
      resolveItemIcon({ category: 'book', asset: { meshId: 'mug-cup' } }),
      IconMug,
    );
  });

  it('廚房 meshId 命中對照圖示', () => {
    assert.equal(resolveItemIcon({ category: 'tableware', asset: { meshId: 'plate-disc' } }), IconPlate);
    assert.equal(resolveItemIcon({ category: 'tableware', asset: { meshId: 'bowl-taper' } }), IconBowl);
    assert.equal(resolveItemIcon({ category: 'tableware', asset: { meshId: 'jar-cylinder' } }), IconJar);
    assert.equal(resolveItemIcon({ category: 'tableware', asset: { meshId: 'bottle-narrow' } }), IconBottle);
    assert.equal(resolveItemIcon({ category: 'cookware', asset: { meshId: 'pot-body' } }), IconPot);
    assert.equal(resolveItemIcon({ category: 'cookware', asset: { meshId: 'pan-body' } }), IconPan);
    assert.equal(resolveItemIcon({ category: 'utensil', asset: { meshId: 'spoon-cyl' } }), IconSpoon);
    assert.equal(resolveItemIcon({ category: 'utensil', asset: { meshId: 'chopstick-pair' } }), IconCutlery);
    assert.equal(resolveItemIcon({ category: 'utensil', asset: { meshId: 'spatula' } }), IconSpatula);
    assert.equal(resolveItemIcon({ category: 'tableware', asset: { meshId: 'tray-box' } }), IconTray);
  });

  it('meshId 未命中退回 category', () => {
    assert.equal(resolveItemIcon({ category: 'tableware' }), IconMug);
    assert.equal(resolveItemIcon({ category: 'stationery' }), IconPen);
    assert.equal(resolveItemIcon({ category: 'cookware' }), IconPot);
    assert.equal(resolveItemIcon({ category: 'utensil' }), IconSpoon);
  });

  it('category 未命中退回 subcategory', () => {
    assert.equal(resolveItemIcon({ category: 'misc', subcategory: 'plant' }), IconPlant);
    assert.equal(resolveItemIcon({ category: 'misc', subcategory: 'pillow' }), IconCushion);
  });

  it('全部未命中兜底 IconGeneric', () => {
    assert.equal(resolveItemIcon({ category: 'no-such' }), IconGeneric);
  });

  it('顯式 icon 覆寫優先，未知覆寫鍵退回 meshId', () => {
    assert.equal(resolveItemIcon({ category: 'book', icon: 'lamp' }), IconLamp);
    assert.equal(
      resolveItemIcon({ category: 'book', icon: 'no-such', asset: { meshId: 'book-box' } }),
      IconBook,
    );
  });

  it('ItemIcon 元件輸出 svg', () => {
    const html = renderToString(
      createElement(ItemIcon, {
        item: { category: 'book', asset: { meshId: 'book-box' } },
        size: 24,
      }),
    );
    assert.ok(html.includes('<svg'));
  });
});

describe('LevelIcon 解析器', () => {
  it('取首件可歸位物件解析', () => {
    const level = {
      items: [
        { category: 'decor', asset: { meshId: 'figurine' }, interactable: false },
        { category: 'tableware', asset: { meshId: 'mug-cup' }, interactable: true },
      ],
    };
    assert.equal(resolveLevelIcon(level), IconMug);
  });

  it('level.icon 覆寫優先', () => {
    assert.equal(
      resolveLevelIcon({ icon: 'frame-box', items: [{ category: 'book' }] }),
      IconFrame,
    );
  });

  it('無物件兜底 IconGeneric', () => {
    assert.equal(resolveLevelIcon({ items: [] }), IconGeneric);
    assert.equal(resolveLevelIcon({}), IconGeneric);
  });

  it('LevelIcon 元件輸出 svg', () => {
    const html = renderToString(
      createElement(LevelIcon, { level: { items: [{ category: 'book' }] }, size: 24 }),
    );
    assert.ok(html.includes('<svg'));
  });
});

describe('多色填充與配色解析', () => {
  it('ItemIcon 傳遞 asset.color 作為主色填充', () => {
    const html = renderToString(
      createElement(ItemIcon, {
        item: { category: 'book', asset: { meshId: 'book-box', color: '#123456' } },
        size: 24,
      }),
    );
    assert.ok(html.includes('#123456'));
  });

  it('層級 color 兜底於 asset.color，皆缺省為 undefined', () => {
    assert.equal(resolveItemColor({ category: 'book', color: '#654321' }), '#654321');
    assert.equal(resolveItemColor({ category: 'book', asset: { color: '#2468AC' } }), '#2468AC');
    assert.equal(resolveItemColor({ category: 'book' }), undefined);
  });

  it('ItemIcon 層級 color 填充', () => {
    const html = renderToString(
      createElement(ItemIcon, { item: { category: 'mug', color: '#ABCDEF' }, size: 24 }),
    );
    assert.ok(html.includes('#ABCDEF'));
  });
});

describe('大場景與縮圖元件', () => {
  it('PackSceneArt 六包與未知 packId 皆渲染 SVG，可吃 palette 覆寫', () => {
    const packs = ['pack-study', 'pack-kitchen', 'pack-studio', 'pack-bedroom', 'pack-shop', 'pack-bathroom'];
    for (const packId of packs) {
      const html = renderToString(
        createElement(PackSceneArt, {
          packId,
          palette: { background: '#FFFFFF', accent: '#112233', ink: '#222222' },
        }),
      );
      assert.ok(html.includes('<svg'), `${packId} 應輸出 svg`);
    }
    const fallback = renderToString(createElement(PackSceneArt, { packId: 'pack-unknown' }));
    assert.ok(fallback.includes('<svg'));
  });

  it('LevelArtCluster 取最多 3 件 interactable 物件，空列表兜底 Generic', () => {
    const level = {
      items: [
        { category: 'book', asset: { meshId: 'book-box', color: '#111111' }, interactable: true },
        { category: 'tableware', asset: { meshId: 'mug-cup', color: '#222222' }, interactable: true },
        { category: 'decor', asset: { meshId: 'lamp', color: '#333333' }, interactable: false },
        { category: 'decor', asset: { meshId: 'frame-box', color: '#444444' }, interactable: true },
      ],
    };
    const html = renderToString(createElement(LevelArtCluster, { level, size: 24 }));
    assert.equal(html.split('<svg').length - 1, 3);
    const empty = renderToString(
      createElement(LevelArtCluster, { level: { items: [] }, size: 24 }),
    );
    assert.ok(empty.includes('<svg'));
  });

  it('Scatter／Neat 預覽場景渲染 SVG 並讀取物件色', () => {
    const items = [
      { category: 'book', asset: { color: '#B5654A' } },
      { category: 'book', asset: { color: '#2B3A55' } },
    ];
    const scatter = renderToString(createElement(ScatterPreviewArt, { items }));
    const neat = renderToString(createElement(NeatPreviewArt, { items }));
    assert.ok(scatter.includes('<svg') && scatter.includes('#B5654A'));
    assert.ok(neat.includes('<svg') && neat.includes('#2B3A55'));
  });
});

describe('schema 可選圖示欄位（向後相容）', () => {
  it('item.icon 缺省可解析；非空字串通過；空字串拒絕', () => {
    assert.ok(itemSchema.shape.icon.safeParse(undefined).success);
    assert.ok(itemSchema.shape.icon.safeParse('lamp').success);
    assert.equal(itemSchema.shape.icon.safeParse('').success, false);
  });

  it('level.icon 缺省可解析；非空字串通過；空字串拒絕', () => {
    assert.ok(levelSchema.shape.icon.safeParse(undefined).success);
    assert.ok(levelSchema.shape.icon.safeParse('frame-box').success);
    assert.equal(levelSchema.shape.icon.safeParse('').success, false);
  });

  it('pack.art 缺省可解析；非空字串通過；空字串拒絕', () => {
    assert.ok(packSchema.shape.art.safeParse(undefined).success);
    assert.ok(packSchema.shape.art.safeParse('study').success);
    assert.equal(packSchema.shape.art.safeParse('').success, false);
  });
});
