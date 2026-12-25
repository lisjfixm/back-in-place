# 物歸原位 · Back in Place

3D 休閒整理收納解謎：觀察原樣快照 → 比對亂局 → 把散落物件一一放回原位。
目前為 v1.0 垂直切片：書房包 8 關可從主選單一路玩到結算。技術棧 React 19 + Vite 8 + TypeScript 7 + Three.js 0.187 + zustand + zod。

## 啟動方式

```bash
npm install
npm run dev       # 開發伺服器，埠 3000
```

## 腳本

| 指令 | 說明 |
|---|---|
| `npm run dev` | 啟動 Vite 開發伺服器（host 0.0.0.0，埠 3000） |
| `npm run build` | 生產 build（vite build） |
| `npm run preview` | 預覽生產產物 |
| `npm run lint` | `tsc --noEmit` 型別檢查 |
| `npm test` | 執行 node:test 邏輯單元測試（tsx --test） |
| `npm run scan` | 題庫離線掃描：Schema 校驗、件數／槽位／機制盤點 |

## 本輪範圍（第二輪：v1.0 垂直切片）

- 完整 UI 流程：主選單 → 包選擇 → 關卡列表 → 關卡預覽 → 遊戲舞台 → 結算浮層；設定頁全欄位可接線。
- 解鎖規則：包內線性鎖鏈（首關預設開放，上一關至少一星解鎖下一關）；主題包需前一包全通關。
- 遊玩 HUD：參考圖按鈕（unlimited／limited-count／preview-only／none 四模式，none 不渲染且不進 Tab 順序）、撤回灰化、提示、暫停、計時、計數。
- 結算浮層：星評三檔與 misses／refViews／hints／耗時四指標，接 StarEvaluator；通關寫入進度並解鎖下一關，生成相簿 assetId 條目。
- 參考快照：SceneRenderer 離屏 WebGLRenderTarget 渲染當前／home 狀態並讀回 ImageData；快照後釋放 RT。
- 音訊合成：AudioManager 依 GDD 6.3.1 事件表以 Oscillator＋Gain envelope＋低通濾波＋雜音緩衝即時合成；四混音匯、80ms 疊壓、ducking、Context 首次互動解鎖。
- 暫存欄：格位分配與視覺、取回動作接回亂局位置。
- 提示系統：雙軌（連續答錯＋閒置時間）三階段——發光 → 空位輪廓高亮 → 局部縮圖；主動提示受免費次數限制。
- 場景視覺：書房配色盤落到程序化材質；燈光／陰影依關卡設定；懸浮／拖拽縮放回饋；切關 dispose geometry／material。
- 自動化驗證：72 項 node:test 單測（含解鎖規則、快照門檻、提示階段、暫存欄格位、存寫流程、撤回、還原預設）。

## 本輪 Stub（尚未實作）

- 快照 ImageData 在無 GPU headless 環境無法實機截圖驗證；程式路徑完整、RT 釋放到位，實機 WebGL 環境再補貼圖顯示校準。
- 動畫狀態機：目前以即時縮放表達懸浮／拖拽；GDD 6.5 的 tween 曲線（hover 120ms ease-out、press 60ms、bounce 震動、呼吸發光）尚未補 rAF 補間。
- 粒子慶祝效果與觸覺回饋未生成；reduceMotion／reduceSway 旗標已接設定但效果層未接。
- BGM 為雙正弦低音量占位循環，成品配樂待後續輪次替換。
- 暫存欄拖入互動（把物件拖到側邊欄）尚未接拖拽路徑，目前僅支持取回。
- GLB 模型載入、其餘四包＋浴室題庫、多語切換、排行、PWA 打包、雲存檔：本輪範圍外。

## 環境說明

本輪驗證以 `tsc` 型別檢查、生產 build、Schema 校驗與邏輯單測為準。開發雲主機無 GPU 且為 headless，
執行期 WebGL 上下文初始化失敗屬環境限制，不視為程式碼 bug；舞台掛載失敗時畫面顯示友善提示。

## 目錄概覽

```
src/
  app/          應用外層殼與路由畫面（MainMenu／PackMenu／LevelSelect／LevelPreview）
  components/   React 元件（GameStage、ResultModal、PauseModal、SettingsPanel）
  data/         題庫、占位包與註冊表
  schema/       zod 校驗
  state/        zustand store、存檔型別、UI 路由型別
  modules/      場景／輸入／拖拽／吸附／上鎖／歷史／星評／提示／參考圖／暫存欄／存檔
  audio/        AudioManager 與跨層單例
  utils/        常數、容差純函式、解鎖規則、格式化
  test/         node:test 單元測試
tools/          題庫掃描腳本
```
