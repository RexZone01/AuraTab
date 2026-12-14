import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { audioEngine } from '../engine/audioEngine.js';

const MODES = {
    focus: { label: 'Fokus', seconds: 25 * 60 },
    break: { label: 'Istirahat', seconds: 5 * 60 },
};

export default function PomodoroWidget({ visible, zenMode }) {
    const [mode, setMode] = useState('focus');
    const [secondsLeft, setSecondsLeft] = useState(MODES.focus.seconds);
    const [running, setRunning] = useState(false);

    useEffect(() => {
        if (!running) return undefined;

        const timer = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    setRunning(false);
                    audioEngine.playChime();
                    const nextMode = mode === 'focus' ? 'break' : 'focus';
                    setMode(nextMode);
                    return MODES[nextMode].seconds;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [running, mode]);

    if (!visible || zenMode) return null;

    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');

    const switchMode = (nextMode) => {
        setRunning(false);
        setMode(nextMode);
        setSecondsLeft(MODES[nextMode].seconds);
    };

    return (
        <aside
            aria-label="Focus Timer"
            className="fixed top-5 left-5 z-20 flex items-center gap-3 rounded-full border border-white/15 bg-zinc-950/65 px-3.5 py-2 text-xs text-zinc-200 shadow-lg backdrop-blur-md"
        >
            <div className="flex items-center gap-1 rounded-full bg-white/10 p-0.5">
                {Object.entries(MODES).map(([key, cfg]) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => switchMode(key)}
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition ${mode === key
                                ? 'bg-(--accent-color) text-zinc-950'
                                : 'text-zinc-300 hover:text-white'
                            }`}
                    >
                        {cfg.label}
                    </button>
                ))}
            </div>

            <span className="font-mono text-sm font-semibold tabular-nums text-white">
                {mins}:{secs}
            </span>

            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => setRunning((r) => !r)}
                    aria-label={running ? 'Jeda timer' : 'Mulai timer'}
                    className="rounded-full p-1 text-zinc-200 hover:bg-white/15 hover:text-(--accent-color) transition"
                >
                    {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                </button>
                <button
                    type="button"
                    onClick={() => switchMode(mode)}
                    aria-label="Reset timer"
                    className="rounded-full p-1 text-zinc-400 hover:bg-white/15 hover:text-white transition"
                >
                    <RotateCcw className="h-3.5 w-3.5" />
                </button>
            </div>
        </aside>
    );
}