# 物歸原位 · Back in Place

3D 休閒整理收納解謎：觀察原樣快照 → 比對亂局 → 把散落物件一一放回原位。
目前為第十輪視覺債閉合＋手感打磨版：燈光強度回讀關卡資料、描邊幾何指紋複用、房間地毯、家具靜態板塊批次化與槽位對比打磨；第九輪落地的 ACESFilmic 色調映射、半球光冷暖平衡、材質分級、稜角墨線描邊、房間護牆板與造型副件層次齊全。程序化 low-poly 房間家具、rAF 補間手感、吸附預覽、彈回軌道、billboard 慶祝粒子與循環 BGM 齊全。技術棧 React 19 + Vite 8 + TypeScript 7 + Three.js 0.187 + zustand + zod。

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

## 第十輪：視覺債閉合與手感細節打磨

### 殘留債清理

- 燈光強度回讀關卡資料：ambient／主光／補光強度取 `lights.ambient`／`lights.directional.intensity`／`lights.fill?.intensity`，缺欄位或非有限值退回程式常數；半球光、暖主冷補、ACES、exposure 1.05 保留。
- 描邊幾何依指紋（meshId＋tier＋footprint＋threshold＋色／透明度）入共享幾何快取複用；微小件豁免改扣 mesh.scale 後的實際世界尺寸；dispose 路徑同步驗證。
- 房間地坪前側補單一地毯平面（fabric 粗糙度 0.95、低飽和暖調、opacity 0.85），不進 surfaces、不掛拾取／槽位標記。
- 房間／家具同材質靜態板塊 `batchStaticMeshes` 合併；透明件、可動面板、拾取代理不納入。

### 細節打磨

- 空槽底座色加深（`#B7A47E`）並提高透明度對比；hover／吸附成功色脈動邏輯保留。
- 接地、AO 分級、金屬高光、相機取景複查：表面高度契約不變，相機位置全取自關卡資料。

### 本輪範圍與測試

- 只動視覺層：玩法判定、store、題庫、Schema、解鎖規則、音訊、UI 未改。`npm test` 共 461 項全綠（461 pass / 0 fail），`npm run scan` 通過，`VITE_BASE=/back-in-place/ npm run build` 成功。
- 預算觀測（幾何推算口徑，room＋items）：最差關 mesh 由第九輪 116 降至 90、線段 14、三角形 2031、互動件 11；三角形遠低於 30k 上限。
- 已知殘留：物件本體副件未做幾何批次化（顏色異構且受共享幾何測試契約限制）；四包仍為占位空題庫；實機取景與色彩校準需有 GPU 環境目視；地毯邊框色帶暫未加。

## 第九輪：視覺品質重做（燈光／材質／描邊／房間細節／造型精修）

### 燈光與曝光（B）

- renderer 啟用 `ACESFilmicToneMapping`、`SRGBColorSpace` 輸出、exposure 1.05；Ambient 降至 0.25，新增 HemisphereLight（天空暖黃 `#FFF3D9`／地面木棕 `#8A6A4A`，0.5），主方向光偏暖 `#FFF1DC` 1.1，補光偏冷 `#DDE8F0` 0.3。
- 陰影視錐依房間 bounds 貼合，bias -0.0005、normalBias 0.02；場景加極淡 Fog（near 6／far 12）拉出深度。

### 材質分級與描邊（A／B）

- `gradeFor` 依 category／meshId／subcategory 套用粗糙度／金屬度：紙 0.95、陶瓷漆面 0.5、金屬 0.35／metalness 0.35、織品 0.95、玻璃 0.15／0.6、木質兜底 0.8。
- `addOutlineLines` 對群組主體生成 EdgesGeometry 墨線（ink `#3A322A`、opacity 0.3、threshold 20°），邊緣幾何合併為單一 LineSegments；微小副件（最小邊 < 0.012 m）豁免；拾取代理與透明件不描邊；線材質共享、dispose 統一釋放。

### 房間與家具（C）

- 房間配色經 `getPack(level.packId)` 讀取 theme palette 派生：背景取 palette.background，主木＝accent 壓暗一階，淺木＝accent 混紙色，ink 取 palette.ink；取不到 pack 退回書房暖色。
- 地板板縫條、踢腳線加深、後牆護牆板與上沿壓條；書架層板前緣壓條、書桌兩階木色與桌沿橫撐、邊櫃門板分縫與把手；家具表面高度與 surfaces 契約不變。

