import { useGameStore } from '../../state/useGameStore';
import { getLevel } from '../../data/registry';
import { playSfx } from '../../audio/audioBus';
import { IconBack, IconPlay, IconStar, ItemIcon } from '../../components/icons';

const REFERENCE_LABEL: Record<string, string> = {
  unlimited: '可隨時查看整齊參考圖',
  'preview-only': '開場短暫展示參考圖',
  'limited-count': '限定次數查看參考圖',
  none: '記憶關：不顯示參考圖',
};

/** 亂局小景：歪斜散落的書本與杯件（圓角平塊＋細描邊） */
function ScatterScene() {
  return (
    <svg viewBox="0 0 24 24" width="96" height="96" aria-hidden="true">
      <rect
        x="3.5"
        y="12.5"
        width="7.5"
        height="3.2"
        rx="1"
        transform="rotate(-16 7.25 14.1)"
        fill="#B5654A"
        stroke="#8F4A36"
        strokeWidth="1.4"
      />
      <rect
        x="10.5"
        y="15"
        width="6.5"
        height="2.8"
        rx="0.9"
        transform="rotate(12 13.75 16.4)"
        fill="#2B3A55"
        stroke="#1E2B40"
        strokeWidth="1.4"
      />
      <circle cx="17.2" cy="8.8" r="2.3" fill="#C9D4D0" stroke="#6B8F84" strokeWidth="1.4" />
      <rect
        x="5.2"
        y="4.6"
        width="2.4"
        height="5.2"
        rx="0.6"
        transform="rotate(24 6.4 7.2)"
        fill="#D9C9A3"
        stroke="#A68A5E"
        strokeWidth="1.4"
      />
      <path d="M15.5 16.8 19 13.6" stroke="#7A6A55" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** 參考小景：對齊直立排列的書本與擺飾 */
function NeatScene() {
  return (
    <svg viewBox="0 0 24 24" width="96" height="96" aria-hidden="true">
      <rect x="3.5" y="11" width="5" height="7" rx="1" fill="#2B3A55" stroke="#1E2B40" strokeWidth="1.4" />
      <rect x="9.7" y="8.5" width="5" height="9.5" rx="1" fill="#B5654A" stroke="#8F4A36" strokeWidth="1.4" />
      <rect x="15.9" y="12" width="4.8" height="6" rx="1" fill="#D9C9A3" stroke="#A68A5E" strokeWidth="1.4" />
      <circle cx="18.2" cy="5.6" r="1.6" fill="#7A8A5E" stroke="#5A6B44" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * 關卡預覽（GDD 9.7.4）：左亂局、右參考說明；確認後進入遊玩。
 * v1.0 預覽以題庫資料文字呈現，3D 快照於場景渲染層接續。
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
            <ScatterScene />
          </div>
          <p>場上共 {interactable.length} 件可歸位物件，另含固定裝飾。</p>
        </section>
        <section className="preview-panel">
          <h3 className="preview-panel-title">參考目標</h3>
          <div className="preview-art preview-art-neat">
            <NeatScene />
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
