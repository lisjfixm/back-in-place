import { useGameStore } from '../state/useGameStore';
import { playSfx } from '../audio/audioBus';
import { IconBack, IconUndo, IconPlay, IconSettings } from './icons';

/**
 * 暫停浮層（GDD 9.7.5）：繼續、重新開始、返回列表、進入設定。
 */
export default function PauseModal() {
  const actions = useGameStore((s) => s.actions);
  const paused = useGameStore((s) => s.ui.paused);

  if (!paused) return null;

  return (
    <div className="modal-overlay">
      <div className="modal" role="dialog" aria-label="暫停">
        <h3 className="modal-title">暫停</h3>
        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              playSfx('ui-click');
              actions.setPaused(false);
            }}
          >
            <IconPlay size={18} />
            繼續
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              playSfx('ui-click');
              actions.resetLevel();
            }}
          >
            <IconUndo size={18} />
            重新開始
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              playSfx('back-cancel');
              actions.goto('levels');
            }}
          >
            <IconBack size={18} />
            返回列表
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              playSfx('ui-click');
              actions.goto('settings');
            }}
          >
            <IconSettings size={18} />
            設定
          </button>
        </div>
      </div>
    </div>
  );
}
