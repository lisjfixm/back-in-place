/** 介面路由畫面（GDD 9.7） */
export type Screen =
  | 'menu'
  | 'packs'
  | 'levels'
  | 'preview'
  | 'play'
  | 'result'
  | 'settings'
  | 'album';

/** 結算結果快照（供結算浮層與存檔紀錄） */
export type ResultRecord = {
  levelId: string;
  packId: string;
  stars: 0 | 1 | 2 | 3;
  misses: number;
  refViews: number;
  hints: number;
  elapsedSec: number;
};
