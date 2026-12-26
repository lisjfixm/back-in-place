import { useGameStore } from '../../state/useGameStore';
import { hasProgress } from '../../utils/access';
import { playSfx } from '../../audio/audioBus';
import {
  HeroStudyScene,
  IconPlay,
  IconChevronRight,
  IconSettings,
  IconAlbum,
} from '../../components/icons';

/**
 * 主選單（GDD 9.7.1）：桌面左右分欄（英雄寬幅＋標題組／按鈕），手機上下堆疊；
 * 無存檔進度時「繼續上次」灰化；相簿與成就為後續輪次範圍，本輪占位不可點。
 */
export default function MainMenu() {
  const actions = useGameStore((s) => s.actions);
  const progress = useGameStore((s) => s.progress);
  const draft = useGameStore((s) => s.draft);

  const canContinue = hasProgress(progress) || draft.levelId !== null;

  const goContinue = () => {
    playSfx('ui-click');
    if (draft.levelId) {
      actions.goto('play');
    } else {
      actions.goto('packs');
    }
  };

  return (
    <div className="screen menu-screen">
      <div className="menu-layout">
        <div className="menu-hero-art">
          <HeroStudyScene size={230} title="書房一隅" />
        </div>
        <div className="menu-content">
          <div className="menu-hero">
            <h1 className="menu-title">物歸原位</h1>
            <p className="menu-subtitle">Back in Place</p>
            <p className="menu-tagline">把散亂的物件一件件送回它們該在的地方。</p>
          </div>
          <div className="menu-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canContinue}
              onClick={goContinue}
            >
              <IconPlay size={20} />
              繼續遊玩
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                playSfx('ui-click');
                actions.goto('packs');
              }}
            >
              <IconChevronRight size={20} />
              開始遊玩
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                playSfx('ui-click');
                actions.goto('settings');
              }}
            >
              <IconSettings size={20} />
              設定
            </button>
            <button type="button" className="btn" disabled title="後續輪次開放">
              <IconAlbum size={20} />
              相簿
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
