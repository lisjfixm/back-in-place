import { useGameStore } from '../../state/useGameStore';
import { getLevel } from '../../data/registry';
import { playSfx } from '../../audio/audioBus';

const REFERENCE_LABEL: Record<string, string> = {
  unlimited: '可隨時查看整齊參考圖',
  'preview-only': '開場短暫展示參考圖',
  'limited-count': '限定次數查看參考圖',
  none: '記憶關：不顯示參考圖',
};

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
          <button type="button" className="btn btn-ghost" onClick={() => actions.goto('levels')}>返回</button>
          <h2 className="screen-title">找不到關卡</h2>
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
          onClick={() => {
            playSfx('back-cancel');
            actions.goto('levels');
          }}
        >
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
          <p>場上共 {interactable.length} 件可歸位物件，另含固定裝飾。</p>
          <ul className="preview-list">
            {interactable.map((item) => (
              <li key={item.id}>{item.name.zh}</li>
            ))}
          </ul>
        </section>
        <section className="preview-panel">
          <h3 className="preview-panel-title">參考目標</h3>
          <p>{REFERENCE_LABEL[level.reference.mode]}</p>
          <p className="preview-meta">難度 {level.difficulty} 星</p>
        </section>
      </div>

      <div className="preview-actions">
        <button type="button" className="btn btn-primary" onClick={start}>
          開始整理
        </button>
      </div>
    </div>
  );
}
