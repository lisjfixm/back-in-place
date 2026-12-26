import { z } from 'zod';

/**
 * zod 雙層校驗：關卡資料載入前驗證必填欄位、型別、列舉值與座標邊界。
 * 這裡的 schema 與 src/types.ts 對應；型別由 types 匯出，Schema 負責執行期校驗。
 */

const vec3 = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

const box3 = z.object({
  w: z.number().positive(),
  d: z.number().positive(),
  h: z.number().positive(),
});

const euler = z.object({
  yaw: z.number(),
  pitch: z.number(),
  roll: z.number(),
});

export const assetRefSchema = z.object({
  kind: z.enum(['glb', 'procedural', 'texture']),
  id: z.string().min(1),
  path: z.string().optional(),
  meshId: z.string().optional(),
  color: z.string().optional(),
  variant: z.string().optional(),
});

const slotAcceptSchema = z.object({
  itemIds: z.array(z.string()).optional(),
  itemTags: z.array(z.string()).optional(),
  maxItems: z.number().int().positive().optional(),
});

export const slotSchema = z.object({
  id: z.string().min(1),
  position: vec3,
  normal: vec3,
  accept: slotAcceptSchema,
  snapRadius: z.number().nonnegative(),
  snapOffset: vec3.optional(),
  slotType: z.enum(['shelf', 'drawer', 'rack', 'tray', 'surface', 'hook', 'bin', 'layer', 'display']).optional(),
  locked: z.boolean().optional(),
});

const itemStateSchema = z.object({
  containerId: z.string().optional(),
  slotId: z.string().optional(),
  position: vec3,
  rotation: euler,
  layer: z.number().int().optional(),
  flip: z.boolean().optional(),
  state: z.string().optional(),
});

/** 狀態件動畫參數覆寫（可選；缺省沿用程式內預設） */
const itemAnimSchema = z.object({
  drawerOut: z.number().nonnegative().optional(),
  lidOpen: z.number().min(-2.4).max(0).optional(),
  curtainOpenX: z.number().optional(),
  duration: z.number().min(0.12).max(0.18).optional(),
  damping: z.number().min(0).max(1).optional(),
});

const distractorSchema = z.object({
  isDistractor: z.boolean(),
  kind: z.enum(['nearMatch', 'intruder', 'fixed']).optional(),
  reason: z.string().optional(),
});

const pairRefSchema = z.object({
  pairId: z.string().min(1),
  role: z.enum(['left', 'right', 'host', 'accessory']),
});

const groupRefSchema = z.object({
  groupId: z.string().min(1),
  role: z.enum(['lead', 'member']),
});

const mechanismSchema = z.enum([
  'drag', 'rotate', 'flip', 'state', 'fine-tune', 'sort',
  'swap', 'classify', 'pair', 'stack', 'layer', 'cable',
  'align', 'attach', 'hang', 'clearOut',
]);

export const itemSchema = z.object({
  id: z.string().min(1),
  name: z.object({ zh: z.string().min(1), en: z.string().min(1) }),
  category: z.string().min(1),
  subcategory: z.string().optional(),
  asset: assetRefSchema,
  tags: z.array(z.string()),
  mechanism: z.array(mechanismSchema),
  home: itemStateSchema,
  scrambled: itemStateSchema,
  pair: pairRefSchema.optional(),
  group: groupRefSchema.optional(),
  sortKey: z.union([z.number(), z.string()]).optional(),
  rotatable: z.boolean(),
  rotationSnap: z.number().optional(),
  rotationAxis: z.enum(['yaw', 'pitch', 'roll']).optional(),
  flippable: z.boolean(),
  stateful: z.boolean(),
  states: z.array(z.string()).optional(),
  distractor: distractorSchema.optional(),
  interactable: z.boolean(),
  scale: z.number().positive().optional(),
  size: z.object({ tier: z.enum(['S', 'M', 'L']), footprint: box3 }).optional(),
  material: z.string().optional(),
  color: z.string().optional(),
  zone: z.string().optional(),
  icon: z.string().min(1).optional(),
  stackable: z.boolean().optional(),
  stackOrder: z.number().optional(),
  hangable: z.boolean().optional(),
  foldable: z.boolean().optional(),
  cable: z.boolean().optional(),
  visual: z.object({ source: z.string(), asset: z.string(), palette: z.array(z.string()), meshId: z.string() }).optional(),
  validation: z.object({ snapRadius: z.number(), angleTol: z.number(), slotStrict: z.boolean() }).optional(),
  anim: itemAnimSchema.optional(),
  source: z.string().optional(),
});

