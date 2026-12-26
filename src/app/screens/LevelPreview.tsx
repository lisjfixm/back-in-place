import { useGameStore } from '../../state/useGameStore';
import { getLevel } from '../../data/registry';
import { playSfx } from '../../audio/audioBus';
import {
  IconBack,
  IconPlay,
  IconStar,
  ItemIcon,
  ScatterPreviewArt,
  NeatPreviewArt,
} from '../../components/icons';

const REFERENCE_LABEL: Record<string, string> = {
  unlimited: '可隨時查看整齊參考圖',
  'preview-only': '開場短暫展示參考圖',
  'limited-count': '限定次數查看參考圖',
  none: '記憶關：不顯示參考圖',
};

/**
 * 關卡預覽（GDD 9.7.4）：左亂局、右參考目標雙幅大場景；確認後進入遊玩。
 * 物件顏色隨 asset.color 填充；3D 快照於場景渲染層接續。
 */
export default function LevelPreview() {
  const actions = useGameStore((s) => s.actions);
  const levelId = useGameStore((s) => s.ui.selectedLevelId);
  const level = levelId ? getLevel(levelId) : undefined;

  if (!level) {
    return (
      <div className="screen">
        <header className="screen-header">
          <button
            type="button"
            className="btn btn-ghost"
            title="返回"
            onClick={() => actions.goto('levels')}
          >
            <IconBack size={20} />
            返回
          </button>
          <h2 className="screen-title">找不到關卡</h2>
          <span className="header-spacer" />
        </header>
      </div>
    );
  }

  const interactable = level.items.filter((it) => it.interactable);

  const start = () => {
    playSfx('ui-click');
    actions.loadLevel(level);
    actions.goto('play');
  };

  return (
    <div className="screen preview-screen">
      <header className="screen-header">
        <button
          type="button"
          className="btn btn-ghost"
          title="返回"
          onClick={() => {
            playSfx('back-cancel');
            actions.goto('levels');
          }}
        >
          <IconBack size={20} />
          返回
        </button>
        <h2 className="screen-title">
          {level.index}. {level.title.zh}
        </h2>
        <span className="header-spacer" />
      </header>

      <div className="preview-panels">
        <section className="preview-panel">
          <h3 className="preview-panel-title">當前亂局</h3>
          <div className="preview-art preview-art-scatter">
            <ScatterPreviewArt items={interactable} title="亂局散落" />
          </div>
          <p>場上共 {interactable.length} 件可歸位物件，另含固定裝飾。</p>
        </section>
        <section className="preview-panel">
          <h3 className="preview-panel-title">參考目標</h3>
          <div className="preview-art preview-art-neat">
            <NeatPreviewArt items={interactable} title="整齊排列" />
          </div>
          <div className="preview-meta">
            <span className="badge">{REFERENCE_LABEL[level.reference.mode]}</span>
            <span>
              難度 {level.difficulty} 星
              <span className="level-card-stars" aria-hidden="true">
                {Array.from({ length: level.difficulty }).map((_, i) => (
                  <IconStar key={i} size={16} />
                ))}
              </span>
            </span>
          </div>
        </section>
      </div>

      <div className="preview-chips">
        {interactable.map((item) => (
          <span key={item.id} className="preview-chip">
            <ItemIcon item={item} size={18} />
            {item.name.zh}
          </span>
        ))}
      </div>

      <div className="preview-actions">
        <button type="button" className="btn btn-primary" onClick={start}>
          <IconPlay size={20} />
          開始整理
        </button>
      </div>
    </div>
  );
}
