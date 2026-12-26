import { useGameStore } from '../../state/useGameStore';
import { getPack, levelsOfPack } from '../../data/registry';
import { isLevelUnlocked } from '../../utils/access';
import { formatTime } from '../../utils/format';
import StarRating from '../../components/StarRating';
import { playSfx } from '../../audio/audioBus';

/**
 * 關卡列表（GDD 9.7.3）：星等、最佳時間、誤觸／提示最佳紀錄、上鎖狀態。
 * 解鎖規則依 progress 紀錄線性鎖鏈（GDD 7.3）。
 */
export default function LevelSelect() {
  const actions = useGameStore((s) => s.actions);
  const progress = useGameStore((s) => s.progress);
  const packId = useGameStore((s) => s.ui.selectedPackId);

  const pack = packId ? getPack(packId) : undefined;
  const levels = packId ? levelsOfPack(packId) : [];

  return (
    <div className="screen">
      <header className="screen-header">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            playSfx('back-cancel');
            actions.goto('packs');
          }}
        >
          返回
        </button>
        <h2 className="screen-title">{pack?.title.zh ?? '關卡列表'}</h2>
        <span className="header-spacer" />
      </header>

      <div className="card-grid level-grid">
        {levels.map((level) => {
          const record = progress.levelRecords[level.id];
          const unlocked = isLevelUnlocked(progress, level, levels);
          return (
            <button
              key={level.id}
              type="button"
              className={`level-card${unlocked ? '' : ' is-locked'}`}
              disabled={!unlocked}
              onClick={() => {
                if (!unlocked) {
                  playSfx('disabled-press');
                  return;
                }
                playSfx('ui-click');
                actions.openLevel(level.id);
              }}
            >
              <div className="level-card-index">{level.index}</div>
              <div className="level-card-body">
                <div className="level-card-title">{level.title.zh}</div>
                <div className="level-card-stars">
                  <StarRating stars={record?.stars ?? 0} max={3} size={18} />
                </div>
                <div className="level-card-meta">
                  {record ? (
                    <>
                      <span className="level-card-meta-item">最佳時間 {formatTime(record.bestTimeSec)}</span>
                      <span className="level-card-meta-item">誤觸 {record.bestMisses}</span>
                      <span className="level-card-meta-item">提示 {record.bestHints}</span>
                    </>
                  ) : (
                    <span className="level-card-meta-item">{unlocked ? '尚未通關' : '未解鎖'}</span>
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
