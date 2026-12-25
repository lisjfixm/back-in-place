import type { HintConfig } from '../types';

/**
 * 提示系統（GDD 6.4）：雙軌漸進引導——連續答錯次數＋閒置時間，三階段回饋。
 * 階段：glow（待歸位件發光）→ outline（目標空位輪廓高亮）→ thumbnail（局部縮圖提示）。
 */

export type HintStage = 'glow' | 'outline' | 'thumbnail';

export type HintTrigger = {
  level: number;
  reveal: HintConfig['levels'][number]['reveal'];
  stage: HintStage;
};

const REVEAL_TO_STAGE: Record<HintConfig['levels'][number]['reveal'], HintStage> = {
  glow: 'glow',
  shake: 'glow',
  'slot-outline': 'outline',
  'local-snapshot': 'thumbnail',
};

export function revealToStage(reveal: HintConfig['levels'][number]['reveal']): HintStage {
  return REVEAL_TO_STAGE[reveal];
}

export class HintSystem {
  private config: HintConfig;
  private used = 0;

  constructor(config: HintConfig) {
    this.config = config;
  }

  get remaining(): number {
    return Math.max(0, this.config.freeHints - this.used);
  }

  /** 是否還能主動要提示 */
  canHint(): boolean {
    return this.remaining > 0;
  }

  /** 索取一次提示；成功回傳觸發等級，否則 null */
  requestHint(): HintTrigger | null {
    if (!this.canHint()) return null;
    this.used += 1;
    const rule = this.config.levels[0];
    if (!rule) return null;
    return { level: 0, reveal: rule.reveal, stage: revealToStage(rule.reveal) };
  }

  /** 依連續答錯／閒置秒數選取對應提示等級；多階段同時達標時取最高階段 */
  evaluateTrigger(wrongStreak: number, idleSeconds: number): HintTrigger | null {
    let match: HintTrigger | null = null;
    for (let i = 0; i < this.config.levels.length; i += 1) {
      const rule = this.config.levels[i];
      const wrongOk = rule.wrongStreak === undefined || wrongStreak >= rule.wrongStreak;
      const idleOk = rule.idleSeconds === undefined || idleSeconds >= rule.idleSeconds;
      if (wrongOk && idleOk) {
        match = { level: i, reveal: rule.reveal, stage: revealToStage(rule.reveal) };
      }
    }
    return match;
  }
}
