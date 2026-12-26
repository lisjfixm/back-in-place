import { useEffect } from 'react';
import { useGameStore } from '../state/useGameStore';
import { levelsOfPack, getLevel } from '../data/registry';
import { nextLevelOf } from '../utils/access';
import { formatTime } from '../utils/format';
import StarRating from './StarRating';
import { playSfx } from '../audio/audioBus';
import {
  IconBack,
  IconCamera,
  IconClose,
  IconHint,
  IconPlay,
  IconTimer,
  IconUndo,
} from './icons';

/**
 * 結算浮層（GDD 9.7.6）：星評、四指標（misses／refViews／hints／耗時）、
 * 重玩／下一關／返回列表。下一關末關或未解鎖時灰化。
 */
export default function ResultModal() {
  const actions = useGameStore((s) => s.actions);
  const result = useGameStore((s) => s.ui.result);
  const levelRef = useGameStore((s) => s.scene.levelRef);

  useEffect(() => {
    if (!result) return;
    playSfx('level-clear');
    for (let i = 0; i < result.stars; i += 1) {
      window.setTimeout(() => playSfx('star-pop', i), 200 * (i + 1));
    }
  }, [result]);

  if (!result || !levelRef) return null;

  const next = nextLevelOf(levelRef, levelsOfPack(levelRef.packId));
  const nextLevel = next ? getLevel(next.id) : undefined;
  const hasNext = Boolean(nextLevel);

  const replay = () => {
    playSfx('ui-click');
    actions.resetLevel();
  };

  const goNext = () => {
    if (!nextLevel) return;
    playSfx('ui-click');
    actions.loadLevel(nextLevel);
  };

  const backToList = () => {
    playSfx('back-cancel');
    actions.goto('levels');
  };

  return (
    <div className="modal-overlay">
      <div className="modal result-modal" role="dialog" aria-label="結算">
        <h3 className="modal-title">整理完成</h3>
        <div className="result-stars">
          <StarRating stars={result.stars} max={3} size={30} />
        </div>

        <dl className="result-metrics">
          <div className="metric">
            <dt>
              <IconClose size={14} title="誤觸" style={{ verticalAlign: 'middle' }} />
              誤觸
            </dt>
            <dd>{result.misses}</dd>
          </div>
          <div className="metric">
            <dt>
              <IconCamera size={14} title="參考圖" style={{ verticalAlign: 'middle' }} />
              參考圖
            </dt>
            <dd>{result.refViews}</dd>
          </div>
          <div className="metric">
            <dt>
              <IconHint size={14} title="提示" style={{ verticalAlign: 'middle' }} />
              提示
            </dt>
            <dd>{result.hints}</dd>
          </div>
          <div className="metric">
            <dt>
              <IconTimer size={14} title="耗時" style={{ verticalAlign: 'middle' }} />
              耗時
            </dt>
            <dd>{formatTime(result.elapsedSec)}</dd>
          </div>
        </dl>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={replay}>
            <IconUndo size={18} />
            重玩
          </button>
          <button type="button" className="btn btn-primary" disabled={!hasNext} onClick={goNext}>
            <IconPlay size={18} />
            下一關
          </button>
          <button type="button" className="btn" onClick={backToList}>
            <IconBack size={18} />
            返回列表
          </button>
        </div>
      </div>
    </div>
  );
}
