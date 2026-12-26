/**
 * 《物歸原位》領域型別定義（對齊 GDD 12.2）。
 * 座標系統：Y-up、單位公尺；角度單位度。資料層先保留 en 鍵值供後續本地化。
 */

// ---------------------------------------------------------------------------
// 基礎幾何
// ---------------------------------------------------------------------------

/** 三維向量（世界座標，公尺） */
export type Vec3 = { x: number; y: number; z: number };

/** 邊界盒尺寸：寬 w、深 d、高 h，公尺 */
export type Box3 = { w: number; d: number; h: number };

/** 歐拉角：yaw（繞 Y）、pitch（繞 X）、roll（繞 Z），單位度 */
export type Euler = { yaw: number; pitch: number; roll: number };

/** 旋轉判定軸向；缺省 yaw */
export type RotationAxis = 'yaw' | 'pitch' | 'roll';

// ---------------------------------------------------------------------------
// 機制與分類列舉
// ---------------------------------------------------------------------------

/** 機制類型；後綴 v1.1+／v1.2 者本輪題庫不得使用 */
export type MechanismType =
  | 'drag'
  | 'rotate'
  | 'flip'
  | 'state'
  | 'fine-tune'
  | 'sort'
  | 'swap'
  | 'classify'
  | 'pair'
  | 'stack'
  | 'layer'
  | 'cable'
  | 'align'
  | 'attach'
  | 'hang'
  | 'clearOut';

/** v1.0 可用機制清單（Schema 與驗證表以此核對） */
export const V1_MECHANISMS: readonly MechanismType[] = [
  'drag',
  'rotate',
  'flip',
  'state',
  'fine-tune',
  'sort',
];

export type SizeTier = 'S' | 'M' | 'L';

// ---------------------------------------------------------------------------
// 素材與槽位
// ---------------------------------------------------------------------------

export type AssetKind = 'glb' | 'procedural' | 'texture';

/** 素材參照：低模 GLB、程序化幾何或貼圖 */
export type AssetRef = {
  kind: AssetKind;
  /** 素材表 key，全專案唯一 */
  id: string;
  /** glb／texture 來源路徑 */
  path?: string;
  /** procedural 程序化幾何模板 id */
  meshId?: string;
  /** procedural 主色 */
  color?: string;
  /** 變體（尺寸／朝向／配色） */
  variant?: string;
};

/** 槽位容納規則 */
export type SlotAccept = {
  /** 僅接受指定物件 */
  itemIds?: string[];
  /** 接受標籤白名單（任一命中即可） */
  itemTags?: string[];
  /** 槽位容納件數，預設 1 */
  maxItems?: number;
};

/** 槽位類型 */
export type SlotType =
  | 'shelf'
  | 'drawer'
  | 'rack'
  | 'tray'
  | 'surface'
  | 'hook'
  | 'bin'
  | 'layer'
  | 'display';

/** 槽位：3D 座標、法向、容納規則、吸附容差 */
export type Slot = {
  id: string;
  /** 槽位中心世界座標 */
  position: Vec3;
  /** 槽位法向（檯面向上 y+；牆面向 z 或 x 方向） */
  normal: Vec3;
  accept: SlotAccept;
  /** 吸附容差球半徑，公尺 */
  snapRadius: number;
  /** 物件原點相對於槽位的偏移 */
  snapOffset?: Vec3;
  slotType?: SlotType;
  /** 槽位本身是否為不可移動的場景固定件 */
  locked?: boolean;
};

// ---------------------------------------------------------------------------
// 物件與狀態
// ---------------------------------------------------------------------------

/** 物件狀態（home 正解 / scrambled 亂局共用同一結構） */
export type ItemState = {
  /** 所屬容器；自由擺放物件可省略 */
  containerId?: string;
  /** 所屬槽位；自由擺放物件可省略 */
  slotId?: string;
  position: Vec3;
  rotation: Euler;
  /** 層級編號（v1.1+ 分層機制使用） */
  layer?: number;
  /** 鏡像翻轉狀態（預設 false） */
  flip?: boolean;
  /** 開合狀態離散值：open／closed／leveled 等 */
  state?: string;
};

