# Chrome Web Store 上架資料：分頁音訊壓縮器 1.2.0

上傳檔案：把 `extension/` 資料夾的內容壓成 zip（`manifest.json` 要在 zip 根目錄）

---

## 1. Store listing 分頁

**名稱／摘要**：來自 manifest，不需另填。
- 名稱：分頁音訊壓縮器 Tab Compressor
- 摘要：逐分頁套用音訊動態範圍壓縮，讓對白清楚、爆音變小。

**語言**：中文（繁體）

**類別**：選最接近的工具類（實際選項名稱請以後台下拉選單為準）

**詳細說明（繁體中文，直接貼上）**

```
看影片時對白太小聲、爆炸聲又太大聲？分頁音訊壓縮器能即時平衡分頁的音量，讓聲音聽得清楚又不刺耳。

主要功能
• 逐分頁開關：只在需要的分頁開啟，其他分頁不受影響；關閉分頁時自動停止。
• 動態範圍壓縮：5 組預設（對白增強、夜間模式、輕度平衡、防爆音、直播增強），也可自行調整門檻、比率、膝部、起始、釋放與補償增益。
• 5 段 EQ：在壓縮前先修整音色，內建平坦、人聲、低音增強、高音清晰、音樂（V 型）、降低刺耳、直播增強 7 組預設。
• 即時顯示壓縮量，並內建防破音限制器。
• 「我的預設」：把喜歡的 EQ 與壓縮設定命名儲存，之後一鍵套用。
• 可把目前設定存成新分頁的預設值。

使用方式
1. 開啟有聲音的分頁。
2. 點工具列上的擴充圖示，打開開關。
3. 選擇 EQ 與壓縮預設即可。

隱私
所有聲音都只在你的電腦上即時處理，不錄音、不上傳，也不收集瀏覽紀錄。

注意事項
• 基於 Chrome 的安全限制，每個分頁都需要點一次擴充圖示才能開啟。
• chrome:// 頁面與 Chrome 線上應用程式商店頁面無法處理。
• 需要 Chrome 116 或以上版本。

使用說明：https://wyp8711.github.io/ChromeAudioDynamicsCompressor/
```

**English description（若要加英文語系）**

```
Dialogue too quiet and explosions too loud? Tab Compressor balances the audio of each tab in real time.

• Per-tab on/off: enable it only where you need it; other tabs are untouched.
• Dynamic range compression with 5 presets (Dialogue, Night mode, Gentle, Anti-clip, Live stream) plus adjustable threshold, ratio, knee, attack, release and makeup gain.
• 5-band EQ before the compressor, with 7 presets (Flat, Voice, Bass boost, Treble, Music V-shape, Soften, Live stream).
• Save your own named presets (EQ + compression) and apply them in one click.
• Live gain-reduction meter and a built-in safety limiter.

Privacy: all audio is processed locally in real time. Nothing is recorded or uploaded, and no browsing data is collected.
Requires Chrome 116+. Each tab must be enabled by clicking the toolbar icon (a Chrome security requirement).
```

**圖片**（在 `images/`）
| 欄位 | 檔案 | 規格 |
|---|---|---|
| 商店圖示（必填） | store-icon-128x128.png | 128×128 PNG，圖案 96×96、四邊各 16 px 透明留白 |
| 螢幕截圖（至少 1 張，最多 5 張） | screenshot-1/2/3-…-1280x800.png | 1280×800 |
| 小型宣傳圖（選填，有填排序較前） | small-promo-tile-440x280.png | 440×280 |
| 大型宣傳圖 Marquee（選填） | 未製作 | 1400×560，要被精選輪播才需要 |

截圖 1–3 的開關「開啟」狀態與壓縮量是示意擺設，介面本身是實際擴充的截圖；截圖 4–5 是實際使用中的畫面（分頁標題已換成中性文字）。所有截圖與宣傳圖都是 24 位元 RGB PNG，無透明層；商店圖示保留透明留白。

**網址**
- 首頁網址：https://wyp8711.github.io/ChromeAudioDynamicsCompressor/
- 支援網址：https://github.com/wyp8711/ChromeAudioDynamicsCompressor/issues
- 成人內容：否

---

## 2. Privacy practices 分頁

**單一用途說明（Single purpose）**

```
對使用者指定的瀏覽器分頁音訊即時套用等化（EQ）與動態範圍壓縮，讓音量更平衡、對白更清楚。
Applies real-time equalization and dynamic range compression to the audio of tabs the user chooses, to balance loudness and improve dialogue clarity.
```

**權限用途說明（Permission justification）**

| 權限 | 填寫內容 |
|---|---|
| tabCapture | 擷取使用者點擊擴充後所指定分頁的音訊串流，以便即時套用 EQ 與壓縮後再播放。只擷取音訊，不擷取畫面，不錄音、不上傳。 / Captures the audio stream of the tab the user enables, so EQ and compression can be applied in real time before playback. Audio only; nothing is recorded or uploaded. |
| offscreen | 在 offscreen document 中執行 Web Audio 處理（擷取後的音訊需在文件環境中處理，service worker 無法使用 Web Audio）。 / Runs the Web Audio processing graph in an offscreen document, since service workers cannot use Web Audio or getUserMedia. |
| storage | 儲存使用者的預設參數、使用者命名儲存的自訂預設，以及各分頁的開關狀態，只存在本機瀏覽器。 / Stores the user's default settings, user-named custom presets and per-tab on/off state locally. |
| activeTab | 使用者點擊擴充圖示時，取得目前分頁的擷取權限（tabCapture 只允許對已授予 activeTab 的分頁取得串流）。 / Grants access to the current tab when the user clicks the toolbar icon; tabCapture requires activeTab on the target tab. |

**遠端程式碼（Remote code）**：選「No, I am not using remote code」。所有 JS 都打包在擴充內。

**資料使用（Data usage）**
- 建議勾選「網站內容（Website content）」：擴充會在本機處理分頁的聲音。官方 FAQ 要求即使只在本機處理也要揭露。
- 其他類別（個人身分資訊、驗證資訊、瀏覽紀錄、位置等）都不勾。
- 三個認證聲明全部勾選：不出售或轉移資料給第三方、不用於與單一用途無關的用途、不用於信用評估。

**隱私權政策網址**：https://wyp8711.github.io/ChromeAudioDynamicsCompressor/privacy.html
（送審前請先在 privacy.html 填好聯絡信箱與生效日期）

---

## 3. Distribution 分頁
- 付費：免費
- 可見度：公開
- 地區：所有地區（或依需要選擇）

---

## 4. 之後若在 popup 啟用廣告
1.2.0 的上架包已把 popup 廣告版位關閉（`sponsor.json` 的 `enabled: false`），所以這次不需要揭露廣告。日後要開啟時：
1. 把 `sponsor.json` 改成實際內容並設 `enabled: true`。
2. 在詳細說明加上：「本擴充的設定視窗底部可能顯示一則標示為『廣告』的內容，可隨時在設定中關閉。」
3. 更新隱私權政策，並重新送審。
