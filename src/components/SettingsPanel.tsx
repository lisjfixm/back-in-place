import { useGameStore } from '../state/useGameStore';
import { playSfx } from '../audio/audioBus';
import {
  IconCheck,
  IconMute,
  IconParticles,
  IconReduceMotion,
  IconSound,
  IconTimer,
  IconUndo,
} from './icons';

/**
 * 設定面板（GDD 10.1／9.7.7）：接 settings store；粒子、SFX／BGM 靜音、減少動態等。
 * 還原預設一鍵回 DEFAULT_SETTINGS；離開時返回上一層。
 */
export default function SettingsPanel() {
  const settings = useGameStore((s) => s.settings);
  const updateSettings = useGameStore((s) => s.actions.updateSettings);
  const resetSettings = useGameStore((s) => s.actions.resetSettings);
  const previousScreen = useGameStore((s) => s.ui.previousScreen);
  const goto = useGameStore((s) => s.actions.goto);

  const back = () => {
    playSfx('back-cancel');
    goto(previousScreen === 'settings' ? 'menu' : previousScreen);
  };

  return (
    <div className="screen settings-screen">
      <header className="screen-header">
        <button type="button" className="btn btn-ghost" onClick={back}>
          返回
        </button>
        <h2 className="screen-title">設定</h2>
        <span className="header-spacer" />
      </header>

      <div className="settings-body">
        <section className="settings-group">
          <h3 className="settings-group-title">顯示與動態</h3>
          <label className="setting-row">
            <IconParticles size={18} />
            <span>慶祝粒子</span>
            <input
              type="checkbox"
              checked={settings.particles}
              onChange={(e) => updateSettings({ particles: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <IconReduceMotion size={18} />
            <span>減少動態</span>
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={(e) => updateSettings({ reduceMotion: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <IconReduceMotion size={18} />
            <span>減少搖晃</span>
            <input
              type="checkbox"
              checked={settings.reduceSway}
              onChange={(e) => updateSettings({ reduceSway: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <IconCheck size={18} />
            <span>色弱友善</span>
            <input
              type="checkbox"
              checked={settings.colorBlindFriendly}
              onChange={(e) => updateSettings({ colorBlindFriendly: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>對比強化</span>
            <select
              value={settings.contrast}
              onChange={(e) => updateSettings({ contrast: e.target.value as 'default' | 'high' })}
            >
              <option value="default">預設</option>
              <option value="high">高對比</option>
            </select>
          </label>
          <label className="setting-row">
            <span>字體大小</span>
            <select
              value={settings.fontScale}
              onChange={(e) => updateSettings({ fontScale: e.target.value as 'small' | 'medium' | 'large' })}
            >
              <option value="small">小</option>
              <option value="medium">中</option>
              <option value="large">大</option>
            </select>
          </label>
        </section>

        <section className="settings-group">
          <h3 className="settings-group-title">音訊</h3>
          <label className="setting-row">
            {settings.sfxMute ? <IconMute size={18} /> : <IconSound size={18} />}
            <span>音效靜音</span>
            <input
              type="checkbox"
              checked={settings.sfxMute}
              onChange={(e) => updateSettings({ sfxMute: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <IconSound size={18} />
            <span>音效音量</span>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.sfxVolume}
              onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
            />
          </label>
          <label className="setting-row">
            {settings.musicMute ? <IconMute size={18} /> : <IconSound size={18} />}
            <span>音樂靜音</span>
            <input
              type="checkbox"
              checked={settings.musicMute}
              onChange={(e) => updateSettings({ musicMute: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <IconSound size={18} />
            <span>音樂音量</span>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.musicVolume}
              onChange={(e) => updateSettings({ musicVolume: Number(e.target.value) })}
            />
          </label>
        </section>

        <section className="settings-group">
          <h3 className="settings-group-title">遊玩</h3>
          <label className="setting-row">
            <IconTimer size={18} />
            <span>顯示計時</span>
            <input
              type="checkbox"
              checked={settings.showTimer}
              onChange={(e) => updateSettings({ showTimer: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <IconTimer size={18} />
            <span>計時挑戰</span>
            <input
              type="checkbox"
              checked={settings.timerChallenge}
              onChange={(e) => updateSettings({ timerChallenge: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>慣用手</span>
            <select
              value={settings.handedness}
              onChange={(e) => updateSettings({ handedness: e.target.value as 'right' | 'left' })}
            >
              <option value="right">右手</option>
              <option value="left">左手</option>
            </select>
          </label>
          <label className="setting-row">
            <span>吸附輔助</span>
            <select
              value={settings.snapAssist}
              onChange={(e) => updateSettings({ snapAssist: e.target.value as 'loose' | 'normal' | 'tight' })}
            >
              <option value="loose">寬鬆</option>
              <option value="normal">標準</option>
              <option value="tight">緊密</option>
            </select>
          </label>
          <label className="setting-row">
            <span>提示閒置秒數</span>
            <input
              type="number"
              min={10}
              max={180}
              step={10}
              value={settings.hintIdleSec}
              onChange={(e) => updateSettings({ hintIdleSec: Number(e.target.value) })}
            />
          </label>
        </section>

        <div className="settings-footer">
          <button
            type="button"
            className="btn"
            onClick={() => {
              playSfx('ui-click');
              resetSettings();
            }}
          >
            <IconUndo size={18} />
            還原預設
          </button>
        </div>
      </div>
    </div>
  );
}
