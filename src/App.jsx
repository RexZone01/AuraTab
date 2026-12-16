import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { listen } from '@tauri-apps/api/event';
import VideoStage from './components/VideoStage.jsx';
import ParticleCanvas from './components/ParticleCanvas.jsx';
import ClockWidget from './components/ClockWidget.jsx';
import AudioVisualizer from './components/AudioVisualizer.jsx';
import SearchBar from './components/SearchBar.jsx';
import QuickLinks from './components/QuickLinks.jsx';
import PomodoroWidget from './components/PomodoroWidget.jsx';
import AudioPlayerPill from './components/AudioPlayerPill.jsx';
import SettingsDrawer from './components/SettingsDrawer.jsx';

import {
  clearFastCache,
  importSettingsFromJson,
  readFastCache,
  writeFastCache,
} from './engine/fastCache.js';
import {
  addWallpaper,
  deleteActiveCustomAudio,
  deleteWallpaperById,
  getActiveCustomAudio,
  getAllWallpapers,
  getStorageUsage,
  saveCustomAudio,
} from './engine/db.js';
import {
  processAudioAsset,
  processMediaAsset,
  validateAudioFile,
  validateMediaFile,
} from './engine/mediaProcessor.js';
import { useBatteryGuard } from './engine/batteryGuard.js';
import { audioEngine } from './engine/audioEngine.js';

function resolveMediaType(item) {
  if (!item) return 'video';
  if (item.mediaType === 'gif' || item.meta?.mimeType === 'image/gif') return 'gif';
  return 'video';
}

function notifyDesktopSync() {
  try {
    const channel = new BroadcastChannel('auratab_desktop_sync');
    channel.postMessage({ type: 'SYNC_STATE', timestamp: Date.now() });
    channel.close();
  } catch {
    // Abaikan jika tidak didukung
  }
}

