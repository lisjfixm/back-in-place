import { useGameStore } from '../../state/useGameStore';
import { registry } from '../../data/registry';
import { isPackUnlocked, packProgress } from '../../utils/access';
import { playSfx } from '../../audio/audioBus';
import { PackSceneArt, IconBack, IconLock } from '../../components/icons';

/**
 * 主題包選擇（GDD 9.7.2）：插畫橫幅＋標題／描述／進度條；
 * 書房包可進入；其餘包灰化鎖定，點按觸發 disabled-press。
 */
export default function PackMenu() {
  const actions = useGameStore((s) => s.actions);
  const progress = useGameStore((s) => s.progress);
  const selectedPackId = useGameStore((s) => s.ui.selectedPackId);

  return (
    <div className="screen">
      <header className="screen-header">
        <button
          type="button"
          className="btn btn-ghost"
          title="返回"
          onClick={() => {
            playSfx('back-cancel');
            actions.goto('menu');
          }}
        >
          <IconBack size={20} />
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
          const isCurrent = entry.pack.id === selectedPackId;
          const accent = entry.pack.theme.palette.accent;
          const percent =
            progressInfo.total > 0
              ? Math.round((progressInfo.cleared / progressInfo.total) * 100)
              : 0;
          return (
            <button
              key={entry.pack.id}
              type="button"
              className={`pack-card${locked ? ' is-locked' : ''}${isCurrent ? ' is-current' : ''}`}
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
              <div className="pack-card-banner">
                <PackSceneArt
                  packId={entry.pack.id}
                  art={entry.pack.art}
                  palette={entry.pack.theme.palette}
                  title={entry.pack.title.zh}
                />
                {locked && (
                  <span className="pack-card-lock" aria-hidden="true">
                    <IconLock size={22} />
                  </span>
                )}
              </div>
              <div className="pack-card-body">
                <div className="pack-card-title">{entry.pack.title.zh}</div>
                <div className="pack-card-desc">{entry.pack.description.zh}</div>
                <div className="pack-card-meta">
                  {locked ? (
                    <span className="level-card-meta-item">尚未解鎖</span>
                  ) : (
                    <>
                      <span>
                        已過 {progressInfo.cleared} / {progressInfo.total} 關
                      </span>
                      <div className="pack-card-progress">
                        <div
                          className="pack-card-progress-bar"
                          style={{ width: `${percent}%`, background: accent }}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
