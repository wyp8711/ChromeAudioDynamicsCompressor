import { HELP_URL } from './config.js';
import { PRESETS, RANGES, presetSettings, EQ_BANDS, EQ_PRESETS, EQ_RANGE, eqPresetSettings, defaultSettings, clampSettings, USER_PRESET_LIMIT, USER_PRESET_NAME_MAX } from './presets.js';

const $ = (id) => document.getElementById(id);
let tabId = null;
let state = { enabled: false, settings: defaultSettings() };
let meterTimer = null;

const send = (type, extra = {}) =>
  chrome.runtime.sendMessage({ target: 'background', type, tabId, ...extra });

function showError(msg) {
  const el = $('error');
  el.textContent = msg || '';
  el.hidden = !msg;
}

function friendlyError(e) {
  const s = String(e || '');
  if (/chrome:\/\/|Chrome pages|cannot be captured|Extension has not been invoked/i.test(s))
    return '這個分頁無法擷取音訊（例如 chrome:// 頁面或商店頁面），或需要重新點一次擴充圖示。';
  if (/active stream|already/i.test(s))
    return '這個分頁正被其他程式擷取（例如視訊會議分享分頁），暫時無法開啟。';
  return '開啟失敗：' + s;
}

// ---- UI 建立 ----
function buildSelect(id, presets) {
  const sel = $(id);
  for (const [key, p] of Object.entries(presets)) {
    const o = document.createElement('option');
    o.value = key; o.textContent = p.label;
    sel.append(o);
  }
  const custom = document.createElement('option');
  custom.value = 'custom'; custom.textContent = '自訂';
  sel.append(custom);
}

function buildEqSliders() {
  const box = $('eqSliders');
  EQ_BANDS.forEach((b, i) => {
    const band = document.createElement('div');
    band.className = 'band';
    const db = document.createElement('span');
    db.className = 'db'; db.id = `eqv-${i}`;
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', id: `eq-${i}`, min: EQ_RANGE.min, max: EQ_RANGE.max, step: EQ_RANGE.step });
    input.title = b.label;
    input.addEventListener('input', () => {
      const eq = [...state.settings.eq];
      eq[i] = Number(input.value);
      state.settings = { ...state.settings, eq, eqPreset: 'custom' };
      render();
      pushSettings();
    });
    input.addEventListener('dblclick', () => { input.value = 0; input.dispatchEvent(new Event('input')); });
    const name = document.createElement('span');
    name.textContent = b.label;
    band.append(db, input, name);
    box.append(band);
  });
}

function fmt(key, v) {
  const r = RANGES[key];
  if (key === 'attack' || key === 'release') return `${Math.round(v * 1000)} ms`;
  if (key === 'ratio') return `${v}${r.unit}`;
  return `${v} ${r.unit}`;
}

function buildSliders() {
  const box = $('sliders');
  for (const [key, r] of Object.entries(RANGES)) {
    const row = document.createElement('div');
    row.className = 'row';
    const head = document.createElement('div');
    head.className = 'head';
    const name = document.createElement('span'); name.textContent = r.label;
    const val = document.createElement('span'); val.id = `val-${key}`;
    head.append(name, val);
    const input = document.createElement('input');
    Object.assign(input, { type: 'range', id: `in-${key}`, min: r.min, max: r.max, step: r.step });
    input.addEventListener('input', () => {
      state.settings = { ...state.settings, [key]: Number(input.value), preset: 'custom' };
      render();
      pushSettings();
    });
    row.append(head, input);
    box.append(row);
  }
}

function render() {
  $('enabled').checked = state.enabled;
  $('preset').value = state.settings.preset in PRESETS ? state.settings.preset : 'custom';
  $('eqPreset').value = state.settings.eqPreset in EQ_PRESETS ? state.settings.eqPreset : 'custom';
  state.settings.eq.forEach((g, i) => {
    $(`eq-${i}`).value = g;
    $(`eqv-${i}`).textContent = (g > 0 ? '+' : '') + g;
  });
  for (const key of Object.keys(RANGES)) {
    $(`in-${key}`).value = state.settings[key];
    $(`val-${key}`).textContent = fmt(key, state.settings[key]);
  }
}

// ---- 動作 ----
let pushTimer = null;
function pushSettings({ keepUserPreset = false } = {}) {
  if (!keepUserPreset) $('userPreset').value = '';
  updateDeleteButton();
  if (!state.enabled) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => send('update', { settings: state.settings }), 30);
}

async function toggle(on) {
  showError('');
  const res = await send(on ? 'enable' : 'disable', { settings: state.settings });
  if (!res?.ok) {
    showError(friendlyError(res?.error));
    state.enabled = false;
  } else {
    state = { enabled: res.enabled, settings: res.settings };
  }
  render();
  syncMeter();
}

function syncMeter() {
  clearInterval(meterTimer);
  const bar = $('grBar'), text = $('grText');
  if (!state.enabled) { bar.style.width = '0'; text.textContent = '未開啟'; return; }
  meterTimer = setInterval(async () => {
    const r = await send('getMeter');
    const db = Math.abs(Number(r?.reduction) || 0);
    bar.style.width = `${Math.min(100, (db / 24) * 100)}%`;
    text.textContent = `-${db.toFixed(1)} dB`;
  }, 100);
}