export default function App() {
  const isTauri = typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
  const isSettingsWindow =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mode') === 'settings';
  const isWallpaperOnly = isTauri && !isSettingsWindow;

  const [cache, setCache] = useState(() => readFastCache());
  const [wallpapers, setWallpapers] = useState([]);
  const [mediaUrl, setMediaUrl] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [audioMeta, setAudioMeta] = useState(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [storageInfo, setStorageInfo] = useState({ usage: 0, quota: 0 });
  const [isDrawerOpen, setIsDrawerOpen] = useState(isSettingsWindow);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isDesktopOccluded, setIsDesktopOccluded] = useState(false);

  const activeMediaUrlRef = useRef('');
  const activeAudioUrlRef = useRef('');
  const videoElRef = useRef(null);
  const audioElRef = useRef(null);

  const batteryStatus = useBatteryGuard(cache.settings.batterySaver);

  const setActiveMediaBlobUrl = useCallback((blob) => {
    if (activeMediaUrlRef.current) {
      URL.revokeObjectURL(activeMediaUrlRef.current);
      activeMediaUrlRef.current = '';
    }
    if (blob) {
      const nextUrl = URL.createObjectURL(blob);
      activeMediaUrlRef.current = nextUrl;
      setMediaUrl(nextUrl);
    } else {
      setMediaUrl('');
    }
  }, []);

  const setActiveAudioBlobUrl = useCallback((blob) => {
    if (activeAudioUrlRef.current) {
      URL.revokeObjectURL(activeAudioUrlRef.current);
      activeAudioUrlRef.current = '';
    }
    if (blob) {
      const nextUrl = URL.createObjectURL(blob);
      activeAudioUrlRef.current = nextUrl;
      setAudioUrl(nextUrl);
    } else {
      setAudioUrl('');
      setIsAudioPlaying(false);
    }
  }, []);

  const refreshStorage = useCallback(async () => {
    const info = await getStorageUsage();
    setStorageInfo(info);
  }, []);

  const updateSettings = useCallback((patch) => {
    setCache((prev) =>
      writeFastCache({
        settings: { ...prev.settings, ...patch },
      })
    );
    notifyDesktopSync();
  }, []);

  const handleImportSettings = useCallback((rawJsonText) => {
    const nextCache = importSettingsFromJson(rawJsonText);
    setCache(nextCache);
    notifyDesktopSync();
  }, []);

  // Dengarkan status fullscreen/maximized dari backend Rust
  useEffect(() => {
    if (!isWallpaperOnly) return undefined;

    let unlistenFn;
    listen('desktop-occluded', (event) => {
      setIsDesktopOccluded(Boolean(event.payload));
    }).then((fn) => {
      unlistenFn = fn;
    });

    return () => {
      if (unlistenFn) unlistenFn();
    };
  }, [isWallpaperOnly]);

  // Jeda atau lanjutkan video wallpaper saat tertutup aplikasi fullscreen/maximized
  useEffect(() => {
    if (!isWallpaperOnly) return;
    const videoEl = videoElRef.current;
    if (!videoEl) return;

    if (isDesktopOccluded) {
      videoEl.pause();
    } else if (mediaUrl && cache.activeMediaType !== 'gif') {
      videoEl.play().catch(() => { });
    }
  }, [isWallpaperOnly, isDesktopOccluded, mediaUrl, cache.activeMediaType]);

  useEffect(() => {
    const activeColor =
      cache.settings.adaptiveTheme && cache.accentColor ? cache.accentColor : '#ffffff';
    document.documentElement.style.setProperty('--accent-color', activeColor);
  }, [cache.settings.adaptiveTheme, cache.accentColor]);

  useEffect(() => {
    const effectiveAmbient =
      isSettingsWindow || isDesktopOccluded ? 'off' : cache.settings.ambientSound;
    audioEngine.setAmbient(effectiveAmbient, cache.settings.ambientVolume);
  }, [
    isSettingsWindow,
    isDesktopOccluded,
    cache.settings.ambientSound,
    cache.settings.ambientVolume,
  ]);

  useEffect(() => {
    if (
      !isSettingsWindow &&
      !isDesktopOccluded &&
      cache.activeMediaType !== 'gif' &&
      !cache.settings.isMuted &&
      cache.settings.audioVisualizer &&
      videoElRef.current
    ) {
      audioEngine.connectMediaElement(videoElRef.current);
    }
  }, [
    isSettingsWindow,
    isDesktopOccluded,
    cache.activeMediaType,
    cache.settings.isMuted,
    cache.settings.audioVisualizer,
    mediaUrl,
  ]);

  useEffect(() => {
    const audioEl = audioElRef.current;
    if (!audioEl || !audioUrl) return;

    audioEngine.connectMediaElement(audioEl);
    audioEl.volume = Math.min(1, Math.max(0, cache.settings.customAudioVolume / 100));
    audioEl.loop = cache.settings.customAudioLoop;

    if (!isSettingsWindow && !isDesktopOccluded && cache.settings.customAudioEnabled) {
      audioEl.play().catch(() => { });
    } else {
      audioEl.pause();
    }
  }, [
    isSettingsWindow,
    isDesktopOccluded,
    audioUrl,
    cache.settings.customAudioEnabled,
    cache.settings.customAudioVolume,
    cache.settings.customAudioLoop,
  ]);

  useEffect(() => {
    if (
      isSettingsWindow ||
      isDesktopOccluded ||
      !audioUrl ||
      !cache.settings.customAudioEnabled ||
      isAudioPlaying
    ) {
      return undefined;
    }

    const unlockPlayback = () => {
      const audioEl = audioElRef.current;
      if (!audioEl) return;
      audioEngine.ensureContext();
      audioEl.play().catch(() => { });
    };

    window.addEventListener('pointerdown', unlockPlayback, { once: true });
    window.addEventListener('keydown', unlockPlayback, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockPlayback);
      window.removeEventListener('keydown', unlockPlayback);
    };
  }, [
    isSettingsWindow,
    isDesktopOccluded,
    audioUrl,
    cache.settings.customAudioEnabled,
    isAudioPlaying,
  ]);

  useEffect(() => {
    if (isWallpaperOnly || !audioUrl || !cache.settings.customAudioPauseOnHidden) return undefined;

    const handleVisibility = () => {
      const audioEl = audioElRef.current;
      if (!audioEl) return;
      if (document.hidden) {
        audioEl.pause();
      } else if (!isSettingsWindow && cache.settings.customAudioEnabled) {
        audioEl.play().catch(() => { });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [
    isWallpaperOnly,
    isSettingsWindow,
    audioUrl,
    cache.settings.customAudioPauseOnHidden,
    cache.settings.customAudioEnabled,
  ]);

  const hydrateAssets = useCallback(
    async (allowShuffle = false) => {
      try {
        const [items, savedAudio] = await Promise.all([
          getAllWallpapers(),
          getActiveCustomAudio(),
        ]);

        if (savedAudio?.blob) {
          setActiveAudioBlobUrl(savedAudio.blob);
          setAudioMeta(savedAudio.meta || null);
        } else {
          setActiveAudioBlobUrl(null);
          setAudioMeta(null);
        }

        setWallpapers(items);

        if (items.length === 0) {
          setActiveMediaBlobUrl(null);
          const bootLayer = document.getElementById('boot-poster-layer');
          if (bootLayer) bootLayer.style.opacity = '0';
          return;
        }

        const currentCache = readFastCache();
        let chosen = items.find((item) => item.id === currentCache.activeVideoId) || items[0];

        if (allowShuffle && currentCache.settings.autoShuffle && items.length > 1) {
          const candidates = items.filter((item) => item.id !== chosen.id);
          chosen = candidates[Math.floor(Math.random() * candidates.length)];
        }

        setActiveMediaBlobUrl(chosen.blob);

        const nextCache = writeFastCache({
          activeVideoId: chosen.id,
          activeMediaType: resolveMediaType(chosen),
          hasActiveVideo: true,
          posterDataUrl: chosen.posterDataUrl || currentCache.posterDataUrl,
          accentColor: chosen.accentColor || currentCache.accentColor || '#ffffff',
        });
        setCache(nextCache);
      } catch {
        const bootLayer = document.getElementById('boot-poster-layer');
        if (bootLayer) bootLayer.style.opacity = '0';
      } finally {
        refreshStorage();
      }
    },
    [refreshStorage, setActiveAudioBlobUrl, setActiveMediaBlobUrl]
  );

  useEffect(() => {
    hydrateAssets(true);

    return () => {
      if (activeMediaUrlRef.current) {
        URL.revokeObjectURL(activeMediaUrlRef.current);
        activeMediaUrlRef.current = '';
      }
      if (activeAudioUrlRef.current) {
        URL.revokeObjectURL(activeAudioUrlRef.current);
        activeAudioUrlRef.current = '';
      }
    };
  }, [hydrateAssets]);

  useEffect(() => {
    if (!isTauri) return undefined;

    const handleSync = () => {
      const latestCache = readFastCache();
      setCache(latestCache);
      hydrateAssets(false);
    };

    window.addEventListener('storage', handleSync);

    let channel;
    try {
      channel = new BroadcastChannel('auratab_desktop_sync');
      channel.onmessage = handleSync;
    } catch {
      // Abaikan jika tidak tersedia
    }

    return () => {
      window.removeEventListener('storage', handleSync);
      if (channel) channel.close();
    };
  }, [isTauri, hydrateAssets]);

  useEffect(() => {
    if (isWallpaperOnly) return undefined;

    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'z') {
        updateSettings({ zenMode: !cache.settings.zenMode });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isWallpaperOnly, cache.settings.zenMode, updateSettings]);

  const handleSelectWallpaper = useCallback(
    (item) => {
      if (!item || item.id === cache.activeVideoId) return;
      setActiveMediaBlobUrl(item.blob);
      const nextCache = writeFastCache({
        activeVideoId: item.id,
        activeMediaType: resolveMediaType(item),
        hasActiveVideo: true,
        posterDataUrl: item.posterDataUrl || cache.posterDataUrl,
        accentColor: item.accentColor || '#ffffff',
      });
      setCache(nextCache);
      notifyDesktopSync();
    },
    [cache.activeVideoId, cache.posterDataUrl, setActiveMediaBlobUrl]
  );

  const handleUploadVideo = async (file) => {
    setErrorMessage('');
    const validation = validateMediaFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error);
      return;
    }

    setIsProcessing(true);
    try {
      const { mediaType, posterDataUrl, thumbDataUrl, accentColor, meta } =
        await processMediaAsset(file);
      const id = `wp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const record = {
        id,
        mediaType,
        blob: file,
        posterDataUrl,
        thumbDataUrl,
        accentColor,
        meta,
        createdAt: Date.now(),
      };

      await addWallpaper(record);
      setWallpapers((prev) => [record, ...prev]);
      setActiveMediaBlobUrl(file);

      const nextCache = writeFastCache({
        activeVideoId: id,
        activeMediaType: mediaType,
        hasActiveVideo: true,
        posterDataUrl,
        accentColor,
      });
      setCache(nextCache);
      notifyDesktopSync();
      await refreshStorage();
    } catch (err) {
      setErrorMessage(err?.message || 'Terjadi kesalahan saat memproses media.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemoveWallpaper = async (id) => {
    await deleteWallpaperById(id);
    const remaining = wallpapers.filter((item) => item.id !== id);
    setWallpapers(remaining);

    if (id === cache.activeVideoId) {
      if (remaining.length > 0) {
        const fallback = remaining[0];
        setActiveMediaBlobUrl(fallback.blob);
        setCache(
          writeFastCache({
            activeVideoId: fallback.id,
            activeMediaType: resolveMediaType(fallback),
            hasActiveVideo: true,
            posterDataUrl: fallback.posterDataUrl || '',
            accentColor: fallback.accentColor || '#ffffff',
          })
        );
      } else {
        setActiveMediaBlobUrl(null);
        setCache(clearFastCache());
      }
    }

    notifyDesktopSync();
    setErrorMessage('');
    await refreshStorage();
  };

  const handleUploadAudio = async (file) => {
    setAudioError('');
    const validation = validateAudioFile(file);
    if (!validation.valid) {
      setAudioError(validation.error);
      return;
    }

    try {
      const meta = await processAudioAsset(file);
      await saveCustomAudio({ blob: file, meta });
      setActiveAudioBlobUrl(file);
      setAudioMeta(meta);
      updateSettings({
        isMuted: true,
        customAudioEnabled: true,
      });
      notifyDesktopSync();
      await refreshStorage();
    } catch (err) {
      setAudioError(err?.message || 'Gagal memproses file audio.');
    }
  };

  const handleToggleCustomAudio = () => {
    const audioEl = audioElRef.current;
    if (!audioEl || !audioUrl) return;

    if (isAudioPlaying || (isSettingsWindow && cache.settings.customAudioEnabled)) {
      audioEl.pause();
      updateSettings({ customAudioEnabled: false });
    } else {
      if (!isSettingsWindow) {
        audioEngine.ensureContext();
        audioEl.play().catch(() => { });
      }
      updateSettings({
        isMuted: true,
        customAudioEnabled: true,
      });
    }
  };

  const handleRemoveAudio = async () => {
    await deleteActiveCustomAudio();
    setActiveAudioBlobUrl(null);
    setAudioMeta(null);
    setAudioError('');
    notifyDesktopSync();
    await refreshStorage();
  };

  const isAudioFlowActive =
    !isDesktopOccluded &&
    (cache.settings.ambientSound !== 'off' ||
      isAudioPlaying ||
      (isSettingsWindow && cache.settings.customAudioEnabled) ||
      (cache.activeMediaType !== 'gif' && !cache.settings.isMuted && Boolean(mediaUrl)));

  return (
    <main
      onDoubleClick={(e) => {
        if (!isWallpaperOnly && e.target === e.currentTarget) {
          updateSettings({ zenMode: !cache.settings.zenMode });
        }
      }}
      className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-zinc-950"
    >
      {audioUrl && (
        <audio
          ref={audioElRef}
          src={audioUrl}
          onPlay={() => setIsAudioPlaying(true)}
          onPause={() => setIsAudioPlaying(false)}
          onEnded={() => setIsAudioPlaying(false)}
        />
      )}

      {!isSettingsWindow && (
        <>
          <VideoStage
            mediaUrl={mediaUrl}
            mediaType={cache.activeMediaType}
            settings={cache.settings}
            onVideoRef={(el) => {
              videoElRef.current = el;
              if (el && isDesktopOccluded) {
                el.pause();
              }
            }}
          />

          <ParticleCanvas
            preset={isDesktopOccluded ? 'none' : cache.settings.particlePreset}
            density={isDesktopOccluded ? 0 : cache.settings.particleDensity}
            isPowerSaving={batteryStatus.isPowerSaving || isDesktopOccluded}
          />
        </>
      )}

      <PomodoroWidget
        visible={cache.settings.showPomodoro}
        zenMode={cache.settings.zenMode}
      />

      {!isWallpaperOnly && (
        <AudioPlayerPill
          audioMeta={audioMeta}
          isPlaying={isSettingsWindow ? cache.settings.customAudioEnabled : isAudioPlaying}
          loop={cache.settings.customAudioLoop}
          zenMode={cache.settings.zenMode}
          onTogglePlay={handleToggleCustomAudio}
          onToggleLoop={() =>
            updateSettings({ customAudioLoop: !cache.settings.customAudioLoop })
          }
        />
      )}

      <section
        aria-label="Utama"
        className={`relative z-10 flex w-full flex-col items-center transition-all duration-300 ${cache.settings.zenMode ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-100 scale-100'
          }`}
      >
        <ClockWidget settings={cache.settings} />

        <AudioVisualizer
          enabled={cache.settings.audioVisualizer && !isDesktopOccluded}
          isActive={isAudioFlowActive}
        />

        {!isTauri && cache.settings.showSearch && (
          <SearchBar
            engineKey={cache.settings.searchEngine}
            onChangeEngine={(searchEngine) => updateSettings({ searchEngine })}
          />
        )}

        {!isTauri && cache.settings.showQuickLinks && (
          <QuickLinks
            links={cache.settings.quickLinks}
            onChangeLinks={(quickLinks) => updateSettings({ quickLinks })}
          />
        )}
      </section>

      {!isWallpaperOnly && !cache.settings.zenMode && !isDrawerOpen && (
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-label="Buka pengaturan wallpaper"
          className="fixed right-5 bottom-5 z-20 flex items-center gap-2 rounded-full border border-white/15 bg-zinc-950/65 px-4 py-2.5 text-xs font-medium text-zinc-200 shadow-lg backdrop-blur-md hover:border-(--accent-color)/60 hover:bg-zinc-900/85 hover:text-white transition"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-(--accent-color)" />
          <span>Kustomisasi</span>
        </button>
      )}

      {!isWallpaperOnly && (
        <SettingsDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          settings={cache.settings}
          onUpdateSettings={updateSettings}
          onImportSettings={handleImportSettings}
          wallpapers={wallpapers}
          activeVideoId={cache.activeVideoId}
          activeMediaType={cache.activeMediaType}
          accentColor={cache.accentColor}
          onSelectWallpaper={handleSelectWallpaper}
          onUploadVideo={handleUploadVideo}
          onRemoveWallpaper={handleRemoveWallpaper}
          audioMeta={audioMeta}
          isAudioPlaying={isSettingsWindow ? cache.settings.customAudioEnabled : isAudioPlaying}
          onUploadAudio={handleUploadAudio}
          onToggleCustomAudio={handleToggleCustomAudio}
          onRemoveAudio={handleRemoveAudio}
          audioError={audioError}
          storageInfo={storageInfo}
          batteryStatus={batteryStatus}
          isProcessing={isProcessing}
          errorMessage={errorMessage}
        />
      )}
    </main>
  );
}
