import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../state/useGameStore';
import { SceneRenderer } from '../modules/SceneRenderer';
import { InputController } from '../modules/InputController';
import { DragController, type DragSnapshot } from '../modules/DragController';
import { LockController } from '../modules/LockController';
import { ReferenceViewer } from '../modules/ReferenceViewer';
import { HintSystem, type HintStage } from '../modules/HintSystem';
import { resolvePreviewSlot } from '../modules/SnapResolver';
import { triggerHaptic } from '../utils/haptic';
import { DRAG_LIFT } from '../utils/constants';
import type { Level } from '../types';
import { formatTime } from '../utils/format';
import { playSfx, audioBus } from '../audio/audioBus';
import ResultModal from './ResultModal';
import PauseModal from './PauseModal';
import {
  IconBack,
  IconCamera,
  IconClose,
  IconHint,
  IconPause,
  IconUndo,
} from './icons';

/**
 * 遊戲舞台：組合場景渲染、拾取輸入、拖拽判定、參考圖、提示與暫存欄（GDD 13.11 GameScene）。
 * headless 環境無 WebGL 時渲染器初始化失敗，畫面顯示友善提示，不視為程式碼錯誤。
 */

type ReferenceHud = {
  open: boolean;
  remaining: number | null;
  previewSecondsLeft: number | null;
  canOpen: boolean;
  mode: Level['reference']['mode'];
};

type SnapshotPair = { home: ImageData | null; current: ImageData | null };

