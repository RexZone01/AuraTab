import React, { useEffect, useRef, useState } from 'react';
import { attachVisibilityGuard } from '../engine/visibilityGuard.js';

export default function VideoStage({ mediaUrl, mediaType, settings, onVideoRef }) {
  const mediaRef = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const isGif = mediaType === 'gif';

  useEffect(() => {
    setIsReady(false);
  }, [mediaUrl]);

  useEffect(() => {
    const el = mediaRef.current;
    if (!el || isGif) {
      if (onVideoRef) onVideoRef(null);
      return undefined;
    }
    if (onVideoRef) onVideoRef(el);
    return attachVisibilityGuard(el);
  }, [isGif, mediaUrl, onVideoRef]);

  useEffect(() => {
    const el = mediaRef.current;
    if (!el || isGif) return;
    el.playbackRate = settings.playbackRate;
    el.muted = settings.isMuted;
  }, [isGif, settings.playbackRate, settings.isMuted]);

  // Spatial Cursor Parallax dengan GPU translate3d
  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return undefined;

    const intensity = Number(settings.parallax || 0);
    const blurScale = 1 + (settings.blur || 0) * 0.003;

    if (intensity <= 0) {
      el.style.transform = `scale(${blurScale})`;
      return undefined;
    }

    const parallaxScale = blurScale + intensity * 0.0022;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = 0;

    const handlePointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetX = -nx * intensity;
      targetY = -ny * intensity;
    };

    const animate = () => {
      if (!document.hidden) {
        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;
        el.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) scale(${parallaxScale.toFixed(4)})`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [mediaUrl, isGif, settings.parallax, settings.blur]);

  const handleMediaReady = () => {
    setIsReady(true);
    const bootLayer = document.getElementById('boot-poster-layer');
    if (bootLayer) {
      bootLayer.style.opacity = '0';
    }
  };

  const mediaClassName = `h-full w-full object-cover will-change-transform transition-opacity duration-300 ${isReady ? 'opacity-100' : 'opacity-0'
    }`;

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-zinc-950 pointer-events-none">
      {mediaUrl && isGif && (
        <img
          ref={mediaRef}
          src={mediaUrl}
          alt=""
          onLoad={handleMediaReady}
          style={settings.blur > 0 ? { filter: `blur(${settings.blur}px)` } : undefined}
          className={mediaClassName}
        />
      )}

      {mediaUrl && !isGif && (
        <video
          ref={mediaRef}
          src={mediaUrl}
          autoPlay
          loop
          playsInline
          muted={settings.isMuted}
          onCanPlay={handleMediaReady}
          style={settings.blur > 0 ? { filter: `blur(${settings.blur}px)` } : undefined}
          className={mediaClassName}
        />
      )}

      <div
        style={{ backgroundColor: `rgba(0, 0, 0, ${settings.dimming / 100})` }}
        className="absolute inset-0 transition-colors duration-150"
      />
    </div>
  );
}