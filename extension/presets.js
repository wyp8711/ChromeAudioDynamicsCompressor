// ---- 壓縮器預設。threshold/knee/makeup 單位為 dB，attack/release 為秒 ----
export const PRESETS = {
  dialog: { label: '對白增強', threshold: -30, knee: 10, ratio: 4, attack: 0.005, release: 0.2, makeup: 2 },
  night: { label: '夜間模式', threshold: -40, knee: 20, ratio: 8, attack: 0.003, release: 0.25, makeup: 4 },
  gentle: { label: '輕度平衡', threshold: -24, knee: 30, ratio: 3, attack: 0.01, release: 0.25, makeup: 3 },
  limiter: { label: '防爆音', threshold: -10, knee: 0, ratio: 20, attack: 0.001, release: 0.1, makeup: 0 },
  stream: { label: '直播增強', threshold: -35, knee: 10, ratio: 15, attack: 0.005, release: 0.2, makeup: 0 }
};
export const DEFAULT_PRESET = 'dialog';

// 使用者自訂預設：一個名稱同時保存 EQ 與壓縮參數
export const USER_PRESET_LIMIT = 30;
export const USER_PRESET_NAME_MAX = 20;

// ---- EQ：5 段，放在壓縮器之前 ----
export const EQ_BANDS = [
  { type: 'lowshelf', freq: 80, label: '80 Hz' },
  { type: 'peaking', freq: 250, q: 1, label: '250 Hz' },
  { type: 'peaking', freq: 1000, q: 1, label: '1 kHz' },
  { type: 'peaking', freq: 3000, q: 1, label: '3 kHz' },
  { type: 'highshelf', freq: 10000, label: '10 kHz' }
];
export const EQ_RANGE = { min: -12, max: 12, step: 0.5 };

// 各段增益（dB），順序同 EQ_BANDS
export const EQ_PRESETS = {
  flat: { label: '平坦（不調整）', gains: [0, 0, 0, 0, 0] },
  voice: { label: '人聲', gains: [-6, -2, 2, 4, 1] },
  bass: { label: '低音增強', gains: [6, 2, 0, 0, 0] },
  treble: { label: '高音清晰', gains: [0, 0, 0, 2, 5] },
  music: { label: '音樂（V 型）', gains: [4, 0, -1, 1, 3] },
  soft: { label: '降低刺耳', gains: [0, 0, 0, -3, -4] },
  stream: { label: '直播增強', gains: [-6, -2, 2, 4, -1.5] }
};
export const DEFAULT_EQ = 'flat';

export function presetSettings(key) {
  const { label, ...params } = PRESETS[key] ?? PRESETS[DEFAULT_PRESET];
  return { preset: key in PRESETS ? key : DEFAULT_PRESET, ...params };
}

export function eqPresetSettings(key) {
  const p = EQ_PRESETS[key] ?? EQ_PRESETS[DEFAULT_EQ];
  return { eqPreset: key in EQ_PRESETS ? key : DEFAULT_EQ, eq: [...p.gains] };
}

export function defaultSettings() {
  return { ...presetSettings(DEFAULT_PRESET), ...eqPresetSettings(DEFAULT_EQ) };
}

// 參數範圍，同時給 popup 滑桿與夾值使用（範圍依 Web Audio 規格）
export const RANGES = {
  threshold: { min: -100, max: 0, step: 1, unit: 'dB', label: '門檻 Threshold' },
  ratio: { min: 1, max: 20, step: 0.5, unit: ':1', label: '比率 Ratio' },
  knee: { min: 0, max: 40, step: 1, unit: 'dB', label: '膝部 Knee' },
  attack: { min: 0, max: 1, step: 0.001, unit: 's', label: '起始 Attack' },
  release: { min: 0, max: 1, step: 0.01, unit: 's', label: '釋放 Release' },
  makeup: { min: 0, max: 24, step: 0.5, unit: 'dB', label: '補償增益 Makeup' }
};

export function clampSettings(s = {}) {
  const def = defaultSettings();
  const out = { ...def, ...s };
  for (const [k, r] of Object.entries(RANGES)) {
    const v = Number(out[k]);
    out[k] = Number.isFinite(v) ? Math.min(r.max, Math.max(r.min, v)) : def[k];
  }
  const eq = Array.isArray(out.eq) ? out.eq : def.eq;
  out.eq = EQ_BANDS.map((_, i) => {
    const v = Number(eq[i]);
    return Number.isFinite(v) ? Math.min(EQ_RANGE.max, Math.max(EQ_RANGE.min, v)) : 0;
  });
  if (!(out.eqPreset in EQ_PRESETS) && out.eqPreset !== 'custom') out.eqPreset = 'custom';
  return out;
}