export default function GameStage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sidebarRef = useRef<HTMLElement | null>(null);
  const rendererRef = useRef<SceneRenderer | null>(null);
  const inputRef = useRef<InputController | null>(null);
  const dragRef = useRef<DragController | null>(null);
  const lockRef = useRef<LockController | null>(null);
  const viewerRef = useRef<ReferenceViewer | null>(null);
  const hintRef = useRef<HintSystem | null>(null);
  const levelRef = useRef<Level | null>(null);
  /** 上一幀預覽候選槽，避免重複觸發預覽音效與高亮 */
  const lastPreviewSlotRef = useRef<string | null>(null);

  const [webglReady, setWebglReady] = useState(true);
  const [referenceHud, setReferenceHud] = useState<ReferenceHud | null>(null);
  const [hintRemaining, setHintRemaining] = useState(0);
  const [pairSnapshots, setPairSnapshots] = useState<SnapshotPair>({ home: null, current: null });
  const [warmFlash, setWarmFlash] = useState(false);

  const actions = useGameStore((s) => s.actions);
  const runtimeItems = useGameStore((s) => s.scene.runtimeItems);
  const level = useGameStore((s) => s.scene.levelRef);
  const settings = useGameStore((s) => s.settings);
  const hoverId = useGameStore((s) => s.scene.hoverId);
  const dragId = useGameStore((s) => s.scene.dragId);
  const selectedId = useGameStore((s) => s.scene.selectedId);
  const hintTargetId = useGameStore((s) => s.scene.hintTargetId);
  const hintReveal = useGameStore((s) => s.scene.hintReveal);
  const canUndo = useGameStore((s) => s.actions.canUndo);
  const result = useGameStore((s) => s.ui.result);

  useEffect(() => {
    if (!level) return;
    levelRef.current = level;
    actions.loadLevel(level);

    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new SceneRenderer(canvas);
    const ready = renderer.init(level);
    rendererRef.current = renderer;
    setWebglReady(ready);
    if (!ready) return;

    const input = new InputController(renderer.cameraRef, canvas, DRAG_LIFT);
    const lock = new LockController();
    lock.configure(level);
    const viewer = new ReferenceViewer(level.reference);
    const hints = new HintSystem(level.hint);
    const drag = new DragController({
      beginDrag: actions.beginDrag,
      moveDrag: actions.moveDrag,
      endDrag: actions.endDrag,
      rotateItem: actions.rotateItem,
      flipItem: actions.flipItem,
    });

    inputRef.current = input;
    lockRef.current = lock;
    viewerRef.current = viewer;
    hintRef.current = hints;
    dragRef.current = drag;

    setReferenceHud({
      open: false,
      remaining: viewer.getState().remaining,
      previewSecondsLeft: viewer.getState().previewSecondsLeft,
      canOpen: viewer.canOpen(),
      mode: level.reference.mode,
    });
    setHintRemaining(hints.remaining);

    const world = new THREE.Vector3();

    const clearPreview = () => {
      lastPreviewSlotRef.current = null;
      renderer.setSnapPreview(null, null);
    };

    const refreshReference = () => {
      const st = viewer.getState();
      setReferenceHud({
        open: st.open,
        remaining: st.remaining,
        previewSecondsLeft: st.previewSecondsLeft,
        canOpen: viewer.canOpen(),
        mode: level.reference.mode,
      });
    };

    const onPointerDown = (event: PointerEvent) => {
      audioBus.unlock();
      actions.touchIdle();
      const sample = input.sample(event);
      const hit = input.pick(renderer.pickTargets, sample);
      if (!hit) return;
      const itemId = hit.object.userData.itemId as string | undefined;
      if (!itemId) return;
      const state = useGameStore.getState().scene.runtimeItems.find((it) => it.id === itemId);
      if (!state || state.locked) return;
      playSfx('ui-hover');
      actions.pushHistory();
      const snapshotState: DragSnapshot = { itemId, state: { ...state.state }, locked: state.locked, inSidebar: state.inSidebar };
      drag.press(itemId, snapshotState, sample.clientX, sample.clientY);
    };

    const onPointerMove = (event: PointerEvent) => {
      // 閒置時做 hover 拾取（僅可互動、未上鎖件）；拖拽中維持平面跟隨
      if (drag.currentPhase === 'idle') {
        const sample = input.sample(event);
        const hit = input.pick(renderer.pickTargets, sample);
        let nextHover: string | null = null;
        if (hit) {
          const id = hit.object.userData.itemId as string | undefined;
          const rt = id ? useGameStore.getState().scene.runtimeItems.find((r) => r.id === id) : undefined;
          const def = id ? levelRef.current?.items.find((it) => it.id === id) : undefined;
          if (id && def?.interactable && rt && !rt.locked && !rt.inSidebar) nextHover = id;
        }
        actions.setHover(nextHover);
        return;
      }
      const sample = input.sample(event);
      if (!input.intersectDragPlane(sample, world)) return;
      const pending = drag.pendingItemId;
      if (!pending) return;
      const accepted = drag.move(pending, { x: world.x, y: world.y, z: world.z }, sample.clientX, sample.clientY);
      if (!accepted) return;

      // 吸附預覽：依落點選唯一候選槽，進入／離開熱區才更新高亮與音效
      const def = levelRef.current?.items.find((it) => it.id === pending);
      if (!def) return;
      const result = resolvePreviewSlot(def, world, level.slots, level.validation.tolerance.position);
      const slotId = result.slot?.id ?? null;
      if (slotId !== lastPreviewSlotRef.current) {
        lastPreviewSlotRef.current = slotId;
        renderer.setSnapPreview(slotId, pending);
        if (slotId) playSfx('snap-preview');
      }
    };

    const onPointerLeave = () => {
      actions.setHover(null);
    };

    const onPointerUp = (event: PointerEvent) => {
      const snapshotState = drag.release();
      if (!snapshotState) return;
      const def = levelRef.current?.items.find((it) => it.id === snapshotState.itemId);
      if (!def) return;

      // 釋放於暫存欄區域：擱置到暫存欄（雙向路徑）
      const sidebar = sidebarRef.current;
      if (sidebar) {
        const r = sidebar.getBoundingClientRect();
        const overSidebar =
          event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
        if (overSidebar) {
          if (actions.putToSidebar(snapshotState.itemId)) playSfx('sidebar-load');
          clearPreview();
          return;
        }
      }

      const outcome = lock.drop(def, snapshotState.state.position);
      if (outcome.locked) {
        actions.lockItem(snapshotState.itemId, outcome.slotId);
        actions.recordPlacement();
        actions.clearWrongStreak();
        actions.touchIdle();
        playSfx('lock-success');
        triggerHaptic('lock', { vibration: useGameStore.getState().settings.vibration });
        clearPreview();
        checkSolved();
      } else {
        actions.restoreItem(snapshotState.itemId, snapshotState.state);
        actions.markMiss();
        playSfx('error-bounce');
        audioBus.duckMusic();
        triggerHaptic('error', { vibration: useGameStore.getState().settings.vibration });
        // 彈回獨立軌道：180ms ease-in-out 回到拖拽前座標，疊短暫紅邊與小震動
        renderer.playBounce(snapshotState.itemId, {
          position: snapshotState.state.position,
          rotation: snapshotState.state.rotation,
        });
        clearPreview();
      }
    };

    const checkSolved = () => {
      const def = levelRef.current;
      if (!def) return;
      const interactable = def.items.filter((it) => it.interactable);
      const locked = useGameStore.getState().scene.runtimeItems.filter((it) => it.locked).length;
      if (locked >= interactable.length) {
        triggerHaptic('clear', { vibration: useGameStore.getState().settings.vibration });
        const origins = useGameStore
          .getState()
          .scene.runtimeItems.filter((it) => it.locked)
          .map((it) => ({ x: it.state.position.x, y: it.state.position.y, z: it.state.position.z }));
        renderer.celebrate(origins, useGameStore.getState().settings.particles);
        setWarmFlash(true);
        window.setTimeout(() => setWarmFlash(false), 500);
        window.setTimeout(() => actions.completeLevel(), 350);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      audioBus.unlock();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (actions.undo()) playSfx('undo');
      }
    };

    const onResize = () => renderer.resize(canvas.clientWidth, canvas.clientHeight);
    onResize();
    window.addEventListener('resize', onResize);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('keydown', onKeyDown);

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const delta = Math.min(0.25, (now - last) / 1000);
      last = now;
      if (!useGameStore.getState().ui.paused && useGameStore.getState().scene.phase !== 'solved') {
        actions.tick(delta);
        viewer.tick(delta);
        refreshReference();

        // 雙軌自動提示：連續答錯或閒置達門檻，推進到下一階段
        const st = useGameStore.getState().scene;
        const hintSys = hintRef.current;
        if (hintSys && !st.hintTargetId) {
          const idleSec = (Date.now() - st.idleSince) / 1000;
          const trigger = hintSys.evaluateTrigger(st.wrongStreak, idleSec);
          if (trigger) {
            const target = level.items.find(
              (it) => it.interactable && !st.runtimeItems.find((r) => r.id === it.id)?.locked,
            );
            actions.addHint(target?.id ?? null, trigger.stage);
            playSfx(trigger.stage === 'thumbnail' ? 'hint-thumbnail' : 'hint-outline');
          }
        }
      }
      renderer.update(delta);
      renderer.render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      drag.cancel();
      renderer.dispose();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  // 場景物件同步：執行期狀態與互動旗標交由渲染器補間器（GDD 6.5）
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer || !renderer.isReady) return;
    renderer.syncRuntime(
      runtimeItems,
      { hoverId, dragId, selectedId, hintTargetId, hintReveal },
      settings.reduceMotion,
    );
  }, [runtimeItems, hoverId, dragId, selectedId, hintTargetId, hintReveal, settings.reduceMotion]);

  // 參考圖開啟時同時擷取 home 整齊快照與當前狀態快照做對照
  useEffect(() => {
    if (!referenceHud?.open) {
      setPairSnapshots({ home: null, current: null });
      return;
    }
    const renderer = rendererRef.current;
    const home = renderer?.captureHome() ?? null;
    const current = renderer?.captureCurrent() ?? null;
    setPairSnapshots({ home, current });
  }, [referenceHud?.open]);

  const toggleReference = () => {
    const viewer = viewerRef.current;
    if (!viewer || !level) return;
    if (viewer.getState().open) {
      viewer.close();
      actions.setReferenceOpen(false);
      actions.noteReferenceView();
      playSfx('back-cancel');
    } else if (viewer.open()) {
      actions.setReferenceOpen(true);
      playSfx('ui-click');
    } else {
      playSfx('disabled-press');
    }
  };

  const requestHint = () => {
    const hints = hintRef.current;
    if (!hints || !level) return;
    const trigger = hints.requestHint();
    if (!trigger) {
      playSfx('disabled-press');
      return;
    }
    const target = level.items.find((it) => it.interactable && !useGameStore.getState().scene.runtimeItems.find((r) => r.id === it.id)?.locked);
    actions.addHint(target?.id ?? null, stageToStore(trigger.stage));
    setHintRemaining(hints.remaining);
    playSfx(trigger.stage === 'thumbnail' ? 'hint-thumbnail' : 'hint-outline');
  };

  const undo = () => {
    if (actions.undo()) playSfx('undo');
  };

  const elapsed = useGameStore((s) => s.scene.elapsedSec);
  const misses = useGameStore((s) => s.scene.misses);
  const refViews = useGameStore((s) => s.scene.refViews);
  const hints = useGameStore((s) => s.scene.hints);
  const sidebarItems = runtimeItems.filter((it) => it.inSidebar);

  if (!level) return null;

  const referenceButtonLabel = () => {
    if (!referenceHud) return '參考圖';
    if (referenceHud.mode === 'limited-count' && referenceHud.remaining !== null) return `參考圖（剩 ${referenceHud.remaining}）`;
    if (referenceHud.mode === 'preview-only' && referenceHud.previewSecondsLeft !== null) {
      return `參考圖（${Math.ceil(referenceHud.previewSecondsLeft)}s）`;
    }
    return '參考圖';
  };

  return (
    <div className="game-stage">
      <canvas ref={canvasRef} className="game-canvas" />
      {!webglReady && <div className="stage-fallback">目前環境不支援 WebGL，本輪以離線校驗與邏輯測試驗證。</div>}

      {warmFlash && <div className="warm-transition" aria-hidden="true" />}

      <div className="stage-hud">
        <div className="hud-left">
          <button type="button" className="hud-btn" onClick={() => { playSfx('back-cancel'); actions.goto('levels'); }}>
            <IconBack size={18} />
            返回
          </button>
          <button
            type="button"
            className="hud-btn"
            disabled={!canUndo()}
            onClick={undo}
            aria-label="撤回上一步"
          >
            <IconUndo size={18} />
            撤回
          </button>
          {referenceHud && referenceHud.mode !== 'none' && (
            <button
              type="button"
              className="hud-btn"
              tabIndex={referenceHud.canOpen ? 0 : -1}
              disabled={!referenceHud.canOpen}
              onClick={toggleReference}
            >
              <IconCamera size={18} />
              {referenceButtonLabel()}
            </button>
          )}
          <button type="button" className="hud-btn" disabled={hintRemaining <= 0} onClick={requestHint}>
            <IconHint size={18} />
            提示（{hintRemaining}）
          </button>
        </div>
        <div className="hud-center">
          <div className="hud-title">{level.title.zh}</div>
          {settings.showTimer && <div className="hud-timer">{formatTime(elapsed)}</div>}
        </div>
        <div className="hud-right">
          <span className="hud-counter">誤觸 {misses}</span>
          <span className="hud-counter">參考 {refViews}</span>
          <span className="hud-counter">提示 {hints}</span>
          <button type="button" className="hud-btn" onClick={() => actions.setPaused(true)}>
            <IconPause size={18} />
            暫停
          </button>
        </div>
      </div>

      {referenceHud?.open && (
        <div className="reference-overlay">
          <div className="reference-panel">
            <div className="reference-panel-title">整齊參考對照</div>
            <div className="reference-pair">
              <div className="reference-pair-item">
                <div className="reference-pair-label">整齊參考</div>
                {pairSnapshots.home ? (
                  <ReferenceSnapshotCanvas image={pairSnapshots.home} />
                ) : (
                  <div className="reference-placeholder">參考快照占位；實機 WebGL 環境顯示離屏渲染結果。</div>
                )}
              </div>
              <div className="reference-pair-item">
                <div className="reference-pair-label">目前狀態</div>
                {pairSnapshots.current ? (
                  <ReferenceSnapshotCanvas image={pairSnapshots.current} />
                ) : (
                  <div className="reference-placeholder">目前快照占位；實機 WebGL 環境顯示離屏渲染結果。</div>
                )}
              </div>
            </div>
            <button type="button" className="btn" onClick={toggleReference}>
              <IconClose size={18} />
              關閉參考
            </button>
          </div>
        </div>
      )}

      <aside className="sidebar" ref={sidebarRef}>
        <div className="sidebar-title">暫存欄</div>
        <div className="sidebar-slots">
          {sidebarItems.length === 0 && <div className="sidebar-empty">暫無擱置物件</div>}
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="sidebar-item"
              onClick={() => {
                actions.takeFromSidebar(item.id);
                playSfx('sidebar-load');
              }}
            >
              {level.items.find((it) => it.id === item.id)?.name.zh ?? item.id}
            </button>
          ))}
        </div>
      </aside>

      <PauseModal />
      {result && <ResultModal />}
    </div>
  );
}

function stageToStore(stage: HintStage): 'glow' | 'outline' | 'thumbnail' {
  return stage;
}

function ReferenceSnapshotCanvas({ image }: { image: ImageData }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(image, 0, 0);
  }, [image]);
  return <canvas ref={ref} className="reference-canvas" />;
}
