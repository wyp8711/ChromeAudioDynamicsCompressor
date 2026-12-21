# 說明網站部署

靜態網站（index.html 使用說明、privacy.html 隱私權政策），用來放 AdSense 廣告。
**不要**把這些頁面打包進擴充：擴充內的頁面屬於 Chrome Web Store 的「Product」，不能放 AdSense。

## 部署到 GitHub Pages
1. Repo 需為 **public**（免費方案的 GitHub Pages 需要 public repo）。
2. 本 repo 已把網站放在 `/docs`。
3. Repo → Settings → Pages → Source 選 `Deploy from a branch`，分支選 `main`、資料夾 `/docs`。
4. 網址會是 `https://wyp8711.github.io/ChromeAudioDynamicsCompressor/`。把它填進擴充的 `config.js` 的 `HELP_URL`。

## 啟用 AdSense
1. 申請 AdSense 並新增網站。
2. AdSense 程式碼（ca-pub-9317329614948574）已放在 index.html 與 privacy.html 的 `<head>`。
3. 審核通過後，在 AdSense 後台建立廣告單元，把 `ad-placeholder` 換成廣告單元程式碼。
4. 更新 privacy.html 的聯絡信箱與生效日期。

## 廣告標籤
AdSense 只允許把廣告標示為「Advertisements」或「Sponsored Links」（本站用中文「廣告」），
也不允許任何引導使用者點擊的文字，所以廣告旁不要加其他說明文字。
