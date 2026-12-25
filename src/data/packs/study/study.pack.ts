import type { Pack } from '../../../types';

/**
 * 包一：書房（Study Room）—— v1.0 首發包，8 小關。
 */
export const pack: Pack = {
  id: 'pack-study',
  title: { zh: '書房', en: 'Study Room' },
  description: {
    zh: '溫暖的舊式書房，把散落在桌面、地板與椅上的書籍、文具、畫框與擺飾逐一歸位。',
    en: 'A cozy old study room: return books, stationery, frames and ornaments scattered across the desk, floor and chair.',
  },
  introText: {
    zh: '翻整書房，讓每件東西回到它該在的位置。',
    en: 'Tidy the study and put every thing back where it belongs.',
  },
  theme: {
    palette: { background: '#F2E8D5', accent: '#A67B4B', ink: '#3B2F23' },
    background: { kind: 'procedural', id: 'study-bg', meshId: 'room-box' },
  },
  levelIds: ['study-1-1', 'study-1-2', 'study-1-3', 'study-1-4', 'study-1-5', 'study-1-6', 'study-1-7', 'study-1-8'],
};
