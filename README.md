# 物歸原位 · Back in Place

3D 休閒整理收納解謎：觀察原樣快照 → 比對亂局 → 把散落物件一一放回原位。
目前為 v0.2 視覺大修版：書房包 8 關可從主選單一路玩到結算，程序化 low-poly 房間家具、物件造型、燈光陰影與 rAF 補間手感齊全。技術棧 React 19 + Vite 8 + TypeScript 7 + Three.js 0.187 + zustand + zod。

## 啟動方式

```bash
npm install
npm run dev       # 開發伺服器，埠 3000
```

## 腳本

| 指令 | 說明 |
|---|---|
| `npm run dev` | 啟動 Vite 開發伺服器（host 0.0.0.0，埠 3000） |
| `npm run build` | 生產 build（部署用 `VITE_BASE=/back-in-place/ npm run build`） |
| `npm run preview` | 預覽生產產物 |
| `npm run lint` | `tsc --noEmit` 型別檢查 |
| `npm test` | 執行 node:test 邏輯單元測試（tsx --test） |
| `npm run scan` | 題庫離線掃描：Schema 校驗、件數／槽位／機制盤點 |

## 第三輪：視覺與手感大修（v0.2）

### 房間與家具（程序化 low-poly）

- 房間殼體：暖色木地板＋踢腳線、後牆與左右牆，牆面用背景底紙色。
- 家具依關卡槽位自動生成：書架（兩側板＋層板＋頂板＋背板，層板頂面對齊槽位 y=0.88）、書桌（桌面＋四腿，桌面 0.73、筆筒薄墊 0.78）、低邊櫃（台面 0.55）、牆面掛軌（y=1.7）、側邊層板與浮動擺飾板。
- 家具表面高度與槽位 home y 對齊，槽位與物件不懸空；家具 `receiveShadow`。

### 物件造型建造器（依 `asset.meshId`／category／subcategory 分派）

| 造型模板 | 幾何組成 |
|---|---|
| `book-box` | 書本本體＋書頁前緣＋書脊腰帶；paperback 較薄，hardcover／leather 照 footprint |
| `frame-box` | 外框薄盒＋內芯紙面（掛牆中心錨點） |
| `pen-cylinder` | 細圓筆桿；pencil 木色桿＋錐形筆尖 |
| `scissors` | 兩片交叉細刃＋兩個 torus 指環 |
| `eraser-box` | 扁小彩色盒＋紙色套層條 |
| `letter-sheet` | 薄扁信箋盒 |
| `paper-stack` | 2–3 層微錯位薄紙盒 |
| `lamp` | 底座圓柱＋細燈桿＋燈罩 |
| `plant-pot` | 陶盆錐圓柱＋2–3 顆葉叢球 |
| `clock-round` | 薄圓盤＋紙色錶面＋兩根指針（中心錨點） |
| `rug-plane` | 薄貼地平面 |
| `mug-cup` | 杯身圓柱＋torus 把手 |
| `bookend-block` | L 型：豎板＋底板 |
| `ornament-sphere` | 小木底座＋金屬光澤球 |
| `drawer-box` | 櫃體盒＋可外滑抽屜面板（stateful） |
| `box-lid` | 盒體＋可升降盒蓋面板（stateful） |
| `camera-box` | 機身盒＋正面鏡頭圓柱 |
| `cloth-plane` | 薄貼地平面 |
| `cushion` | 暖色軟墊扁盒 |
| `curtain-panel` | 簾布面板＋縱向褶條（中心錨點） |
| `figurine` | 底座＋軀幹柱＋頭球 |
| `sculpture` | 疊放底盒＋中球＋頂盒 |
| `mirror-panel` | 木外框＋低反光金屬灰玻璃（中心錨點） |
| `ruler-box` | 長薄扁盒 |
| `open-book` | 左右兩片外傾頁板 |

- 錨點規則：掛牆件（畫框／時鐘／鏡子／窗簾）用中心錨點；其餘站立件底面中心錨點，資料 y 即底面高度。
- 站立件底面加 fake AO 接觸陰影暗盤；可見件 `castShadow`；材質全為 `MeshStandardMaterial`，暖色調，roughness 0.7–0.9，無外部貼圖。
- 缺省退回 footprint 方塊；書房 8 關題庫 0 件命中 fallback。

### 燈光、陰影與相機

- 主方向光開投影（陰影貼圖依關卡 1024／low 512），ambient＋fill 補光；陰影 bias 與範圍包住房間。
- 相機依關卡 `scene.camera` 設定位置／lookAt／FOV；整個書架與桌面納入畫面。