const referenceSchema = z.object({
  mode: z.enum(['unlimited', 'preview-only', 'limited-count', 'none']),
  previewSeconds: z.number().positive().optional(),
  maxViews: z.number().int().positive().optional(),
  snapshotAsset: z.string().optional(),
});

const hintSchema = z.object({
  freeHints: z.number().int().nonnegative(),
  levels: z.array(z.object({
    wrongStreak: z.number().int().optional(),
    idleSeconds: z.number().int().optional(),
    reveal: z.enum(['shake', 'glow', 'slot-outline', 'local-snapshot']),
  })),
});

const starCriteriaSchema = z.object({
  oneStar: z.object({ condition: z.literal('complete') }),
  twoStar: z.object({ maxWrong: z.number().int().nonnegative(), maxHints: z.number().int().nonnegative() }),
  threeStar: z.object({
    maxWrong: z.number().int().nonnegative(),
    maxHints: z.number().int().nonnegative(),
    maxReferenceViews: z.number().int().nonnegative().optional(),
    parSeconds: z.number().positive(),
  }),
  memory: z.object({ zeroHints: z.boolean(), skipReferenceViewGate: z.boolean() }).optional(),
});

const validationSchema = z.object({
  mode: z.enum(['per-item', 'slot-group', 'order', 'pair-match']),
  tolerance: z.object({
    position: z.number().nonnegative(),
    rotation: z.number().nonnegative(),
    flip: z.boolean().optional(),
    state: z.boolean().optional(),
  }),
});

const sortRuleSchema = z.object({
  attribute: z.enum(['color', 'size', 'height']),
  order: z.enum(['asc', 'desc']),
});

export const levelSchema = z.object({
  id: z.string().min(1),
  packId: z.string().min(1),
  index: z.number().int().positive(),
  title: z.object({ zh: z.string().min(1), en: z.string().min(1) }),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  scene: z.object({
    room: z.object({ layout: z.string().min(1), bounds: box3 }),
    camera: z.object({
      position: vec3,
      target: vec3,
      fov: z.number().positive(),
      near: z.number().positive(),
      far: z.number().positive(),
      zoomRange: z.tuple([z.number().positive(), z.number().positive()]),
    }),
    lights: z.object({
      ambient: z.number().nonnegative(),
      directional: z.object({ position: vec3, intensity: z.number().nonnegative(), shadow: z.boolean() }),
      fill: z.object({ position: vec3, intensity: z.number().nonnegative() }).optional(),
      shadowMapSize: z.union([z.literal(1024), z.literal(512)]),
    }),
    background: assetRefSchema,
  }),
  slots: z.array(slotSchema),
  items: z.array(itemSchema),
  reference: referenceSchema,
  hint: hintSchema,
  stars: starCriteriaSchema,
  sortRule: sortRuleSchema.optional(),
  validation: validationSchema,
  meta: z.object({ author: z.string().min(1), note: z.string().optional() }),
  icon: z.string().min(1).optional(),
});

export const packSchema = z.object({
  id: z.string().min(1),
  title: z.object({ zh: z.string().min(1), en: z.string().min(1) }),
  description: z.object({ zh: z.string().min(1), en: z.string().min(1) }),
  introText: z.object({ zh: z.string().min(1), en: z.string().min(1) }),
  theme: z.object({
    palette: z.object({ background: z.string(), accent: z.string(), ink: z.string() }),
    background: assetRefSchema,
  }),
  levelIds: z.array(z.string().min(1)),
  art: z.string().min(1).optional(),
});

/** 校驗結果：成功回傳解析後的資料，失敗回傳錯誤訊息陣列 */
export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errors: string[] };

export function validateLevel(raw: unknown): ValidationResult<import('../types').Level> {
  const parsed = levelSchema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data as import('../types').Level };
  return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) };
}

export function validatePack(raw: unknown): ValidationResult<import('../types').Pack> {
  const parsed = packSchema.safeParse(raw);
  if (parsed.success) return { ok: true, data: parsed.data as import('../types').Pack };
  return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) };
}
