const CACHE_KEY = 'auratab_fast_cache_v1';

const ALLOWED_SEARCH_ENGINES = new Set(['google', 'duckduckgo', 'bing', 'youtube']);
const ALLOWED_CLOCK_FORMATS = new Set(['24h', '12h']);
const ALLOWED_CLOCK_FONTS = new Set(['sans', 'serif', 'mono']);
const ALLOWED_CLOCK_SIZES = new Set(['sm', 'md', 'lg']);
const ALLOWED_PARTICLE_PRESETS = new Set(['none', 'fireflies', 'rain', 'snow', 'petals']);
const ALLOWED_AMBIENT_SOUNDS = new Set(['off', 'rain', 'brown', 'wind']);
const ALLOWED_PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5];

export const DEFAULT_QUICK_LINKS = [
  { id: 'ql_1', title: 'YouTube', url: 'https://www.youtube.com' },
  { id: 'ql_2', title: 'GitHub', url: 'https://github.com' },
  { id: 'ql_3', title: 'Gmail', url: 'https://mail.google.com' },
];

export const DEFAULT_SETTINGS = {
  dimming: 35,
  blur: 0,
  playbackRate: 1,
  isMuted: true,
  zenMode: false,
  adaptiveTheme: true,
  autoShuffle: false,
  showSearch: true,
  searchEngine: 'google',
  clockFormat: '24h',
  clockFont: 'sans',
  clockSize: 'md',
  particlePreset: 'none',
  particleDensity: 50,
  parallax: 8,
  audioVisualizer: true,
  ambientSound: 'off',
  ambientVolume: 35,
  customAudioEnabled: true,
  customAudioVolume: 70,
  customAudioLoop: true,
  customAudioPauseOnHidden: false,
  showQuickLinks: true,
  quickLinks: DEFAULT_QUICK_LINKS,
  showPomodoro: false,
  batterySaver: true,
};

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.min(max, Math.max(min, num)) : fallback;
}

function sanitizeQuickLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return DEFAULT_QUICK_LINKS;

  return rawLinks
    .filter((item) => item && typeof item.url === 'string' && /^https?:\/\//i.test(item.url.trim()))
    .slice(0, 8)
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id ? item.id : `ql_imp_${idx}_${Date.now()}`,
      title: typeof item.title === 'string' && item.title.trim() ? item.title.trim().slice(0, 40) : 'Link',
      url: item.url.trim(),
    }));
}

function sanitizeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rate = Number(src.playbackRate);

  return {
    dimming: clampNumber(src.dimming, 0, 80, DEFAULT_SETTINGS.dimming),
    blur: clampNumber(src.blur, 0, 20, DEFAULT_SETTINGS.blur),
    playbackRate: ALLOWED_PLAYBACK_RATES.includes(rate) ? rate : DEFAULT_SETTINGS.playbackRate,
    isMuted: typeof src.isMuted === 'boolean' ? src.isMuted : DEFAULT_SETTINGS.isMuted,
    zenMode: false,
    adaptiveTheme:
      typeof src.adaptiveTheme === 'boolean' ? src.adaptiveTheme : DEFAULT_SETTINGS.adaptiveTheme,
    autoShuffle:
      typeof src.autoShuffle === 'boolean' ? src.autoShuffle : DEFAULT_SETTINGS.autoShuffle,
    showSearch: typeof src.showSearch === 'boolean' ? src.showSearch : DEFAULT_SETTINGS.showSearch,
    searchEngine: ALLOWED_SEARCH_ENGINES.has(src.searchEngine)
      ? src.searchEngine
      : DEFAULT_SETTINGS.searchEngine,
    clockFormat: ALLOWED_CLOCK_FORMATS.has(src.clockFormat)
      ? src.clockFormat
      : DEFAULT_SETTINGS.clockFormat,
    clockFont: ALLOWED_CLOCK_FONTS.has(src.clockFont)
      ? src.clockFont
      : DEFAULT_SETTINGS.clockFont,
    clockSize: ALLOWED_CLOCK_SIZES.has(src.clockSize)
      ? src.clockSize
      : DEFAULT_SETTINGS.clockSize,
    particlePreset: ALLOWED_PARTICLE_PRESETS.has(src.particlePreset)
      ? src.particlePreset
      : DEFAULT_SETTINGS.particlePreset,
    particleDensity: clampNumber(src.particleDensity, 10, 100, DEFAULT_SETTINGS.particleDensity),
    parallax: clampNumber(src.parallax, 0, 20, DEFAULT_SETTINGS.parallax),
    audioVisualizer:
      typeof src.audioVisualizer === 'boolean'
        ? src.audioVisualizer
        : DEFAULT_SETTINGS.audioVisualizer,
    ambientSound: ALLOWED_AMBIENT_SOUNDS.has(src.ambientSound)
      ? src.ambientSound
      : DEFAULT_SETTINGS.ambientSound,
    ambientVolume: clampNumber(src.ambientVolume, 5, 100, DEFAULT_SETTINGS.ambientVolume),
    customAudioEnabled:
      typeof src.customAudioEnabled === 'boolean'
        ? src.customAudioEnabled
        : DEFAULT_SETTINGS.customAudioEnabled,
    customAudioVolume: clampNumber(
      src.customAudioVolume,
      0,
      100,
      DEFAULT_SETTINGS.customAudioVolume
    ),
    customAudioLoop:
      typeof src.customAudioLoop === 'boolean'
        ? src.customAudioLoop
        : DEFAULT_SETTINGS.customAudioLoop,
    customAudioPauseOnHidden:
      typeof src.customAudioPauseOnHidden === 'boolean'
        ? src.customAudioPauseOnHidden
        : DEFAULT_SETTINGS.customAudioPauseOnHidden,
    showQuickLinks:
      typeof src.showQuickLinks === 'boolean'
        ? src.showQuickLinks
        : DEFAULT_SETTINGS.showQuickLinks,
    quickLinks: sanitizeQuickLinks(src.quickLinks),
    showPomodoro:
      typeof src.showPomodoro === 'boolean' ? src.showPomodoro : DEFAULT_SETTINGS.showPomodoro,
    batterySaver:
      typeof src.batterySaver === 'boolean' ? src.batterySaver : DEFAULT_SETTINGS.batterySaver,
  };
}

