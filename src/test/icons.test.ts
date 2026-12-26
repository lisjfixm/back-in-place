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
  ItemIcon, LevelIcon, PackArt, HeroStudyScene,
  resolveItemIcon, resolveLevelIcon,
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

  it('meshId 未命中退回 category', () => {
    assert.equal(resolveItemIcon({ category: 'tableware' }), IconMug);
    assert.equal(resolveItemIcon({ category: 'stationery' }), IconPen);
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