### 物件造型精修（D）

- 39 個造型模板補主色＋輔助色副件：書脊／頁緣／書頭帶、杯內暗色面、碗沿圈足、罐瓶標籤色帶與蓋、鍋沿鉚釘與蓋鈕、餐具齒頭、盆栽盆沿與雙層葉色、燈罩內側色差等；球分段提升至 18×14，圓柱分段下限 16。

### 本輪範圍與測試

- 只動視覺層：玩法判定、store、題庫資料、Schema、解鎖規則、音訊、UI 元件未改。`npm test` 共 456 項全綠（456 pass / 0 fail），`npm run scan` 通過，`VITE_BASE=/back-in-place/ npm run build` 成功。
- 預算觀測（幾何推算口徑）：最差關 mesh 116、合併後線段 14、三角形 2030、互動件 11；三角形遠低於 30k 上限，線段與互動件達標；物件網格數仍高於 60 願景值（沿用既有共享材質／幾何批次實際 draw call 低於網格數）。
- 已知殘留：雲端無 GPU 未實機截圖校準色階；stub 四包無題庫，配色派生路徑未被實際關卡載入；合併描邊幾何逐群組獨立、未再做指紋複用。

## 第八輪：技術債閉合與廚房包題庫

### 旋轉軸向判定（A）

- Schema／型別向後相容新增可選 `Item.rotationAxis?: 'yaw' | 'pitch' | 'roll'`（預設 yaw）；`checkRotation` 只比對允許軸，其餘兩軸不參與判定；步進件仍只認 SNAP_ANGLES。
- store `rotateItem` 依關卡定義把旋轉步進加到對應軸；書房八關逐件審計：掛牆畫框＝roll、直立書本／瓶罐＝yaw、檯燈＝yaw，非允許軸 home／scrambled 歸零一致。

### 共享快取補完（B）

- 幾何快取擴及 torus／cone／plane／circle／錶針／葉片等造型；基礎不透明材質共享複用，高亮 emissive／透明度走逐件惰性 clone，不耦合共享實例；dispose 區分共享快取與逐件克隆釋放，重複 dispose 不拋錯。`performanceStats()` 回傳口徑不變。

### 手感與亂局程度（C）

- 盒蓋 back-out 回彈預設 damping 0.2（`anim.damping` 可逐件覆寫）；掃描新增亂局下限檢查：位置距離 3×位置容差（S 0.18／M 0.30／L 0.42 m）、旋轉件角度 10°、非允許軸一致；低於門檻報警並退出碼 1。貼近 home 的書房件已拉大位移與角度。

### 廚房包（D）

- `pack-kitchen` 10 關（`kitchen-2-1` … `kitchen-2-10`），44 件互動件＋5 件開合狀態目標＋13 件固定裝飾；機制僅用 v1.0 清單（drag／rotate／flip／state／fine-tune／sort），未引入 swap／classify／pair 等 v1.1+ 機制。
- 難度曲線：前段教學拖放、中段混合旋轉／排序、後段狀態件與細微修復；槽位高度對應檯面 0.73／層板 0.88／下櫃 0.55／杯墊 0.78／掛軌 1.7。
- 新增 14 個低模造型（盤／碗／罐／調味瓶／湯鍋／平底鍋／湯匙／筷子／餐叉／砧板／托盤／茶杯／鏟子／鍋蓋）與 11 個多色物件圖示；抹布複用既有布料造型。

### 本輪範圍與測試

- `npm test` 共 432 項全綠（432 pass / 0 fail），`npm run scan` 通過，`VITE_BASE=/back-in-place/ npm run build` 成功；占位包解鎖規則回歸通過。
- 已知殘留：雲端無 WebGL，3D 舞台未實機截圖與快照校準；其餘四包＋浴室仍為空題庫占位；GLB 模型載入、多語切換、雲存檔屬後續輪次。

## 第七輪：選單插畫體系與排版打磨

### 插畫層（純內聯 SVG，無點陣素材）

