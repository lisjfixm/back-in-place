/**
 * 音訊路由（GDD 6.3／6.3.1／6.3.2／6.3.3）：全部音效即時合成，不載入外部音檔。
 * AudioContext 於首次使用者互動後解鎖；靜音僅把匯增益歸零，不釋放 Context。
 */

export type SfxEventId =
  | 'ui-click'
  | 'ui-hover'
  | 'drag-start'
  | 'drag-end'
  | 'snap-preview'
  | 'lock-success'
  | 'lock-stack'
  | 'error-bounce'
  | 'hint-outline'
  | 'hint-thumbnail'
  | 'undo'
  | 'sidebar-load'
  | 'sort-shift'
  | 'state-toggle'
  | 'pair-complete'
  | 'level-clear'
  | 'star-pop'
  | 'achievement-unlock'
  | 'pack-unlock'
  | 'collect-unlock'
  | 'disabled-press'
  | 'back-cancel';

type BusName = 'sfx-ui' | 'sfx-game' | 'sfx-hint' | 'music';

type NoteSpec = {
  freq: number;
  /** 相對啟動延遲（秒） */
  delay: number;
};

type EventSpec = {
  bus: BusName;
  wave: OscillatorType | 'noise';
  notes: NoteSpec[];
  duration: number;
  attack: number;
  release: number;
  peak: number;
  /** 低通濾波截止 Hz；錯誤音效 800，其餘預設 2000 */
  filterHz: number;
  noise?: boolean;
};

const BUS_DEFAULT_GAIN: Record<BusName, number> = {
  'sfx-ui': 0.9,
  'sfx-game': 1.0,
  'sfx-hint': 0.8,
  music: 0.5,
};

/** 同事件疊壓冷卻：80 ms 內第二次降 30%，第三次起靜音（GDD 6.3.2） */
const THROTTLE_MS = 80;
const THROTTLE_SECOND_SCALE = 0.7;

/** BGM 氛圍循環參數（GDD 6.4 書房氛圍，70 BPM） */
const AMBIENT_BPM = 70;
const AMBIENT_EIGHTH_SEC = 60 / AMBIENT_BPM / 2;
/** 鋪底和弦：C 大三和弦低把位（C3 E3 G3） */
const AMBIENT_PAD_FREQ = [130.81, 164.81, 196.0];
/** 分解和弦點綴：C5 E5 G5 E5 循環 */
const AMBIENT_ARP_FREQ = [523.25, 659.25, 783.99, 659.25];

const C5 = 523.25;
const E5 = 659.25;
const G5 = 783.99;
const C6 = 1046.5;

function n(freq: number, delay = 0): NoteSpec {
  return { freq, delay };
}