export type DistractorKind = 'nearMatch' | 'intruder' | 'fixed';

/** 干擾標記；省略視為非干擾物 */
export type Distractor = {
  isDistractor: boolean;
  kind?: DistractorKind;
  reason?: string;
};

export type PairRole = 'left' | 'right' | 'host' | 'accessory';

/** 成對／配件關係 */
export type PairRef = {
  pairId: string;
  role: PairRole;
};

export type GroupRole = 'lead' | 'member';

/** 成套分組關係（非兩兩 pair，如毛巾組） */
export type GroupRef = {
  groupId: string;
  role: GroupRole;
};

/** 物件尺寸分級與佔地盒 */
export type ItemSize = { tier: SizeTier; footprint: Box3 };

/** 單件歸位驗證覆寫 */
export type ItemValidation = {
  snapRadius: number;
  angleTol: number;
  slotStrict: boolean;
};

/**
 * 狀態件動畫參數覆寫（可選；缺省沿用程式內預設）。
 * 僅作用於視覺動畫軌跡；歸位判定仍以離散 state 為準，不受時長影響。
 */
export type ItemAnim = {
  /** 抽屜滑出距離（公尺，非負） */
  drawerOut?: number;
  /** 盒蓋開角（弧度，繞鉸鏈 x 軸；負角向下翻開） */
  lidOpen?: number;
  /** 窗簾收攏偏移（公尺，沿 x 軸） */
  curtainOpenX?: number;
  /** 面板補間時長（秒，區間 0.12–0.18） */
  duration?: number;
  /** 盒蓋過衝回彈係數（0–1；0＝純 ease-out，>0 微過衝後回穩）；僅作用盒蓋 */
  damping?: number;
};

/** 視覺來源（v1.1+ 素材產線預留） */
export type ItemVisual = {
  source: string;
  asset: string;
  palette: string[];
  meshId: string;
};

export type Item = {
  id: string;
  name: { zh: string; en: string };
  /** 大分類，如 book／stationery */
  category: string;
  subcategory?: string;
  asset: AssetRef;
  /** 屬性標籤，供 classify／槽位容納判定 */
  tags: string[];
  /** 物件可觸發的機制；主機制為陣列首項 */
  mechanism: MechanismType[];
  /** 原樣＝正解狀態 */
  home: ItemState;
  /** 開局亂局狀態 */
  scrambled: ItemState;
  pair?: PairRef;
  group?: GroupRef;
  /** 排序鍵（sort 機制），同列內唯一 */
  sortKey?: number | string;
  rotatable: boolean;
  /** 旋轉步長，度；未指定則自由旋轉後容差判定 */
  rotationSnap?: number;
  /** 旋轉判定軸向；省略視為 'yaw'，其餘兩軸不參與歸位判定 */
  rotationAxis?: RotationAxis;
  flippable: boolean;
  stateful: boolean;
  /** 可切換的離散狀態值（stateful 時） */
  states?: string[];
  distractor?: Distractor;
  /** 可否拖動；false 為場景裝飾 */
  interactable: boolean;
  scale?: number;
  size?: ItemSize;
  material?: string;
  color?: string;
  zone?: string;
  /** UI 層圖示覆寫 key（對照 icons 解析器；省略由 meshId／category 推導） */
  icon?: string;
  // v1.1+ 機制預留欄位，v1.0 關卡可不使用
  stackable?: boolean;
  stackOrder?: number;
  hangable?: boolean;
  foldable?: boolean;
  cable?: boolean;
  visual?: ItemVisual;
  validation?: ItemValidation;
  /** 狀態件動畫參數覆寫（可選，預設見 SceneRenderer／itemBuilder） */
  anim?: ItemAnim;
  source?: string;
};

// ---------------------------------------------------------------------------
// 關卡設定
// ---------------------------------------------------------------------------

export type ReferenceMode = 'unlimited' | 'preview-only' | 'limited-count' | 'none';

