# 分頁音訊壓縮器（MVP）

Chrome MV3 擴充：逐分頁套用音訊動態範圍壓縮（Dynamic Range Compression）。

## 安裝（開發者模式）
1. 開啟 `chrome://extensions`，右上角打開「開發人員模式」。
2. 點「載入未封裝項目」，選這個資料夾。
3. 到有聲音的分頁（例如 YouTube），點擴充圖示，打開開關。

需要 Chrome 116 以上。

## 功能
- 每個分頁各自開關、各自參數；分頁關閉時自動停止。
- 5 段 EQ（80 Hz / 250 Hz / 1 kHz / 3 kHz / 10 kHz），放在壓縮器之前；預設：平坦、人聲、低音增強、高音清晰、音樂（V 型）、降低刺耳、直播增強。滑桿雙擊歸零。
- 5 組壓縮預設：對白增強、夜間模式、輕度平衡、防爆音、直播增強；也可調進階參數。EQ 與壓縮預設各自獨立選擇。
- 「我的預設」：把目前的 EQ＋壓縮參數命名儲存（最多 30 組，存在 storage.local），可套用、覆蓋、刪除。
- 壓縮量（gain reduction）即時顯示。
- 輸出端有固定的 -1 dB 限制器，避免補償增益造成破音。
- 圖示上的「ON」標示目前分頁是否開啟。

## 已知限制
- 每個分頁都要使用者點一次擴充圖示才能開啟（Chrome 的 tabCapture 規定），無法對新分頁自動套用。
- chrome:// 頁面、Chrome 線上應用程式商店頁面無法擷取。
- 分頁若正被其他程式擷取（例如視訊會議分享分頁）會無法開啟。
- 擷取期間 Chrome 會顯示分頁正在被擷取的提示。

## 架構
- `background.js`：service worker，管理每個分頁狀態，取得 tabCapture stream ID。
- `offscreen.js`：offscreen document，每個分頁一條 Web Audio 鏈：source → 5 個 BiquadFilter（EQ）→ DynamicsCompressor → Gain → Limiter → 輸出。
- `popup.*`：設定介面。
- `sponsor.json`：popup 內的廣告版位（只放資料，不放程式碼），標示「廣告」與「此為廣告區，請謹慎點選」；使用者可關閉。
- `config.js`：`HELP_URL` 填入說明網站網址後，popup 會出現「使用說明」連結。說明網站另放在 `chrome-drc-site/`，AdSense 只能放在那邊。