const EVENT_TABLE: Record<SfxEventId, EventSpec> = {
  'ui-click': {
    bus: 'sfx-ui', wave: 'triangle', notes: [n(660)], duration: 0.06, attack: 0.005, release: 0.05, peak: 0.35, filterHz: 2000,
  },
  'ui-hover': {
    bus: 'sfx-ui', wave: 'triangle', notes: [n(440), n(880, 0.01)], duration: 0.05, attack: 0.005, release: 0.04, peak: 0.18, filterHz: 2000,
  },
  'disabled-press': {
    bus: 'sfx-ui', wave: 'sawtooth', notes: [n(110)], duration: 0.05, attack: 0.01, release: 0.04, peak: 0.10, filterHz: 800,
  },
  'back-cancel': {
    bus: 'sfx-ui', wave: 'triangle', notes: [n(220), n(180, 0.05)], duration: 0.12, attack: 0.01, release: 0.10, peak: 0.22, filterHz: 2000,
  },
  'drag-start': {
    bus: 'sfx-game', wave: 'noise', notes: [], duration: 0.12, attack: 0.02, release: 0.10, peak: 0.12, filterHz: 2000, noise: true,
  },
  'drag-end': {
    bus: 'sfx-game', wave: 'triangle', notes: [n(196)], duration: 0.08, attack: 0.01, release: 0.06, peak: 0.15, filterHz: 2000,
  },
  'snap-preview': {
    bus: 'sfx-game', wave: 'sine', notes: [n(520), n(880, 0.04)], duration: 0.10, attack: 0.01, release: 0.03, peak: 0.22, filterHz: 2000,
  },
  'lock-success': {
    bus: 'sfx-game', wave: 'square', notes: [n(180), n(E5, 0.05), n(G5, 0.12)], duration: 0.24, attack: 0.005, release: 0.18, peak: 0.40, filterHz: 2000,
  },
  'lock-stack': {
    bus: 'sfx-game', wave: 'triangle', notes: [n(E5), n(G5, 0.06)], duration: 0.18, attack: 0.005, release: 0.15, peak: 0.36, filterHz: 2000,
  },
  'error-bounce': {
    bus: 'sfx-game', wave: 'sawtooth', notes: [n(140), n(90, 0.08)], duration: 0.18, attack: 0.01, release: 0.15, peak: 0.30, filterHz: 800,
  },
  'state-toggle': {
    bus: 'sfx-game', wave: 'square', notes: [n(160)], duration: 0.07, attack: 0.005, release: 0.06, peak: 0.24, filterHz: 2000,
  },
  'sort-shift': {
    bus: 'sfx-game', wave: 'triangle', notes: [n(392), n(440, 0.04)], duration: 0.10, attack: 0.005, release: 0.08, peak: 0.18, filterHz: 2000,
  },
  'pair-complete': {
    bus: 'sfx-game', wave: 'sine', notes: [n(392), n(588, 0.02)], duration: 0.20, attack: 0.02, release: 0.16, peak: 0.30, filterHz: 2000,
  },
  'sidebar-load': {
    bus: 'sfx-game', wave: 'triangle', notes: [n(392), n(523, 0.05)], duration: 0.10, attack: 0.01, release: 0.08, peak: 0.20, filterHz: 2000,
  },
  'hint-outline': {
    bus: 'sfx-hint', wave: 'sine', notes: [n(523), n(1046, 0.02)], duration: 0.35, attack: 0.02, release: 0.30, peak: 0.30, filterHz: 2000,
  },
  'hint-thumbnail': {
    bus: 'sfx-hint', wave: 'sine', notes: [n(587), n(1174, 0.03)], duration: 0.45, attack: 0.03, release: 0.38, peak: 0.32, filterHz: 2000,
  },
  undo: {
    bus: 'sfx-game', wave: 'triangle', notes: [n(G5), n(E5, 0.05), n(C5, 0.10)], duration: 0.15, attack: 0.01, release: 0.12, peak: 0.28, filterHz: 2000,
  },
  'level-clear': {
    bus: 'sfx-game', wave: 'triangle', notes: [n(C5), n(E5, 0.12), n(G5, 0.24), n(C6, 0.36)], duration: 0.80, attack: 0.02, release: 0.60, peak: 0.42, filterHz: 2000,
  },
  'star-pop': {
    bus: 'sfx-ui', wave: 'sine', notes: [n(1174)], duration: 0.15, attack: 0.005, release: 0.12, peak: 0.35, filterHz: 2000,
  },
  'achievement-unlock': {
    bus: 'sfx-ui', wave: 'triangle', notes: [n(659), n(988, 0.2)], duration: 0.50, attack: 0.02, release: 0.40, peak: 0.30, filterHz: 2000,
  },
  'pack-unlock': {
    bus: 'sfx-ui', wave: 'triangle', notes: [n(392), n(494, 0.15), n(587, 0.3), n(784, 0.45)], duration: 0.90, attack: 0.03, release: 0.70, peak: 0.35, filterHz: 2000,
  },
  'collect-unlock': {
    bus: 'sfx-ui', wave: 'noise', notes: [n(1046)], duration: 0.40, attack: 0.02, release: 0.30, peak: 0.28, filterHz: 2000, noise: true,
  },
};

const STAR_FREQ = [880, 1174, 1568];

export class AudioManager {
  private ctx: AudioContext | null = null;
  private buses = new Map<BusName, GainNode>();
  private master: GainNode | null = null;
  private sfxVolume = 0.7; // 0–1
  private musicVolume = 0.7;
  private sfxMuted = false;
  private musicMuted = false;
  private lastPlayAt = new Map<SfxEventId, { at: number; count: number }>();
  private ambientPad: { osc: OscillatorNode; gain: GainNode }[] = [];
  private ambientArpSource: AudioBufferSourceNode | null = null;
  private ambientArpFilter: BiquadFilterNode | null = null;
  private ambientArpGain: GainNode | null = null;
  private ambientStarted = false;
  private duckTimer: number | null = null;

