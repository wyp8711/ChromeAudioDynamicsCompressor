import { defaultSettings, clampSettings } from './presets.js';

const OFFSCREEN_URL = 'offscreen.html';
let creatingOffscreen = null;

// ---- 狀態：每個分頁的設定存在 storage.session（瀏覽器關閉即清除） ----
async function getTabs() {
  const { tabs = {} } = await chrome.storage.session.get('tabs');
  return tabs;
}
async function setTab(tabId, value) {
  const tabs = await getTabs();
  if (value) tabs[tabId] = value; else delete tabs[tabId];
  await chrome.storage.session.set({ tabs });
  return tabs;
}
async function getDefaults() {
  const { defaults } = await chrome.storage.local.get('defaults');
  return defaults ? clampSettings(defaults) : defaultSettings();
}

// ---- offscreen document：實際處理音訊的地方 ----
async function hasOffscreen() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [chrome.runtime.getURL(OFFSCREEN_URL)]
  });
  return contexts.length > 0;
}
async function ensureOffscreen() {
  if (await hasOffscreen()) return;
  if (!creatingOffscreen) {
    creatingOffscreen = chrome.offscreen.createDocument({
      url: OFFSCREEN_URL,
      reasons: ['USER_MEDIA'],
      justification: '擷取分頁音訊並套用動態範圍壓縮後播放'
    }).finally(() => { creatingOffscreen = null; });
  }
  await creatingOffscreen;
}
async function closeOffscreenIfIdle() {
  const tabs = await getTabs();
  if (Object.keys(tabs).length === 0 && await hasOffscreen()) {
    await chrome.offscreen.closeDocument();
  }
}
function toOffscreen(msg) {
  return chrome.runtime.sendMessage({ target: 'offscreen', ...msg });
}

async function setBadge(tabId, on) {
  try {
    await chrome.action.setBadgeText({ tabId, text: on ? 'ON' : '' });
    if (on) await chrome.action.setBadgeBackgroundColor({ tabId, color: '#2e7d32' });
  } catch { /* 分頁可能已關閉 */ }
}

// ---- 開關 ----
async function enable(tabId, settings) {
  const tabs = await getTabs();
  const s = clampSettings(settings ?? await getDefaults());
  if (tabs[tabId]) return update(tabId, s);

  // 需在使用者點擊擴充（popup 開啟）後呼叫，否則 Chrome 會拒絕
  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
  await ensureOffscreen();
  const res = await toOffscreen({ type: 'start', tabId, streamId, settings: s });
  if (!res?.ok) throw new Error(res?.error || '無法啟動音訊處理');
  await setTab(tabId, s);
  await setBadge(tabId, true);
  return { enabled: true, settings: s };
}

async function disable(tabId) {
  if (await hasOffscreen()) await toOffscreen({ type: 'stop', tabId });
  await setTab(tabId, null);
  await setBadge(tabId, false);
  await closeOffscreenIfIdle();
  return { enabled: false, settings: await getDefaults() };
}

async function update(tabId, settings) {
  const s = clampSettings(settings);
  const tabs = await getTabs();
  if (!tabs[tabId]) return { enabled: false, settings: s };
  await toOffscreen({ type: 'update', tabId, settings: s });
  await setTab(tabId, s);
  return { enabled: true, settings: s };
}

async function getState(tabId) {
  const tabs = await getTabs();
  // 若 offscreen 已不存在（例如被 Chrome 關閉），清掉殘留狀態
  if (tabs[tabId] && !(await hasOffscreen())) {
    await setTab(tabId, null);
    await setBadge(tabId, false);
    return { enabled: false, settings: tabs[tabId] };
  }
  return tabs[tabId]
    ? { enabled: true, settings: tabs[tabId] }
    : { enabled: false, settings: await getDefaults() };
}

// ---- 訊息路由 ----
const handlers = {
  getState: (m) => getState(m.tabId),
  enable: (m) => enable(m.tabId, m.settings),
  disable: (m) => disable(m.tabId),
  update: (m) => update(m.tabId, m.settings),
  saveDefaults: async (m) => { await chrome.storage.local.set({ defaults: clampSettings(m.settings) }); return { ok: true }; },
  getMeter: async (m) => (await hasOffscreen()) ? toOffscreen({ type: 'meter', tabId: m.tabId }) : { reduction: 0 },
  ended: async (m) => { await setTab(m.tabId, null); await setBadge(m.tabId, false); await closeOffscreenIfIdle(); return { ok: true }; }
};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.target !== 'background') return false;
  const h = handlers[msg.type];
  if (!h) return false;
  Promise.resolve(h(msg))
    .then((r) => sendResponse({ ok: true, ...r }))
    .catch((e) => sendResponse({ ok: false, error: String(e?.message || e) }));
  return true;
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const tabs = await getTabs();
  if (tabs[tabId]) await disable(tabId);
});

// 分頁導覽後 badge 可能被重設，重新標示
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status !== 'complete') return;
  const tabs = await getTabs();
  if (tabs[tabId]) await setBadge(tabId, true);
});