- 新增大尺寸場景層：`PackSceneArt`（viewBox 96×72）分層牆面底／地板／家具輪廓／道具／軟陰影高光，六包各自成型（書房書架書脊盆栽檯燈地毯、廚房層架杯罐調味瓶鍋具、工作室工具板鋸鉗螺絲釘零件盒、臥室床枕被床頭櫃窗簾、店鋪雙層貨架商品盒標價牌、浴室層架瓶罐摺疊毛巾）；未知 packId 兜底通用木櫃圖案。
- 配色讀取 `pack.theme.palette = { background, accent, ink }`，元件內各包有兜底色與題庫實值一致；道具另用固定暖色盤，避免六包同一平塊。
- 英雄圖 `HeroStudyScene` 改寬幅 viewBox 160×72：整面書架、高低錯落書本、窗光暖暈、盆栽檯燈地毯小擺飾與低透明度裝飾紋理。
- 24 類物件圖示改多色：主體填解析色、次要件由 `lightenHex` 派生淺色、描邊中性 `#9C8A6E`；解析優先序 `item.color ?? item.asset?.color`，缺省走分類預設色。
- 關卡卡片縮圖 `LevelArtCluster`：最多 3 件 interactable 多色圖示整齊排入小面板，不足兜底 Generic；預覽雙面板 `ScatterPreviewArt`（歪斜錯落）／`NeatPreviewArt`（直立排層板）排實際物件圖示，讀各物件專屬色。

### 畫面與排版

- **主選單**：桌面左右分欄（英雄寬幅／標題組＋按鈕），手機上下堆疊；標題字級、字距與層級重整。
- **主題包**：卡片縱向，插畫橫幅在上、標題／描述／進度條在下；進度條用包 accent 內聯色；鎖定包插畫 `grayscale()`＋壓暗疊鎖頭，當前包高亮邊框。
- **關卡列表**：右側縮圖陳列面板；三態 `is-cleared / is-open / is-locked`，未解鎖顯示鎖頭並灰化縮圖。
- **關卡預覽**：雙面板保留物件 chips、參考模式徽章、難度星等與 CTA；亂局歪斜、整齊直立對比。
- 字級階梯、間距、圓角、陰影與卡片留白複查；響應式斷點沿用 1100／834／480；HUD 與浮層 class 名稱不變。

### 本輪範圍與測試

- 未動玩法邏輯、zustand store、Schema 必填形狀、3D 場景、題庫判定、音訊與暫存欄；`npm test` 共 248 項全綠（248 pass / 0 fail），`npm run scan` 通過，`VITE_BASE=/back-in-place/ npm run build` 成功。
- 已知殘留：SSR 測試只覆蓋 store 預設狀態分支；縮圖／預覽場景最多取 3–4 件 interactable；雲端無 WebGL，3D 舞台與結算浮層未實機截圖；本輪純 SVG，未引入點陣素材。

## 第六輪：選單與選擇介面視覺重做

### 設計系統與內聯 SVG 圖示庫

- 新增 `src/components/icons/`：共用 SVG 外框、UI 圖示（返回／設定／相簿／鎖／星／計時／提示／撤回／喇叭／粒子／減速／暫停／播放／關閉／確認／箭頭／拍照等）、24 類物件圖示、物件／關卡圖示解析器，以及主題包與主選單英雄小景兩組插畫。圖示走 `currentColor`、24×24 viewBox、圓角接點；插畫為暖色平塊＋細描邊，不依賴外部圖片。
- 解析優先序：顯式 `icon` 鍵覆寫 → `asset.meshId` → category → subcategory → 通用方塊；`LevelIcon` 取關卡首件可歸位件。Schema 向後相容新增可選 `Item.icon?`／`Level.icon?`／`Pack.art?`，舊題庫校驗通過。
- 設計 token 補字級／卡片／描邊／柔影變數；既有色盤與按鈕四態保留。

### 四個選單／導覽畫面

- **主選單**：英雄書房小景、標題／副標／一句話敘事，下方直式四鈕（繼續遊玩無存檔灰化、開始遊玩、設定、相簿占位灰化）。
- **主題包**：卡片含插畫、標題、描述、進度（已過 X／Y 關＋進度條）；未解鎖包灰化鎖頭「尚未解鎖」；當前包加 `.is-current`。
- **關卡列表**：徽章（序號／鎖頭）、`StarRating`、meta chips（計時、誤觸、提示）、右側首件物件圖示；未解鎖灰化，當前關卡高亮。
- **關卡預覽**：亂局／參考目標雙面板（場景示意＋難度星等＋模式標籤），物件以 chips 橫列呈現，主 CTA「開始整理」；無關卡時走友善 fallback。