  /** 首次互動時呼叫，解鎖 AudioContext；失敗保持靜音不彈錯 */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.buildBuses();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  private buildBuses(): void {
    if (!this.ctx) return;
    this.master = this.ctx.createGain();
    this.master.gain.value = 1;
    this.master.connect(this.ctx.destination);
    (Object.keys(BUS_DEFAULT_GAIN) as BusName[]).forEach((bus) => {
      const gain = this.ctx!.createGain();
      gain.gain.value = BUS_DEFAULT_GAIN[bus];
      gain.connect(this.master!);
      this.buses.set(bus, gain);
    });
    this.applyVolumeRouting();
  }

  setSfxVolume(volume01: number): void {
    this.sfxVolume = Math.min(1, Math.max(0, volume01));
    this.applyVolumeRouting();
  }

  setMusicVolume(volume01: number): void {
    this.musicVolume = Math.min(1, Math.max(0, volume01));
    this.applyVolumeRouting();
  }

  setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    this.applyVolumeRouting();
  }

  setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.applyVolumeRouting();
  }

  private applyVolumeRouting(): void {
    if (!this.ctx) return;
    const sfxGain = this.sfxMuted ? 0 : this.sfxVolume;
    const musicGain = this.musicMuted ? 0 : this.musicVolume;
    (['sfx-ui', 'sfx-game', 'sfx-hint'] as BusName[]).forEach((bus) => {
      const node = this.buses.get(bus);
      if (node) node.gain.value = BUS_DEFAULT_GAIN[bus] * sfxGain;
    });
    const music = this.buses.get('music');
    if (music) music.gain.value = BUS_DEFAULT_GAIN.music * musicGain;
  }

  /** 播放指定音效；starIndex 供 star-pop 選音高 */
  playSfx(id: SfxEventId, starIndex = 0): void {
    if (!this.ctx || !this.master) return;
    const spec = EVENT_TABLE[id];
    if (!spec) return;
    if (this.sfxMuted || this.sfxVolume <= 0) return;

    const throttle = this.checkThrottle(id);
    if (throttle === 'silent') return;
    const peakScale = throttle === 'second' ? THROTTLE_SECOND_SCALE : 1;

    const now = this.ctx.currentTime;
    const bus = this.buses.get(spec.bus);
    if (!bus) return;

    if (spec.noise) {
      this.playNoise(spec, bus, now, peakScale);
    } else {
      const notes = id === 'star-pop' ? [{ freq: STAR_FREQ[Math.min(starIndex, 2)], delay: 0 }] : spec.notes;
      notes.forEach((note) => this.playNote(spec, bus, now + note.delay, note.freq, peakScale));
    }
  }

  private checkThrottle(id: SfxEventId): 'first' | 'second' | 'silent' {
    const now = Date.now();
    const last = this.lastPlayAt.get(id);
    if (!last || now - last.at > THROTTLE_MS) {
      this.lastPlayAt.set(id, { at: now, count: 1 });
      return 'first';
    }
    last.count += 1;
    return last.count === 2 ? 'second' : 'silent';
  }

  private playNote(spec: EventSpec, bus: GainNode, startAt: number, freq: number, peakScale: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = spec.wave as OscillatorType;
    osc.frequency.setValueAtTime(freq, startAt);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = spec.filterHz;

    const gain = this.ctx.createGain();
    const peak = spec.peak * peakScale;
    gain.gain.setValueAtTime(0, startAt);
    gain.gain.linearRampToValueAtTime(peak, startAt + spec.attack);
    gain.gain.setValueAtTime(peak, startAt + Math.max(spec.attack, spec.duration - spec.release));
    gain.gain.linearRampToValueAtTime(0, startAt + spec.duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(startAt);
    osc.stop(startAt + spec.duration + spec.release);
    osc.onended = () => {
      osc.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  private playNoise(spec: EventSpec, bus: GainNode, now: number, peakScale: number): void {
    if (!this.ctx) return;
    const length = Math.floor(this.ctx.sampleRate * spec.duration);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = spec.filterHz;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(spec.peak * peakScale, now + spec.attack);
    gain.gain.linearRampToValueAtTime(0, now + spec.duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    source.start(now);
    source.stop(now + spec.duration);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
  }

  /** Ducking：錯誤／成就期間 music 匯降至 0.2，0.6 s 後回升（GDD 6.3.2） */
  duckMusic(): void {
    const music = this.buses.get('music');
    if (!this.ctx || !music) return;
    const now = this.ctx.currentTime;
    music.gain.cancelScheduledValues(now);
    music.gain.setTargetAtTime(BUS_DEFAULT_GAIN.music * 0.2, now, 0.05);
    if (this.duckTimer !== null) window.clearTimeout(this.duckTimer);
    this.duckTimer = window.setTimeout(() => {
      if (!this.ctx) return;
      music.gain.setTargetAtTime(BUS_DEFAULT_GAIN.music * this.musicVolume, this.ctx.currentTime, 0.1);
      this.duckTimer = null;
    }, 600);
  }

  /**
   * 把一小段分解和弦離線渲染進 AudioBuffer。
   * 節奏取決於 buffer 取樣長度（70 BPM 八分音符 × 4 音），循環時無計時器漂移。
   */
  private buildAmbientArpBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    const sampleRate = this.ctx.sampleRate;
    const cycleSec = AMBIENT_EIGHTH_SEC * AMBIENT_ARP_FREQ.length;
    const length = Math.max(1, Math.floor(sampleRate * cycleSec));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    const attackSec = 0.02;
    const decaySec = 0.35;
    const peak = 0.1;
    AMBIENT_ARP_FREQ.forEach((freq, i) => {
      const startSample = Math.floor(i * AMBIENT_EIGHTH_SEC * sampleRate);
      for (let s = startSample; s < length; s += 1) {
        const t = (s - startSample) / sampleRate;
        let env: number;
        if (t < attackSec) {
          env = peak * (t / attackSec);
        } else if (t < decaySec) {
          env = peak * (1 - (t - attackSec) / (decaySec - attackSec));
        } else {
          break;
        }
        const phase = 2 * Math.PI * freq * t;
        // 三角波近似，貼近原 pluck 音色
        const tri = (2 / Math.PI) * Math.asin(Math.sin(phase));
        data[s] += tri * env;
      }
    });
    return buffer;
  }

  /** BGM 氛圍循環：鋪底長音和弦＋分解和弦點綴，音量明顯低於 SFX，走 music 匯 */
  startMusicAmbient(): void {
    if (!this.ctx || this.ambientStarted) return;
    const music = this.buses.get('music');
    if (!music) return;
    this.ambientStarted = true;
    const ctx = this.ctx;

    // 第一層：鋪底長音和弦（持續振盪，音量壓低）
    AMBIENT_PAD_FREQ.forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      osc.connect(gain);
      gain.connect(music);
      osc.start();
      this.ambientPad.push({ osc, gain });
    });

    // 第二層：分解和弦點綴；預先渲染成緩衝循環播放，不用 setInterval 排程，避免節拍漂移
    const arpBuffer = this.buildAmbientArpBuffer();
    if (arpBuffer) {
      const source = ctx.createBufferSource();
      source.buffer = arpBuffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      const gain = ctx.createGain();
      gain.gain.value = 1;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(music);
      source.start();
      this.ambientArpSource = source;
      this.ambientArpFilter = filter;
      this.ambientArpGain = gain;
    }
  }

  stopMusicAmbient(): void {
    if (this.ambientArpSource) {
      try {
        this.ambientArpSource.stop();
      } catch {
        // 已停止的循環節點忽略
      }
      this.ambientArpSource.disconnect();
      this.ambientArpSource.buffer = null;
    }
    this.ambientArpFilter?.disconnect();
    this.ambientArpGain?.disconnect();
    this.ambientArpSource = null;
    this.ambientArpFilter = null;
    this.ambientArpGain = null;

    this.ambientPad.forEach(({ osc, gain }) => {
      try {
        osc.stop();
      } catch {
        // 已停止的振盪器忽略
      }
      osc.disconnect();
      gain.disconnect();
    });
    this.ambientPad = [];
    this.ambientStarted = false;
  }

  /** 相容舊方法名：內部轉接至氛圍循環 */
  startMusicPlaceholder(): void {
    this.startMusicAmbient();
  }

  /** 相容舊方法名：內部轉接至氛圍循環 */
  stopMusicPlaceholder(): void {
    this.stopMusicAmbient();
  }

  dispose(): void {
    this.stopMusicAmbient();
    if (this.duckTimer !== null) window.clearTimeout(this.duckTimer);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.buses.clear();
    this.master = null;
    this.lastPlayAt.clear();
  }
}
