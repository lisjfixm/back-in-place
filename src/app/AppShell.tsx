import { useEffect } from 'react';
import { useGameStore } from '../state/useGameStore';
import { SaveStore } from '../modules/SaveStore';
import { getLevel } from '../data/registry';
import { audioBus, startAmbient } from '../audio/audioBus';
import MainMenu from './screens/MainMenu';
import PackMenu from './screens/PackMenu';
import LevelSelect from './screens/LevelSelect';
import LevelPreview from './screens/LevelPreview';
import GameStage from '../components/GameStage';
import SettingsPanel from '../components/SettingsPanel';
import { IconAlbum, IconBack } from '../components/icons';
import '../styles.css';

/**
 * 應用外層殼：依 ui.screen 路由各畫面；啟動時還原存檔，設定與進度變更即時持久化。
 * 首次互動解鎖 AudioContext；音訊音量與靜音路由隨設定同步。
 */
export default function AppShell() {
  const hydrate = useGameStore((s) => s.actions.hydrate);
  const persist = useGameStore((s) => s.actions.persist);
  const settings = useGameStore((s) => s.settings);
  const draft = useGameStore((s) => s.draft);
  const progress = useGameStore((s) => s.progress);
  const collection = useGameStore((s) => s.collection);
  const stats = useGameStore((s) => s.stats);
  const screen = useGameStore((s) => s.ui.screen);

  useEffect(() => {
    const saved = SaveStore.load();
    hydrate(saved);
    if (saved.draft.levelId) {
      const level = getLevel(saved.draft.levelId);
      if (level) useGameStore.getState().actions.loadLevel(level);
    }
    const unlock = () => {
      audioBus.unlock();
      startAmbient();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 設定 → 音訊路由
  useEffect(() => {
    audioBus.setSfxVolume(settings.sfxVolume / 100);
    audioBus.setMusicVolume(settings.musicVolume / 100);
    audioBus.setSfxMuted(settings.sfxMute);
    audioBus.setMusicMuted(settings.musicMute);
  }, [settings]);

  // 持久化切片
  useEffect(() => {
    persist();
  }, [settings, draft, progress, collection, stats, persist]);

  return (
    <div className={`app-shell${settings.reduceMotion ? ' reduce-motion' : ''}`}>
      {screen === 'menu' && <MainMenu />}
      {screen === 'packs' && <PackMenu />}
      {screen === 'levels' && <LevelSelect />}
      {screen === 'preview' && <LevelPreview />}
      {screen === 'play' && <GameStage />}
      {screen === 'settings' && <SettingsPanel />}
      {screen === 'album' && (
        <div className="screen">
          <header className="screen-header">
            <button type="button" className="btn btn-ghost" onClick={() => useGameStore.getState().actions.goto('menu')}>
              <IconBack size={18} />
              返回
            </button>
            <h2 className="screen-title">
              <IconAlbum size={20} style={{ verticalAlign: 'middle' }} />
              相簿
            </h2>
          </header>
          <p className="screen-note">收藏與快照相簿於後續輪次開放。</p>
        </div>
      )}
    </div>
  );
}
