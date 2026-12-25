import type { Level } from '../../../types';
import { pack } from './study.pack';
import { level as level11 } from './levels/level-1-1';
import { level as level12 } from './levels/level-1-2';
import { level as level13 } from './levels/level-1-3';
import { level as level14 } from './levels/level-1-4';
import { level as level15 } from './levels/level-1-5';
import { level as level16 } from './levels/level-1-6';
import { level as level17 } from './levels/level-1-7';
import { level as level18 } from './levels/level-1-8';

export const studyPack = pack;

export const studyLevels: Level[] = [level11, level12, level13, level14, level15, level16, level17, level18];
