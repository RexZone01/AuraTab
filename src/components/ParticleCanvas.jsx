import React, { useEffect, useRef } from 'react';

function createParticle(width, height, preset) {
    if (preset === 'rain') {
        return {
            x: Math.random() * (width + 120) - 60,
            y: Math.random() * height,
            vy: 11 + Math.random() * 8,
            vx: -1.6 - Math.random() * 1.2,
            len: 12 + Math.random() * 14,
            alpha: 0.2 + Math.random() * 0.35,
        };
    }

    if (preset === 'snow') {
        return {
            x: Math.random() * width,
            y: Math.random() * height,
            r: 1.4 + Math.random() * 2.8,
            vy: 0.55 + Math.random() * 1.15,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.35 + Math.random() * 0.5,
        };
    }

    if (preset === 'petals') {
        return {
            x: Math.random() * width,
            y: Math.random() * height,
            size: 4 + Math.random() * 4.5,
            vy: 0.75 + Math.random() * 1.1,
            vx: -0.4 + Math.random() * 0.8,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.04,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.45 + Math.random() * 0.4,
        };
    }

    // Default: fireflies
    return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.6 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.018 + Math.random() * 0.025,
    };
}

export default function ParticleCanvas({ preset, density, isPowerSaving }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (!preset || preset === 'none') return undefined;

        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const ctx = canvas.getContext('2d');

        let width = window.innerWidth;
        let height = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        const resize = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();

        const baseMultiplier = preset === 'rain' ? 1.8 : 0.9;
        const saverScale = isPowerSaving ? 0.3 : 1;
        const count = Math.max(8, Math.round(density * baseMultiplier * saverScale));
        const particles = Array.from({ length: count }, () => createParticle(width, height, preset));

        const pointer = { x: -9999, y: -9999, active: false };
        const handlePointerMove = (e) => {
            pointer.x = e.clientX;
            pointer.y = e.clientY;
            pointer.active = true;
        };
        const handlePointerLeave = () => {
            pointer.active = false;
        };

        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        window.addEventListener('pointerleave', handlePointerLeave);

        let rafId = 0;
        let tick = 0;

        const render = () => {
            if (document.hidden) {
                rafId = requestAnimationFrame(render);
                return;
            }

            tick += 1;
            ctx.clearRect(0, 0, width, height);

            const accent =
                getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim() ||
                '#ffffff';

            for (const p of particles) {
                // Interaksi kursor halus
                if (pointer.active) {
                    const dx = p.x - pointer.x;
                    const dy = p.y - pointer.y;
                    const distSq = dx * dx + dy * dy;
                    if (distSq > 1 && distSq < 14400) {
                        const force = (120 - Math.sqrt(distSq)) / 120;
                        p.x += (dx / Math.sqrt(distSq)) * force * 1.4;
                        if (preset !== 'rain') {
                            p.y += (dy / Math.sqrt(distSq)) * force * 1.4;
                        }
                    }
                }

                if (preset === 'rain') {
                    p.x += p.vx;
                    p.y += p.vy;
                    if (p.y > height + 20) {
                        p.y = -20;
                        p.x = Math.random() * (width + 120) - 60;
                    }
                    ctx.strokeStyle = `rgba(210, 230, 255, ${p.alpha})`;
                    ctx.lineWidth = 1.1;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x + p.vx * 1.4, p.y + p.len);
                    ctx.stroke();
                } else if (preset === 'snow') {
                    p.y += p.vy;
                    p.x += Math.sin(tick * 0.015 + p.phase) * 0.45;
                    if (p.y > height + 10) {
                        p.y = -10;
                        p.x = Math.random() * width;
                    }
                    ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                } else if (preset === 'petals') {
                    p.y += p.vy;
                    p.x += p.vx + Math.sin(tick * 0.02 + p.phase) * 0.6;
                    p.angle += p.spin;
                    if (p.y > height + 15) {
                        p.y = -15;
                        p.x = Math.random() * width;
                    }
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.angle);
                    ctx.globalAlpha = p.alpha;
                    ctx.fillStyle = accent;
                    ctx.beginPath();
                    ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else {
                    // Fireflies
                    p.x += p.vx + Math.cos(tick * 0.01 + p.phase) * 0.22;
                    p.y += p.vy + Math.sin(tick * 0.012 + p.phase) * 0.22;
                    p.phase += p.pulseSpeed;

                    if (p.x < -20) p.x = width + 20;
                    if (p.x > width + 20) p.x = -20;
                    if (p.y < -20) p.y = height + 20;
                    if (p.y > height + 20) p.y = -20;

                    const glow = 0.25 + ((Math.sin(p.phase) + 1) / 2) * 0.75;
                    ctx.save();
                    ctx.globalAlpha = glow;
                    ctx.fillStyle = accent;
                    ctx.shadowColor = accent;
                    ctx.shadowBlur = 12;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            rafId = requestAnimationFrame(render);
        };

        rafId = requestAnimationFrame(render);

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerleave', handlePointerLeave);
        };
    }, [preset, density, isPowerSaving]);

    if (!preset || preset === 'none') return null;

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 z-[1] pointer-events-none"
        />
    );
}