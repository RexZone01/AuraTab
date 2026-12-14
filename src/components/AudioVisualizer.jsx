import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../engine/audioEngine.js';

const BAR_COUNT = 28;

export default function AudioVisualizer({ enabled, isActive }) {
    const barsRef = useRef([]);

    useEffect(() => {
        if (!enabled || !isActive) return undefined;

        let rafId = 0;

        const animate = () => {
            if (!document.hidden) {
                const bins = audioEngine.getFrequencyBins(BAR_COUNT);
                for (let i = 0; i < BAR_COUNT; i++) {
                    const el = barsRef.current[i];
                    if (!el) continue;
                    const level = bins ? bins[i] : 0;
                    const heightPx = Math.max(3, Math.round(3 + level * 22));
                    el.style.height = `${heightPx}px`;
                    el.style.opacity = String(0.3 + level * 0.7);
                }
            }
            rafId = requestAnimationFrame(animate);
        };

        rafId = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(rafId);
    }, [enabled, isActive]);

    if (!enabled || !isActive) return null;

    return (
        <div
            aria-hidden="true"
            className="mt-3 flex h-7 items-center justify-center gap-1 pointer-events-none"
        >
            {Array.from({ length: BAR_COUNT }).map((_, idx) => (
                <span
                    key={idx}
                    ref={(el) => {
                        barsRef.current[idx] = el;
                    }}
                    style={{ height: '3px' }}
                    className="w-1 rounded-full bg-(--accent-color) transition-[height] duration-75"
                />
            ))}
        </div>
    );
}