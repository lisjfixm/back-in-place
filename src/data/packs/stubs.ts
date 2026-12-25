import type { Pack } from '../../types';

/**
 * 其餘主題包占位（v1.0 不開放題庫）：Pack 結構先就位，關卡列表為空，
 * 包選擇畫面顯示鎖定輪廓，不可進入。題庫於後續輪次補上。
 */

export const stubPacks: Pack[] = [
  {
    id: 'pack-kitchen',
    title: { zh: '廚房', en: 'Kitchen' },
    description: { zh: '亮黃奶白的家常廚房。', en: 'A bright, homely kitchen.' },
    introText: { zh: '整理廚房，把餐具與調味料歸位。', en: 'Tidy the kitchen and put cookware away.' },
    theme: {
      palette: { background: '#FBF1D9', accent: '#E0A23C', ink: '#3A322A' },
      background: { kind: 'procedural', id: 'kitchen-bg', meshId: 'room-box' },
    },
    levelIds: [],
  },
  {
    id: 'pack-studio',
    title: { zh: '工作室', en: 'Studio' },
    description: { zh: '灰褐橄欖綠的手作工作室。', en: 'A practical handcraft studio.' },
    introText: { zh: '整理工具與零件，歸回工具板。', en: 'Tidy tools and parts back to the board.' },
    theme: {
      palette: { background: '#E9E4D6', accent: '#B5624A', ink: '#3A322A' },
      background: { kind: 'procedural', id: 'studio-bg', meshId: 'room-box' },
    },
    levelIds: [],
  },
  {
    id: 'pack-bedroom',
    title: { zh: '臥室', en: 'Bedroom' },
    description: { zh: '柔粉霧藍的放鬆臥室。', en: 'A soft, restful bedroom.' },
    introText: { zh: '整理衣物與鞋履，收進櫃中。', en: 'Fold and store apparel and footwear.' },
    theme: {
      palette: { background: '#F3E6E2', accent: '#9C7FA8', ink: '#3A322A' },
      background: { kind: 'procedural', id: 'bedroom-bg', meshId: 'room-box' },
    },
    levelIds: [],
  },
  {
    id: 'pack-shop',
    title: { zh: '店鋪', en: 'Shop' },
    description: { zh: '深藍米色的精緻店鋪。', en: 'A neat little shop.' },
    introText: { zh: '把商品與陳列歸回貨架。', en: 'Restock merchandise and displays.' },
    theme: {
      palette: { background: '#ECE5D4', accent: '#C8623C', ink: '#3A322A' },
      background: { kind: 'procedural', id: 'shop-bg', meshId: 'room-box' },
    },
    levelIds: [],
  },
  {
    id: 'pack-bathroom',
    title: { zh: '浴室（備選）', en: 'Bathroom' },
    description: { zh: '清新淺綠的浴室備選包。', en: 'Fresh bathroom bonus pack.' },
    introText: { zh: '清潔瓶罐與織品歸位。', en: 'Return bottles and linens.' },
    theme: {
      palette: { background: '#E6EEEC', accent: '#9FC8BC', ink: '#3A322A' },
      background: { kind: 'procedural', id: 'bathroom-bg', meshId: 'room-box' },
    },
    levelIds: [],
  },
];
