function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) return { h: 0, s: 0, l };

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;

  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;

  return { h, s, l };
}

function hslToHex(h, s, l) {
  const hue2rgb = (p, q, t) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const r = Math.round(hue2rgb(p, q, h + 1 / 3) * 255);
  const g = Math.round(hue2rgb(p, q, h) * 255);
  const b = Math.round(hue2rgb(p, q, h - 1 / 3) * 255);

  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function extractAccentColor(canvas) {
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = 48;
  sampleCanvas.height = 27;
  const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  sCtx.drawImage(canvas, 0, 0, 48, 27);

  const { data } = sCtx.getImageData(0, 0, 48, 27);
  const buckets = new Map();

  for (let i = 0; i < data.length; i += 4) {
    const { h, s, l } = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    if (s < 0.2 || l < 0.2 || l > 0.85) continue;

    const hueKey = Math.round(h * 24) % 24;
    const weight = s * (1 - Math.abs(l - 0.55));
    const entry = buckets.get(hueKey) || { score: 0, hSum: 0, sSum: 0, count: 0 };

    entry.score += weight;
    entry.hSum += h;
    entry.sSum += s;
    entry.count += 1;
    buckets.set(hueKey, entry);
  }

  let best = null;
  for (const entry of buckets.values()) {
    if (!best || entry.score > best.score) best = entry;
  }

  if (!best || best.count === 0) return '#e4e4e7';

  const avgH = best.hSum / best.count;
  const boostedS = Math.min(0.88, Math.max(0.55, best.sSum / best.count));
  return hslToHex(avgH, boostedS, 0.66);
}

function buildSnapshotsFromSource(source, width, height) {
  const posterScale = width > 1280 ? 1280 / width : 1;
  const posterCanvas = document.createElement('canvas');
  posterCanvas.width = Math.max(1, Math.round(width * posterScale));
  posterCanvas.height = Math.max(1, Math.round(height * posterScale));
  posterCanvas.getContext('2d').drawImage(source, 0, 0, posterCanvas.width, posterCanvas.height);
  const posterDataUrl = posterCanvas.toDataURL('image/webp', 0.72);

  const thumbScale = width > 320 ? 320 / width : 1;
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = Math.max(1, Math.round(width * thumbScale));
  thumbCanvas.height = Math.max(1, Math.round(height * thumbScale));
  thumbCanvas.getContext('2d').drawImage(posterCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const thumbDataUrl = thumbCanvas.toDataURL('image/webp', 0.68);

  const accentColor = extractAccentColor(thumbCanvas);
  return { posterDataUrl, thumbDataUrl, accentColor };
}

export function validateMediaFile(file) {
  if (!file) {
    return { valid: false, error: 'Tidak ada file yang dipilih.' };
  }

  if (file.type === 'image/gif') {
    return { valid: true };
  }

  if (!file.type || !file.type.startsWith('video/')) {
    return { valid: false, error: 'Format file harus berupa video (.mp4, .webm, .ogg) atau .gif.' };
  }

  const probe = document.createElement('video');
  if (!probe.canPlayType(file.type)) {
    return {
      valid: false,
      error: `Codec video (${file.type}) tidak didukung browser ini. Gunakan MP4 (H.264), WebM, atau GIF.`,
    };
  }

  return { valid: true };
}

export async function processMediaAsset(file) {
  const objectUrl = URL.createObjectURL(file);

  if (file.type === 'image/gif') {
    const img = new Image();
    img.src = objectUrl;

    try {
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Gagal membaca file GIF.'));
      });

      const { posterDataUrl, thumbDataUrl, accentColor } = buildSnapshotsFromSource(
        img,
        img.naturalWidth,
        img.naturalHeight
      );

      return {
        mediaType: 'gif',
        posterDataUrl,
        thumbDataUrl,
        accentColor,
        meta: {
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type,
          width: img.naturalWidth,
          height: img.naturalHeight,
          duration: 0,
          updatedAt: Date.now(),
        },
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const video = document.createElement('video');
  video.preload = 'metadata';
  video.muted = true;
  video.playsInline = true;
  video.src = objectUrl;

  try {
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(new Error('Gagal membaca metadata video.'));
    });

    video.currentTime = video.duration > 0 ? Math.min(0.1, video.duration / 2) : 0;

    await new Promise((resolve, reject) => {
      video.onseeked = resolve;
      video.onerror = () => reject(new Error('Gagal memproses frame awal video.'));
    });

    const { posterDataUrl, thumbDataUrl, accentColor } = buildSnapshotsFromSource(
      video,
      video.videoWidth,
      video.videoHeight
    );

    return {
      mediaType: 'video',
      posterDataUrl,
      thumbDataUrl,
      accentColor,
      meta: {
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        width: video.videoWidth,
        height: video.videoHeight,
        duration: Math.round(video.duration || 0),
        updatedAt: Date.now(),
      },
    };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

export function validateAudioFile(file) {
  if (!file) {
    return { valid: false, error: 'Tidak ada file audio yang dipilih.' };
  }

  if (!file.type || !file.type.startsWith('audio/')) {
    return { valid: false, error: 'Format file harus berupa audio (.mp3, .wav, .ogg, .m4a).' };
  }

  const probe = document.createElement('audio');
  if (!probe.canPlayType(file.type)) {
    return {
      valid: false,
      error: `Format audio (${file.type}) tidak didukung oleh browser ini.`,
    };
  }

  return { valid: true };
}

export async function processAudioAsset(file) {
  const objectUrl = URL.createObjectURL(file);
  const audio = new Audio();
  audio.preload = 'metadata';
  audio.src = objectUrl;

  try {
    await new Promise((resolve, reject) => {
      audio.onloadedmetadata = resolve;
      audio.onerror = () => reject(new Error('Gagal membaca metadata file audio.'));
    });

    return {
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      duration: Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0,
      updatedAt: Date.now(),
    };
  } finally {
    audio.removeAttribute('src');
    audio.load();
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDuration(totalSeconds) {
  if (!totalSeconds || totalSeconds <= 0) return '00:00';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}