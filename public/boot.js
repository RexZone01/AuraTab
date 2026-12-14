(() => {
    try {
        const raw = localStorage.getItem('auratab_fast_cache_v1');
        if (!raw) return;

        const cache = JSON.parse(raw);
        const adaptive = cache.settings?.adaptiveTheme ?? true;
        const accent = adaptive && cache.accentColor ? cache.accentColor : '#ffffff';
        document.documentElement.style.setProperty('--accent-color', accent);

        const layer = document.getElementById('boot-poster-layer');
        if (!layer || !cache.hasActiveVideo || !cache.posterDataUrl) return;

        const dimming = Math.min(80, Math.max(0, Number(cache.settings?.dimming ?? 35)));
        const blur = Math.min(20, Math.max(0, Number(cache.settings?.blur ?? 0)));

        layer.style.backgroundImage = `url("${cache.posterDataUrl}")`;
        layer.style.backgroundSize = 'cover';
        layer.style.backgroundPosition = 'center';
        if (blur > 0) {
            layer.style.filter = `blur(${blur}px)`;
            layer.style.transform = `scale(${1 + blur * 0.003})`;
        }

        const overlay = document.createElement('div');
        overlay.style.cssText = `position:absolute;inset:0;background:rgba(0,0,0,${dimming / 100});`;
        layer.appendChild(overlay);
    } catch {
        // Abaikan jika cache tidak valid; React akan memulihkan dari IndexedDB
    }
})();