### 浮層、HUD 與設定對齊

- 結算浮層四指標夾圖示（誤觸／參考圖／提示／耗時）；暫停浮層四鈕圖示；設定列左圖示右控制項，靜音行依狀態切換喇叭／靜音圖示；遊戲 HUD 五顆按鈕與暫存欄件夾圖示；相簿占位圖示化。
- 解鎖規則修正：前一包無關卡（占位包）時後續包維持鎖定，不再因空陣列 `every` 回 true 誤判解鎖。
- 桌面網格固定 4 欄，窄屏遞減 3／2／1 欄；手機直式卡片全寬、雙面板上下堆疊、chips 可換行。

### 本輪範圍與測試

- 未動玩法邏輯、store、Schema 必填形狀、3D 場景與題庫判定；`npm test` 共 242 項全綠（新增圖示／解析器／畫面／浮層測試，補解鎖占位包案例）。
- 已知殘留：SSR 測試只覆蓋 store 預設狀態分支（已選包／已選關 positive 分支由 registry／schema／store 既有測試間接覆蓋）。本輪未讀 palette、物件走 currentColor 兩項已於第七輪補上。

## 第五輪：技術債閉合與手感細節（v0.4）

### 粒子 billboard

- 慶祝粒子由平面 `PlaneGeometry + MeshBasicMaterial` 改為 `THREE.Sprite + SpriteMaterial`，永遠面向相機，消除側角縮成線的問題；全層共享一份 SpriteMaterial，數量、壽命、上浮散開速度、壽命收縮與獨立 dispose 行為保留，`settings.particles` 關閉時不生成。

### 狀態件動畫參數資料驅動

- Schema 與型別向後相容新增可選 `anim` 欄位：`drawerOut`（抽屜滑出）、`lidOpen`（盒蓋開角）、`curtainOpenX`（窗簾偏移）、`duration`（面板補間秒數）、`damping`（盒蓋回彈係數）；未填沿用程式預設，舊題庫校驗通過。
- 盒蓋開合補阻尼：`damping=0` 純 ease-out，`>0` 走 back-out 微過衝後回穩；抽屜／窗簾維持 ease-out，`reduceMotion` 直設端點。歸位判定仍以離散資料狀態為準，不受動畫時長影響。

### 幾何材質共享與生命週期

- 書本／杯盞等重複造型在 S/M/L 尺寸分級內共享快取幾何（key 含 meshId＋尺寸分級＋footprint 尺寸）；差異化造型維持獨立幾何。共享幾何與材質在 `dispose()`／關卡切換時統一釋放，快取清空。
- 未採用 InstancedMesh：每件有獨立拾取代理、姿態與逐件高亮 emissive，合併 instance 矩陣會破壞拾取、顯隱與 dispose；保留獨立 Mesh、共享底層幾何。

### Undo／草稿暫存欄索引還原

- 歷史快照與草稿保留原始 `sidebarSlot`；undo／載入草稿時該索引仍空閒則直接還原，被其他物件佔用才重配第一個空位，滿格沿用既有備援；舊存檔缺欄位時自動找空位不報錯。

### BGM 排程修正

- 移除 `setInterval` 音符排程：分解和弦四音先離線渲染進一段 AudioBuffer，`BufferSourceNode.loop` 循環播放，消除節拍漂移；鋪底長音維持持續振盪器。70 BPM、music 匯音量低於 SFX、ducking、首次互動解鎖與舊別名保留；停止／dispose 釋放全部 BGM 節點與緩衝。

### 可玩性與觸控回歸

- 8 關資料層審計落成可重跑測試：互動件有相容槽位、槽位有對應物件、干擾物不被接受、rotate／flip 旗標雙向一致、stateful 件 states 合法、座標與 slotId 引用完整、sortKey 同列唯一、pair 左右互補，逐關通過。
- 按鈕／HUD 按鈕／暫存欄件最小觸控熱區 ≥44 CSS px；手機直式下暫存欄底部可換行可滾動，HUD 不遮舞台；reduceMotion 與靜音路徑無回歸。

## 第四輪：手感與補殘打磨（v0.3）

### 吸附預覽與彈回手感

