import React, { useEffect, useRef, useState } from 'react';
import { enable, disable, isEnabled } from '@tauri-apps/plugin-autostart';
import {
  AlertCircle,
  BatteryCharging,
  Check,
  Download,
  EyeOff,
  FileUp,
  HardDrive,
  Headphones,
  Music,
  Palette,
  Power,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { exportSettingsJson } from '../engine/fastCache.js';
import { formatBytes, formatDuration } from '../engine/mediaProcessor.js';

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5];
const FONT_OPTIONS = [
  { key: 'sans', label: 'Sans' },
  { key: 'serif', label: 'Serif' },
  { key: 'mono', label: 'Mono' },
];
const SIZE_OPTIONS = [
  { key: 'sm', label: 'Kecil' },
  { key: 'md', label: 'Sedang' },
  { key: 'lg', label: 'Besar' },
];
const PARTICLE_OPTIONS = [
  { key: 'none', label: 'Mati' },
  { key: 'fireflies', label: 'Kunang' },
  { key: 'rain', label: 'Hujan' },
  { key: 'snow', label: 'Salju' },
  { key: 'petals', label: 'Kelopak' },
];
const AMBIENT_OPTIONS = [
  { key: 'off', label: 'Mati' },
  { key: 'rain', label: 'Hujan' },
  { key: 'brown', label: 'Deep' },
  { key: 'wind', label: 'Angin' },
];

