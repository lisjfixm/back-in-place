import type { Pack } from '../../../types';

/**
 * 包二：廚房（Kitchen）—— v1.0 第二包，10 小關。
 */
export const pack: Pack = {
  id: 'pack-kitchen',
  title: { zh: '廚房', en: 'Kitchen' },
  description: {
    zh: '亮黃奶白的家常廚房，把杯盤、調味罐、鍋具與抹布逐一歸回檯面、層板與掛軌。',
    en: 'A bright homely kitchen: return cups, plates, spice jars, cookware and cloths to the counter, shelf and rail.',
  },
  introText: {
    zh: '整理廚房，把餐具與調味料放回原位。',
    en: 'Tidy the kitchen and put cookware away.',
  },
  theme: {
    palette: { background: '#FBF1D9', accent: '#E0A23C', ink: '#3A322A' },
    background: { kind: 'procedural', id: 'kitchen-bg', meshId: 'room-box' },
  },
  levelIds: [
    'kitchen-2-1',
    'kitchen-2-2',
    'kitchen-2-3',
    'kitchen-2-4',
    'kitchen-2-5',
    'kitchen-2-6',
    'kitchen-2-7',
    'kitchen-2-8',
    'kitchen-2-9',
    'kitchen-2-10',
  ],
};