/** 參考圖設定 */
export type ReferenceConfig = {
  mode: ReferenceMode;
  /** preview-only／limited-count：開場可觀看秒數 */
  previewSeconds?: number;
  /** limited-count：可切回次數；mode 為 none 時省略 */
  maxViews?: number;
  /** 預留快取快照；v1.0 省略，由 home 狀態即時渲染到離屏 render target */
  snapshotAsset?: string;
};

export type HintReveal = 'shake' | 'glow' | 'slot-outline' | 'local-snapshot';

/** 提示設定 */
export type HintConfig = {
  /** 本關免費提示次數 */
  freeHints: number;
  levels: {
    /** 連續答錯門檻 */
    wrongStreak?: number;
    /** 閒置秒數門檻 */
    idleSeconds?: number;
    reveal: HintReveal;
  }[];
};

/** 星評門檻（四指標：misses／refViews／hints／elapsedSec） */
export type StarCriteria = {
  oneStar: { condition: 'complete' };
  twoStar: { maxWrong: number; maxHints: number };
  threeStar: {
    maxWrong: number;
    maxHints: number;
    /** 省略＝不設參考圖用量門檻（記憶關適用） */
    maxReferenceViews?: number;
    /** 三星時間門檻（秒），逐關直接給值 */
    parSeconds: number;
  };
  /** 記憶關專屬覆寫；一般關省略 */
  memory?: {
    zeroHints: boolean;
    skipReferenceViewGate: boolean;
  };
};

export type ValidationMode = 'per-item' | 'slot-group' | 'order' | 'pair-match';

/** 驗證規則 */
export type ValidationRule = {
  mode: ValidationMode;
  tolerance: {
    /** 位置容差：公尺（容差球半徑） */
    position: number;
    /** 角度容差：度 */
    rotation: number;
    /** 是否驗證翻轉布林一致 */
    flip?: boolean;
    /** 是否驗證開合狀態離散值一致 */
    state?: boolean;
  };
};

export type SortAttribute = 'color' | 'size' | 'height';
export type SortOrder = 'asc' | 'desc';

/** 排序規則 */
export type SortRule = {
  attribute: SortAttribute;
  order: SortOrder;
};

/** 關卡場景燈光 */
export type SceneLights = {
  /** 環境光強度，預設 0.5 */
  ambient: number;
  directional: { position: Vec3; intensity: number; shadow: boolean };
  fill?: { position: Vec3; intensity: number };
  /** 陰影貼圖解析度，手機降 512 */
  shadowMapSize: 1024 | 512;
};

/** 關卡場景相機 */
export type SceneCamera = {
  /** 相機初始位置 */
  position: Vec3;
  /** lookAt 目標 */
  target: Vec3;
  /** 預設 45° */
  fov: number;
  /** 預設 0.1 m */
  near: number;
  /** 預設 30 m */
  far: number;
  /** dolly 範圍，公尺 */
  zoomRange: [number, number];
};

export type LevelScene = {
  room: { layout: string; bounds: Box3 };
  camera: SceneCamera;
  lights: SceneLights;
  background: AssetRef;
};

export type Level = {
  id: string;
  packId: string;
  index: number;
  title: { zh: string; en: string };
  difficulty: 1 | 2 | 3;
  scene: LevelScene;
  slots: Slot[];
  items: Item[];
  reference: ReferenceConfig;
  hint: HintConfig;
  stars: StarCriteria;
  sortRule?: SortRule;
  validation: ValidationRule;
  meta: { author: string; note?: string };
  /** UI 層圖示覆寫 key（省略由首件可歸位物件推導） */
  icon?: string;
};

export type PackTheme = {
  palette: { background: string; accent: string; ink: string };
  background: AssetRef;
};

export type Pack = {
  id: string;
  title: { zh: string; en: string };
  description: { zh: string; en: string };
  introText: { zh: string; en: string };
  theme: PackTheme;
  levelIds: string[];
  /** UI 層包插畫覆寫 key（省略由 packId 推導） */
  art?: string;
};