- **snap-preview**：拖拽中指標依距離＋accept 標籤選出唯一候選槽（吸附球內最近者，多候選不取模糊匹配），槽位輪廓轉成功色並呼吸脈動，進入／離開熱區才觸發預覽音效。
- **bounce-back**：未命中走獨立 180ms ease-in-out 軌道回到拖拽前座標，前段疊 ±0.03m 遞減抖動與約 200ms 錯誤紅邊閃現；與上鎖軌道分軌，互不打斷；`reduceMotion` 下直設最終值，不做抖動與閃現。

### 狀態件動畫

- 抽屜沿 z 軸滑出／收回；盒蓋繞後緣鉸鏈小角度翻轉；窗簾沿 x 位移。開合走 150ms ease-out 補間，由離散 `open／leveled` 狀態驅動。

### 過場與回饋

- **慶祝粒子**：最後一件上鎖後由物件位置噴出暖色光點（24–40 顆、壽命 0.6s、上浮散開），共享一份小幾何與材質，粒子層可獨立 dispose；`settings.particles` 關閉時不生成。
- **過場暖色疊層**：結算浮層出現前短暫暖色径向疊層淡入淡出（500ms）；`reduceMotion` 下縮至近即時。
- **參考快照對照**：參考圖開啟時同時擷取 home 整齊快照與當前狀態快照並排對照；`none` 模式不渲染。
- **觸覺回饋**：上鎖／誤觸／過關依 `navigator.vibrate` 觸發對應圖案；設定關閉或環境不支援時靜默跳過。

### 暫存欄雙向路徑

- 物件可擱置進暫存欄（格位分配、滿格拒絕），也可從欄位取回舞台並還原 scrambled 姿態；格位、旗標同步進草稿與 undo 歷史；暫存欄物件在舞台隱藏且排除拾取。

### BGM 與音訊

- 占位雙正弦循環換成 70 BPM 書房氛圍循環：鋪底 C 大三和弦長音＋C5/E5/G5/E5 分解和弦點綴，走 music 匯、音量明顯低於 SFX，ducking 規則沿用；結算 `level-clear` 與星等 `star-pop` 鏈路保留。

### 效能整理

- 房間牆面／地板／層板等重複材質走快取共享；粒子共享幾何與材質；dispose 覆蓋粒子層、槽位、家具、物件、材質與快取材質。渲染器暴露 `performanceStats()` 回報 draw call／三角形數（headless 未 init 回 0）。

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

- 幾何共享目前覆蓋 box／cylinder／sphere；torus（杯把／指環）、cone（筆尖）、plane（窗簾／鏡面／地毯）、錶針仍逐件建立，後續可納入快取。
- 物件材質仍逐件獨立（高亮 emissive 直接 mutation 會誤耦合共享材質）；若要做材質共享，需先把高亮改為逐件覆寫疊加。
- 旋轉軸向判定已支援 yaw／pitch／roll 過濾；盒蓋 back-out 過衝係數為經驗值，需 headful 實機手感校準；真實 draw call／三角形數需有顯示環境讀 `renderer.info.render` 對比。
- GLB 模型載入、其餘四包＋浴室題庫、多語切換、排行、PWA 打包、雲存檔：本輪範圍外。

## 環境說明

驗證以 `tsc` 型別檢查、生產 build、Schema 校驗與邏輯單測為準（461 項 node:test 全綠）。開發雲主機無 GPU 且為 headless，
執行期 WebGL 上下文初始化失敗屬環境限制，不視為程式碼 bug；舞台掛載失敗時畫面顯示友善提示。

## 目錄概覽

```
src/
  app/          應用外層殼與路由畫面（MainMenu／PackMenu／LevelSelect／LevelPreview）
  components/   React 元件（GameStage、ResultModal、PauseModal、SettingsPanel、StarRating、icons/）
  data/         題庫、占位包與註冊表
  schema/       zod 校驗
  state/        zustand store、存檔型別、UI 路由型別
  modules/
    visual/     房間家具建造器、物件造型建造器、暖色盤、補間狀態機、慶祝粒子層
    其餘        場景渲染／輸入／拖拽／吸附／上鎖／歷史／星評／提示／參考圖／暫存欄／存檔
  audio/        AudioManager 與跨層單例（SFX＋氛圍 BGM）
  utils/        常數、容差純函式、解鎖規則、格式化、觸覺回饋
  test/         node:test 單元測試（含 visual 建造器、補間器、粒子、音訊降級與觸覺）
tools/          題庫掃描腳本
```