export default function SettingsDrawer({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onImportSettings,
  wallpapers,
  activeVideoId,
  activeMediaType,
  accentColor,
  onSelectWallpaper,
  onUploadVideo,
  onRemoveWallpaper,
  audioMeta,
  isAudioPlaying,
  onUploadAudio,
  onToggleCustomAudio,
  onRemoveAudio,
  audioError,
  storageInfo,
  batteryStatus,
  isProcessing,
  errorMessage,
}) {
  const fileInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const jsonInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [backupNotice, setBackupNotice] = useState(null);

  const isTauri = typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
  const [autoStart, setAutoStart] = useState(false);
  const [autoStartLoading, setAutoStartLoading] = useState(false);
  const [autoStartError, setAutoStartError] = useState('');

  useEffect(() => {
    if (!isTauri || !isOpen) return;
    isEnabled()
      .then((status) => {
        setAutoStart(Boolean(status));
        setAutoStartError('');
      })
      .catch(() => { });
  }, [isTauri, isOpen]);

  const handleToggleAutoStart = async () => {
    if (!isTauri || autoStartLoading) return;
    setAutoStartLoading(true);
    setAutoStartError('');
    try {
      if (autoStart) {
        await disable();
        setAutoStart(false);
      } else {
        await enable();
        setAutoStart(true);
      }
    } catch (err) {
      setAutoStartError(err?.message || 'Gagal mengubah pengaturan auto-start Windows.');
    } finally {
      setAutoStartLoading(false);
    }
  };

  useEffect(() => {
    if (!backupNotice || backupNotice.type !== 'success') return undefined;
    const timer = setTimeout(() => setBackupNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [backupNotice]);

  if (!isOpen) return null;

  const handleFileSelect = (file) => {
    if (file && !isProcessing) {
      onUploadVideo(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelect(e.dataTransfer.files?.[0]);
  };

  const handleExportJson = () => {
    const jsonString = exportSettingsJson();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateTag = new Date().toISOString().slice(0, 10);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `auratab-settings-${dateTag}.json`;
    anchor.click();
    URL.revokeObjectURL(url);

    setBackupNotice({ type: 'success', text: 'Pengaturan berhasil diekspor ke file JSON.' });
  };

  const handleImportJsonFile = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      onImportSettings(text);
      setBackupNotice({ type: 'success', text: 'Pengaturan berhasil dipulihkan dari JSON.' });
    } catch (err) {
      setBackupNotice({
        type: 'error',
        text: err?.message || 'Gagal mengimpor file pengaturan.',
      });
    }
  };

  const usagePercent =
    storageInfo.quota > 0
      ? Math.min(100, Math.round((storageInfo.usage / storageInfo.quota) * 100))
      : 0;

  return (
    <aside
      aria-label="Pengaturan Wallpaper"
      className="fixed top-4 right-4 bottom-4 z-30 flex w-84 sm:w-96 flex-col rounded-2xl border border-white/15 bg-zinc-950/85 text-zinc-100 shadow-2xl backdrop-blur-xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <h2 className="text-sm font-semibold tracking-wide">Kustomisasi AuraTab</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pengaturan"
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="thin-scrollbar flex-1 space-y-6 overflow-y-auto px-5 py-5 text-sm">
        {/* Galeri & Upload Video / GIF */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Galeri Media ({wallpapers.length})
            </span>
            {wallpapers.length > 1 && (
              <button
                type="button"
                onClick={() => onUpdateSettings({ autoShuffle: !settings.autoShuffle })}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition ${settings.autoShuffle
                    ? 'bg-(--accent-color) text-zinc-950'
                    : 'bg-white/10 text-zinc-300 hover:bg-white/15'
                  }`}
              >
                <Shuffle className="h-3 w-3" />
                <span>Auto-Shuffle</span>
              </button>
            )}
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-4 text-center transition ${isDragging
                ? 'border-(--accent-color) bg-white/15'
                : 'border-white/20 bg-white/5 hover:border-white/40 hover:bg-white/10'
              }`}
          >
            <Upload className="h-4 w-4 text-zinc-300" />
            <p className="mt-1.5 text-xs font-medium text-zinc-200">
              {isProcessing ? 'Memproses & mengekstrak warna...' : 'Tambah video atau GIF ke galeri'}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-400">MP4, WebM, OGG, GIF (Drag & Drop)</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/webm,video/ogg,image/gif,video/*"
              className="hidden"
              onChange={(e) => {
                handleFileSelect(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {wallpapers.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {wallpapers.map((item) => {
                const isActive = item.id === activeVideoId;
                const isItemGif = item.mediaType === 'gif' || item.meta?.mimeType === 'image/gif';
                const previewSrc = item.thumbDataUrl || item.posterDataUrl;
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelectWallpaper(item)}
                    className={`group relative aspect-video cursor-pointer overflow-hidden rounded-xl border-2 bg-zinc-900 transition ${isActive
                        ? 'border-(--accent-color) shadow-md'
                        : 'border-white/10 hover:border-white/35'
                      }`}
                  >
                    {previewSrc && (
                      <img
                        src={previewSrc}
                        alt={item.meta?.fileName || 'Wallpaper'}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    {isActive && (
                      <span className="absolute top-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-(--accent-color) text-zinc-950 shadow">
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </span>
                    )}
                    {isItemGif && !isActive && (
                      <span className="absolute top-1.5 left-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-zinc-200 backdrop-blur-sm">
                        GIF
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveWallpaper(item.id);
                      }}
                      title="Hapus dari galeri"
                      className="absolute top-1.5 right-1.5 rounded-lg bg-black/60 p-1 text-zinc-300 opacity-0 backdrop-blur-sm hover:bg-red-500/80 hover:text-white group-hover:opacity-100 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <div className="absolute right-2 bottom-1.5 left-2">
                      <p className="truncate text-[11px] font-medium text-white">
                        {item.meta?.fileName || 'Media Lokal'}
                      </p>
                      <p className="text-[10px] text-zinc-300">
                        {formatBytes(item.meta?.fileSize || 0)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Audio & Pengganti Suara Video */}
        <section className="space-y-4 border-t border-white/10 pt-5">
          <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
            <Headphones className="h-3.5 w-3.5 text-(--accent-color)" />
            Audio & Musik Latar
          </span>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-300">Audio Kustom (Pengganti Suara Video)</span>
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white hover:border-(--accent-color) transition"
              >
                <Upload className="h-3 w-3" />
                <span>{audioMeta ? 'Ganti Audio' : 'Pilih Audio'}</span>
              </button>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadAudio(file);
                  e.target.value = '';
                }}
              />
            </div>

            {audioError && (
              <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{audioError}</span>
              </div>
            )}

            {audioMeta && (
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Music className="h-4 w-4 shrink-0 text-(--accent-color)" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-zinc-100">
                        {audioMeta.fileName}
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        {formatDuration(audioMeta.duration)} • {formatBytes(audioMeta.fileSize)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={onToggleCustomAudio}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${isAudioPlaying
                          ? 'bg-(--accent-color) text-zinc-950'
                          : 'bg-white/10 text-zinc-300 hover:bg-white/15'
                        }`}
                    >
                      {isAudioPlaying ? 'Putar' : 'Jeda'}
                    </button>
                    <button
                      type="button"
                      onClick={onRemoveAudio}
                      title="Hapus audio kustom"
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-500/20 hover:text-red-300 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-zinc-400">Volume Audio Kustom</span>
                    <span className="tabular-nums text-zinc-300">{settings.customAudioVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.customAudioVolume}
                    onChange={(e) =>
                      onUpdateSettings({ customAudioVolume: Number(e.target.value) })
                    }
                    className="w-full"
                  />
                </div>

                <div className="flex items-center justify-between pt-0.5 text-[11px]">
                  <span className="text-zinc-400">Jeda audio saat pindah tab</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        customAudioPauseOnHidden: !settings.customAudioPauseOnHidden,
                      })
                    }
                    className={`rounded-md px-2 py-0.5 font-medium transition ${settings.customAudioPauseOnHidden
                        ? 'bg-(--accent-color) text-zinc-950'
                        : 'bg-white/10 text-zinc-300'
                      }`}
                  >
                    {settings.customAudioPauseOnHidden ? 'Ya' : 'Tidak'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {activeMediaType !== 'gif' && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-300">Suara Asli Video</span>
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !settings.isMuted;
                  onUpdateSettings({
                    isMuted: nextMuted,
                    ...(nextMuted ? {} : { customAudioEnabled: false }),
                  });
                }}
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10 transition"
              >
                {settings.isMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-zinc-400" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Aktif</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <span className="block text-xs text-zinc-300">Suara Latar Sintetis (Ambient)</span>
            <div className="grid grid-cols-4 gap-1.5">
              {AMBIENT_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onUpdateSettings({ ambientSound: opt.key })}
                  className={`rounded-lg py-1.5 text-xs font-medium transition ${settings.ambientSound === opt.key
                      ? 'bg-(--accent-color) text-zinc-950'
                      : 'bg-white/5 text-zinc-300 hover:bg-white/15'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {settings.ambientSound !== 'off' && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-300">Volume Ambient</span>
                <span className="tabular-nums text-zinc-400">{settings.ambientVolume}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={settings.ambientVolume}
                onChange={(e) => onUpdateSettings({ ambientVolume: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-300">Spektrum Audio Visualizer</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ audioVisualizer: !settings.audioVisualizer })}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${settings.audioVisualizer
                  ? 'bg-(--accent-color) text-zinc-950'
                  : 'bg-white/10 text-zinc-300 hover:bg-white/15'
                }`}
            >
              {settings.audioVisualizer ? 'Aktif' : 'Mati'}
            </button>
          </div>
        </section>

        {/* Efek Atmosfer & Parallax */}
        <section className="space-y-4 border-t border-white/10 pt-5">
          <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-(--accent-color)" />
            Efek Atmosfer & Parallax
          </span>

          <div className="space-y-1.5">
            <span className="block text-xs text-zinc-300">Partikel Interaktif Canvas</span>
            <div className="grid grid-cols-5 gap-1">
              {PARTICLE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onUpdateSettings({ particlePreset: opt.key })}
                  className={`rounded-lg py-1.5 text-[11px] font-medium transition ${settings.particlePreset === opt.key
                      ? 'bg-(--accent-color) text-zinc-950'
                      : 'bg-white/5 text-zinc-300 hover:bg-white/15'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {settings.particlePreset !== 'none' && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-300">Kepadatan Partikel</span>
                <span className="tabular-nums text-zinc-400">{settings.particleDensity}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={settings.particleDensity}
                onChange={(e) => onUpdateSettings({ particleDensity: Number(e.target.value) })}
                className="w-full"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-300">Kedalaman Spatial Parallax</span>
              <span className="tabular-nums text-zinc-400">
                {settings.parallax === 0 ? 'Mati' : `${settings.parallax}px`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              value={settings.parallax}
              onChange={(e) => onUpdateSettings({ parallax: Number(e.target.value) })}
              className="w-full"
            />
          </div>
        </section>

        {/* Tema, Widget & Jam */}
        <section className="space-y-3.5 border-t border-white/10 pt-5">
          <span className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Tema & Widget Modular
          </span>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Palette className="h-3.5 w-3.5 text-(--accent-color)" />
              <span className="text-xs text-zinc-200">Adaptive Theme Otomatis</span>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ adaptiveTheme: !settings.adaptiveTheme })}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-white/10 transition"
            >
              <span
                style={{ backgroundColor: settings.adaptiveTheme ? accentColor : '#71717a' }}
                className="h-2.5 w-2.5 rounded-full"
              />
              <span>{settings.adaptiveTheme ? 'Aktif' : 'Mati'}</span>
            </button>
          </div>

          {!isTauri && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300">Search Bar</span>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ showSearch: !settings.showSearch })}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${settings.showSearch
                      ? 'bg-(--accent-color) text-zinc-950'
                      : 'bg-white/10 text-zinc-300 hover:bg-white/15'
                    }`}
                >
                  {settings.showSearch ? 'Tampil' : 'Sembunyi'}
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-300">Quick Links (Pintasan)</span>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ showQuickLinks: !settings.showQuickLinks })}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${settings.showQuickLinks
                      ? 'bg-(--accent-color) text-zinc-950'
                      : 'bg-white/10 text-zinc-300 hover:bg-white/15'
                    }`}
                >
                  {settings.showQuickLinks ? 'Tampil' : 'Sembunyi'}
                </button>
              </div>
            </>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-300">Mini Focus Timer (Pomodoro)</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ showPomodoro: !settings.showPomodoro })}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${settings.showPomodoro
                  ? 'bg-(--accent-color) text-zinc-950'
                  : 'bg-white/10 text-zinc-300 hover:bg-white/15'
                }`}
            >
              {settings.showPomodoro ? 'Tampil' : 'Sembunyi'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-300">Format Jam</span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/5 p-1">
              {['24h', '12h'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => onUpdateSettings({ clockFormat: fmt })}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${settings.clockFormat === fmt
                      ? 'bg-(--accent-color) text-zinc-950'
                      : 'text-zinc-300 hover:text-white'
                    }`}
                >
                  {fmt === '24h' ? '24 Jam' : '12 Jam'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {FONT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onUpdateSettings({ clockFont: opt.key })}
                className={`rounded-lg py-1.5 text-xs font-medium transition ${settings.clockFont === opt.key
                    ? 'bg-(--accent-color) text-zinc-950'
                    : 'bg-white/5 text-zinc-300 hover:bg-white/15'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onUpdateSettings({ clockSize: opt.key })}
                className={`rounded-lg py-1.5 text-xs font-medium transition ${settings.clockSize === opt.key
                    ? 'bg-(--accent-color) text-zinc-950'
                    : 'bg-white/5 text-zinc-300 hover:bg-white/15'
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Filter Video */}
        <section className="space-y-4 border-t border-white/10 pt-5">
          <span className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Filter & Tampilan Background
          </span>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-300">Kegelapan Overlay (Dimming)</span>
              <span className="tabular-nums text-zinc-400">{settings.dimming}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              value={settings.dimming}
              onChange={(e) => onUpdateSettings({ dimming: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-300">Efek Blur</span>
              <span className="tabular-nums text-zinc-400">{settings.blur}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              value={settings.blur}
              onChange={(e) => onUpdateSettings({ blur: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          {activeMediaType !== 'gif' && (
            <div className="grid grid-cols-5 gap-1.5">
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onUpdateSettings({ playbackRate: rate })}
                  className={`rounded-lg py-1.5 text-xs font-medium tabular-nums transition ${settings.playbackRate === rate
                      ? 'bg-(--accent-color) text-zinc-950'
                      : 'bg-white/5 text-zinc-300 hover:bg-white/15'
                    }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Cadangkan & Pulihkan Pengaturan (JSON) */}
        <section className="space-y-3 border-t border-white/10 pt-5">
          <span className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
            Cadangkan & Pulihkan (JSON)
          </span>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-medium text-zinc-200 hover:border-(--accent-color)/60 hover:bg-white/10 transition"
            >
              <Download className="h-3.5 w-3.5 text-(--accent-color)" />
              <span>Ekspor JSON</span>
            </button>

            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2 text-xs font-medium text-zinc-200 hover:border-(--accent-color)/60 hover:bg-white/10 transition"
            >
              <FileUp className="h-3.5 w-3.5 text-(--accent-color)" />
              <span>Impor JSON</span>
            </button>

            <input
              ref={jsonInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                handleImportJsonFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>

          {backupNotice && (
            <div
              className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${backupNotice.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-red-500/30 bg-red-500/10 text-red-200'
                }`}
            >
              {backupNotice.type === 'success' ? (
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
              )}
              <span>{backupNotice.text}</span>
            </div>
          )}
        </section>

        {/* Sistem Desktop, Zen Mode, Battery Guard & Storage */}
        <section className="space-y-3 border-t border-white/10 pt-5">
          {isTauri && (
            <div className="space-y-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Power className="h-4 w-4 shrink-0 text-(--accent-color)" />
                  <div>
                    <p className="font-medium text-zinc-200">Auto-Start Windows</p>
                    <p className="text-[11px] text-zinc-400">
                      Jalankan otomatis saat laptop dinyalakan
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoStart}
                  disabled={autoStartLoading}
                  onClick={handleToggleAutoStart}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${autoStart ? 'bg-(--accent-color)' : 'bg-zinc-700'
                    } ${autoStartLoading ? 'opacity-50' : ''}`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${autoStart ? 'translate-x-4' : 'translate-x-0'
                      }`}
                  />
                </button>
              </div>

              {autoStartError && (
                <p className="text-[11px] text-red-300">{autoStartError}</p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onUpdateSettings({ zenMode: true });
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-2.5 text-xs font-medium text-zinc-200 hover:bg-white/10 transition"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>Masuk Zen Mode (Tekan Z)</span>
          </button>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <BatteryCharging className="h-4 w-4 text-(--accent-color)" />
              <div>
                <p className="font-medium text-zinc-200">Smart Battery Guard</p>
                <p className="text-[11px] text-zinc-400">
                  {batteryStatus.supported
                    ? `Baterai ${Math.round(batteryStatus.level * 100)}%${batteryStatus.charging ? ' (Mengisi)' : ''}`
                    : 'Mode Desktop'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ batterySaver: !settings.batterySaver })}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${settings.batterySaver
                  ? 'bg-(--accent-color) text-zinc-950'
                  : 'bg-white/10 text-zinc-300'
                }`}
            >
              {settings.batterySaver ? 'Aktif' : 'Mati'}
            </button>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="flex items-center gap-1.5">
                <HardDrive className="h-3.5 w-3.5" />
                Penyimpanan Galeri
              </span>
              <span className="tabular-nums">
                {formatBytes(storageInfo.usage)} / {formatBytes(storageInfo.quota)}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                style={{ width: `${usagePercent}%` }}
                className="h-full rounded-full bg-(--accent-color) transition-all"
              />
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
}
