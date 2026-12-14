import React from 'react';
import { Music, Pause, Play, Repeat } from 'lucide-react';

export default function AudioPlayerPill({
    audioMeta,
    isPlaying,
    loop,
    zenMode,
    onTogglePlay,
    onToggleLoop,
}) {
    if (!audioMeta || zenMode) return null;

    return (
        <aside
            aria-label="Pemutar Audio Kustom"
            className="fixed bottom-5 left-5 z-20 flex max-w-68 items-center gap-2.5 rounded-full border border-white/15 bg-zinc-950/65 px-3 py-2 text-xs text-zinc-200 shadow-lg backdrop-blur-md"
        >
            <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-(--accent-color) text-zinc-950 shadow hover:opacity-90 transition"
            >
                {isPlaying ? (
                    <Pause className="h-3.5 w-3.5 fill-current" />
                ) : (
                    <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
                )}
            </button>

            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                    <Music className="h-3 w-3 shrink-0 text-(--accent-color)" />
                    <p className="truncate font-medium text-zinc-100">{audioMeta.fileName}</p>
                </div>
                <p className="text-[10px] text-zinc-400">
                    {isPlaying ? 'Sedang diputar' : 'Klik play untuk mulai'}
                </p>
            </div>

            <button
                type="button"
                onClick={onToggleLoop}
                title={loop ? 'Loop aktif' : 'Loop mati'}
                aria-label="Ubah status loop audio"
                className={`rounded-full p-1.5 transition ${loop
                        ? 'bg-white/15 text-(--accent-color)'
                        : 'text-zinc-400 hover:bg-white/10 hover:text-zinc-200'
                    }`}
            >
                <Repeat className="h-3.5 w-3.5" />
            </button>
        </aside>
    );
}