// ---- 贊助版位（只讀打包在擴充內的 JSON，不載入遠端程式碼）----
async function setupSponsor() {
  const { showSponsor = true } = await chrome.storage.local.get('showSponsor');
  $('showSponsor').checked = showSponsor;
  $('showSponsor').addEventListener('change', async (e) => {
    await chrome.storage.local.set({ showSponsor: e.target.checked });
    $('sponsor').hidden = !e.target.checked;
  });
  try {
    const data = await (await fetch(chrome.runtime.getURL('sponsor.json'))).json();
    if (!data.enabled || !/^https:\/\//.test(data.url)) return;
    $('sponsorLabel').textContent = data.label || '廣告';
    $('sponsorLink').textContent = data.text;
    $('sponsorLink').addEventListener('click', (ev) => {
      ev.preventDefault();
      chrome.tabs.create({ url: data.url });
    });
    $('sponsor').hidden = !showSponsor;
    $('showSponsorRow').hidden = false;
  } catch { /* 沒有贊助內容就不顯示 */ }
}

// ---- 我的預設（存在 storage.local，只在本機）----
let userPresets = {};

async function loadUserPresets() {
  const { userPresets: saved = {} } = await chrome.storage.local.get('userPresets');
  userPresets = saved && typeof saved === 'object' ? saved : {};
  const sel = $('userPreset');
  const current = sel.value;
  sel.replaceChildren();
  const names = Object.keys(userPresets).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  const ph = document.createElement('option');
  ph.value = '';
  ph.textContent = names.length ? '選擇已儲存的設定…' : '（尚未儲存）';
  sel.append(ph);
  for (const name of names) {
    const o = document.createElement('option');
    o.value = name; o.textContent = name;
    sel.append(o);
  }
  sel.value = names.includes(current) ? current : '';
  updateDeleteButton();
}

function updateDeleteButton() {
  $('deleteUserPreset').disabled = !$('userPreset').value;
}

let msgTimer = null;
function userMsg(text) {
  const el = $('userPresetMsg');
  el.textContent = text; el.hidden = !text;
  clearTimeout(msgTimer);
  if (text) msgTimer = setTimeout(() => { el.hidden = true; }, 2500);
}

function setupUserPresets() {
  loadUserPresets();
  $('userPreset').addEventListener('change', (e) => {
    const p = userPresets[e.target.value];
    updateDeleteButton();
    if (!p) return;
    state.settings = clampSettings(p);
    render();
    pushSettings({ keepUserPreset: true });
  });
  $('saveUserPreset').addEventListener('click', async () => {
    const name = $('userPresetName').value.trim().slice(0, USER_PRESET_NAME_MAX);
    if (!name) { userMsg('請先輸入名稱。'); $('userPresetName').focus(); return; }
    const exists = Object.hasOwn(userPresets, name);
    if (!exists && Object.keys(userPresets).length >= USER_PRESET_LIMIT) {
      userMsg(`最多只能儲存 ${USER_PRESET_LIMIT} 組，請先刪除不用的。`); return;
    }
    userPresets = { ...userPresets, [name]: clampSettings(state.settings) };
    await chrome.storage.local.set({ userPresets });
    await loadUserPresets();
    $('userPreset').value = name;
    updateDeleteButton();
    $('userPresetName').value = '';
    userMsg(exists ? `已更新「${name}」` : `已儲存「${name}」`);
  });
  $('userPresetName').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('saveUserPreset').click(); });
  $('deleteUserPreset').addEventListener('click', async () => {
    const name = $('userPreset').value;
    if (!name) return;
    const { [name]: _removed, ...rest } = userPresets;
    userPresets = rest;
    await chrome.storage.local.set({ userPresets });
    await loadUserPresets();
    userMsg(`已刪除「${name}」`);
  });
}

async function init() {
  buildSelect('preset', PRESETS);
  buildSelect('eqPreset', EQ_PRESETS);
  buildEqSliders();
  buildSliders();
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  tabId = tab?.id ?? null;
  $('tabTitle').textContent = tab?.title || '';

  const res = await send('getState');
  if (res?.ok) state = { enabled: res.enabled, settings: res.settings };
  render();
  syncMeter();

  $('enabled').addEventListener('change', (e) => toggle(e.target.checked));
  $('preset').addEventListener('change', (e) => {
    if (e.target.value === 'custom') return;
    state.settings = { ...state.settings, ...presetSettings(e.target.value) };
    render();
    pushSettings();
  });
  $('eqPreset').addEventListener('change', (e) => {
    if (e.target.value === 'custom') return;
    state.settings = { ...state.settings, ...eqPresetSettings(e.target.value) };
    render();
    pushSettings();
  });
  $('saveDefaults').addEventListener('click', async () => {
    await send('saveDefaults', { settings: state.settings });
    $('saveDefaults').textContent = '已儲存 ✓';
    setTimeout(() => ($('saveDefaults').textContent = '設為新分頁的預設值'), 1200);
  });
  setupSponsor();
  setupUserPresets();
  if (/^https:\/\//.test(HELP_URL)) {
    $('helpLink').hidden = false;
    $('helpLink').addEventListener('click', (e) => { e.preventDefault(); chrome.tabs.create({ url: HELP_URL }); });
  }
}

init();