### 互動手感（rAF 補間狀態機）

- 狀態列：idle／hover／press／drag／snap／locked／bounce；position／rotation／scale 逐幀補間。
- 緩動：ease-out（懸浮／上鎖／描邊）、ease-in-out（彈回／呼吸）、linear（拖拽跟隨）。
- 縮放回饋：hover 1.06（微抬 0.03m）、press 0.98、drag 1.10（抬升 0.15m）、snap 1.08、locked 1.0；提示發光走 emissive 呼吸，槽位輪廓走 outline 呼吸。
- `reduceMotion` 開啟時直接套用最終值、取消晃動與呼吸，CSS 層同步掛 `reduce-motion` class。

### UI 視覺

- 暖色紙底卡片設計系統：字級／圓角／間距／柔影層次；按鈕預設／hover／disabled／pressed 四態。
- 星等以純 SVG `StarRating` 元件呈現（實心成功色／空心柔邊），不使用 emoji 或星星文字符號。
- 手機直式版面：HUD 可換行、暫存欄改底部橫條，不遮擋 3D 舞台。

### 接地校對（書房 8 關）

- 書架層板 0.88、桌面 0.73、筆筒墊 0.78、邊櫃 0.55、牆掛 1.7；固定桌燈／盆栽／相機／盒蓋／桌布／軟墊／落地盆栽逐件貼合對應表面，修正懸浮與穿模。
- Schema 向後相容：造型由 `asset.meshId`／category 推斷，未破壞既有 zod 校驗與存讀流程。

## 前兩輪成果（保留）

- 完整 UI 流程：主選單 → 包選擇 → 關卡列表 → 關卡預覽 → 遊戲舞台 → 結算浮層；設定頁全欄位可接線。
- 解鎖規則：包內線性鎖鏈；主題包需前一包全通關。
- 遊玩 HUD：參考圖四模式、撤回灰化、提示、暫停、計時、計數；結算浮層接 StarEvaluator，通關寫入進度並解鎖下一關。
- 參考快照：離屏 WebGLRenderTarget 渲染當前／home 狀態並讀回 ImageData，快照後釋放 RT。
- 音訊合成：Oscillator＋Gain envelope＋低通濾波＋雜音緩衝即時合成；四混音匯、80ms 疊壓、ducking、Context 首次互動解鎖。
- 提示系統：雙軌（連續答錯＋閒置時間）三階段——發光 → 空位輪廓高亮 → 局部縮圖。

## 尚未實作（Stub）

- snap-preview 鄰近槽距判定尚未接 SnapResolver；bounce 彈回走快照還原＋idle 補間，尚未用獨立 180ms ease-in-out 軌道與短紅邊閃現。
- 靜態家具／同款書杯尚未合併 InstancedMesh／共享幾何；抽屜外滑、盒蓋升降僅面板平移，尚無翻轉掀角動畫。
- 粒子慶祝效果、觸覺回饋、過場濾色轉暖、reference thumbnail 覆層仍是既有行為；BGM 為雙正弦占位循環。
- 暫存欄拖入互動（把物件拖到側邊欄）尚未接拖拽路徑，目前僅支持取回。
- GLB 模型載入、其餘四包＋浴室題庫、多語切換、排行、PWA 打包、雲存檔：本輪範圍外。

## 環境說明

驗證以 `tsc` 型別檢查、生產 build、Schema 校驗與邏輯單測為準（102 項 node:test 全綠）。開發雲主機無 GPU 且為 headless，
執行期 WebGL 上下文初始化失敗屬環境限制，不視為程式碼 bug；舞台掛載失敗時畫面顯示友善提示。

## 目錄概覽

```
src/
  app/          應用外層殼與路由畫面（MainMenu／PackMenu／LevelSelect／LevelPreview）
  components/   React 元件（GameStage、ResultModal、PauseModal、SettingsPanel、StarRating）
  data/         題庫、占位包與註冊表
  schema/       zod 校驗
  state/        zustand store、存檔型別、UI 路由型別
  modules/
    visual/     房間家具建造器、物件造型建造器、暖色盤、補間狀態機
    其餘        場景渲染／輸入／拖拽／吸附／上鎖／歷史／星評／提示／參考圖／暫存欄／存檔
  audio/        AudioManager 與跨層單例
  utils/        常數、容差純函式、解鎖規則、格式化
  test/         node:test 單元測試（含 visual 建造器與補間器）
tools/          題庫掃描腳本
```
