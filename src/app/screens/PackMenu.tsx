import { useGameStore } from '../../state/useGameStore';
import { registry } from '../../data/registry';
import { isPackUnlocked, packProgress } from '../../utils/access';
import { playSfx } from '../../audio/audioBus';

/**
 * 主題包選擇（GDD 9.7.2）：書房包可進入；其餘包顯示鎖定輪廓，點按觸發 disabled-press。
 */
export default function PackMenu() {
  const actions = useGameStore((s) => s.actions);
  const progress = useGameStore((s) => s.progress);

  return (
    <div className="screen">
      <header className="screen-header">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            playSfx('back-cancel');
            actions.goto('menu');
          }}
        >
          返回
        </button>
        <h2 className="screen-title">選擇主題包</h2>
        <span className="header-spacer" />
      </header>

      <div className="card-grid">
        {registry.map((entry) => {
          const unlocked = isPackUnlocked(progress, entry.pack, registry);
          const progressInfo = packProgress(progress, entry.levels);
          const locked = !unlocked;
          return (
            <button
              key={entry.pack.id}
              type="button"
              className={`pack-card${locked ? ' is-locked' : ''}`}
              disabled={locked}
              onClick={() => {
                if (locked) {
                  playSfx('disabled-press');
                  return;
                }
                playSfx('ui-click');
                actions.openPack(entry.pack.id);
              }}
            >
              <div className="pack-card-swatch" style={{ background: entry.pack.theme.palette.background }} />
              <div className="pack-card-body">
                <div className="pack-card-title">{entry.pack.title.zh}</div>
                <div className="pack-card-desc">{entry.pack.description.zh}</div>
                <div className="pack-card-meta">
                  {locked ? '尚未解鎖' : `${progressInfo.cleared} / ${progressInfo.total} 關`}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