export function readFastCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) {
      return {
        activeVideoId: '',
        activeMediaType: 'video',
        hasActiveVideo: false,
        posterDataUrl: '',
        accentColor: '#ffffff',
        settings: { ...DEFAULT_SETTINGS },
      };
    }

    const parsed = JSON.parse(raw);
    return {
      activeVideoId: typeof parsed.activeVideoId === 'string' ? parsed.activeVideoId : '',
      activeMediaType: parsed.activeMediaType === 'gif' ? 'gif' : 'video',
      hasActiveVideo: Boolean(parsed.hasActiveVideo && parsed.posterDataUrl),
      posterDataUrl: typeof parsed.posterDataUrl === 'string' ? parsed.posterDataUrl : '',
      accentColor: typeof parsed.accentColor === 'string' ? parsed.accentColor : '#ffffff',
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        quickLinks: Array.isArray(parsed.settings?.quickLinks)
          ? parsed.settings.quickLinks
          : DEFAULT_QUICK_LINKS,
      },
    };
  } catch {
    return {
      activeVideoId: '',
      activeMediaType: 'video',
      hasActiveVideo: false,
      posterDataUrl: '',
      accentColor: '#ffffff',
      settings: { ...DEFAULT_SETTINGS },
    };
  }
}

export function writeFastCache(patch) {
  const current = readFastCache();
  const next = {
    ...current,
    ...patch,
    settings: {
      ...current.settings,
      ...(patch.settings || {}),
    },
  };

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ ...next, posterDataUrl: '' })
    );
  }

  return next;
}

export function clearFastCache() {
  return writeFastCache({
    activeVideoId: '',
    activeMediaType: 'video',
    hasActiveVideo: false,
    posterDataUrl: '',
    accentColor: '#ffffff',
  });
}

export function exportSettingsJson() {
  const current = readFastCache();
  const payload = {
    app: 'AuraTab',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    settings: current.settings,
  };
  return JSON.stringify(payload, null, 2);
}

export function importSettingsFromJson(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File bukan format JSON yang valid.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Struktur file konfigurasi tidak dikenali.');
  }

  if (parsed.app && parsed.app !== 'AuraTab') {
    throw new Error('File JSON ini bukan cadangan pengaturan AuraTab.');
  }

  const candidateSettings =
    parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : parsed;

  const hasKnownKey = Object.keys(DEFAULT_SETTINGS).some((key) => key in candidateSettings);
  if (!hasKnownKey) {
    throw new Error('Tidak ditemukan data pengaturan AuraTab di dalam file.');
  }

  const sanitized = sanitizeSettings(candidateSettings);
  return writeFastCache({ settings: sanitized });
}