import * as THREE from 'three';
import { STUDY_PALETTE } from './palette';

/**
 * 過關慶祝粒子層（GDD 6.5）：低強度暖色光點，由物件位置上浮散開，
 * 約 600ms ease-out 上浮。粒子為 `THREE.Sprite` billboard，永遠面向相機，
 * 避免平面側角縮成線；共享一份 SpriteMaterial，單次慶祝 24–40 顆；
 * `enabled=false` 時不生成任何粒子。關卡切換時隨場景一併 dispose。
 */

export const PARTICLE = {
  /** 單次慶祝粒子數下限（GDD 13.5 效能預算內） */
  minCount: 24,
  /** 單次慶祝粒子數上限（GDD 13.5 效能預算內） */
  maxCount: 40,
  /** 單顆壽命（秒，GDD 6.5 600ms；區間 0.5–0.7s） */
  lifetime: 0.6,
  /** 上浮速度上限（公尺／秒） */
  riseSpeed: 0.35,
  /** 水平散開速度上限（公尺／秒） */
  drift: 0.08,
  /** 粒子初始邊長（公尺，Sprite 縮放基準） */
  size: 0.02,
  /** 暖色光點顏色（GDD 6.5 過場轉暖） */
  color: STUDY_PALETTE.accent,
} as const;

type Particle = {
  sprite: THREE.Sprite;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
};

export type ParticleSpawnOpts = {
  /** 本次慶祝顆數；省略時取 minCount */
  count?: number;
  /** 無障礙／設定旗標：false 時不生成粒子 */
  enabled?: boolean;
};

export class ParticleLayer {
  private scene: THREE.Scene | null;
  private readonly group = new THREE.Group();
  private readonly mat: THREE.SpriteMaterial;
  private particles: Particle[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    // 共享一份 SpriteMaterial：billboard 樣式、透明度與顏色全層一致
    this.mat = new THREE.SpriteMaterial({
      color: new THREE.Color(PARTICLE.color),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    scene.add(this.group);
  }

  /** 由一組物件原點生成慶祝粒子；enabled=false 或無原點時不生成 */
  spawn(origins: Array<{ x: number; y: number; z: number }>, opts: ParticleSpawnOpts = {}): void {
    const enabled = opts.enabled ?? true;
    if (!enabled || origins.length === 0) return;
    const total = Math.min(
      PARTICLE.maxCount,
      Math.max(PARTICLE.minCount, opts.count ?? PARTICLE.minCount),
    );
    const per = Math.max(1, Math.ceil(total / origins.length));
    origins.forEach((origin) => {
      for (let i = 0; i < per; i += 1) {
        if (this.particles.length >= PARTICLE.maxCount) return;
        const sprite = new THREE.Sprite(this.mat);
        sprite.position.set(origin.x, origin.y, origin.z);
        sprite.scale.setScalar(PARTICLE.size);
        const angle = Math.random() * Math.PI * 2;
        const speed = PARTICLE.drift * (0.3 + Math.random() * 0.7);
        const velocity = new THREE.Vector3(
          Math.cos(angle) * speed,
          PARTICLE.riseSpeed * (0.6 + Math.random() * 0.4),
          Math.sin(angle) * speed,
        );
        this.group.add(sprite);
        this.particles.push({ sprite, velocity, life: 0, maxLife: PARTICLE.lifetime });
      }
    });
  }

  /** 逐幀推進粒子：ease-out 上浮、水平散開、臨壽命收縮；過期移除 */
  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.life += dt;
      const t = p.life / p.maxLife;
      if (t >= 1) {
        this.group.remove(p.sprite);
        this.particles.splice(i, 1);
        continue;
      }
      const rise = 1 - Math.pow(1 - t, 3);
      p.sprite.position.x += p.velocity.x * dt;
      p.sprite.position.y += p.velocity.y * rise * dt;
      p.sprite.position.z += p.velocity.z * dt;
      p.sprite.scale.setScalar(PARTICLE.size * (1 - t * 0.6));
    }
  }

  /** 現存粒子數（觀測用） */
  get activeCount(): number {
    return this.particles.length;
  }

  /** 釋放群組與共享材質，並從場景移除；重複呼叫不拋錯 */
  dispose(): void {
    this.scene?.remove(this.group);
    this.particles = [];
    this.mat.dispose();
    this.scene = null;
  }
}
