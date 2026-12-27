'use client';

import { useEffect, useRef } from 'react';

/**
 * Translucent floating sky-blue glass spheres inspired by frames 00:02-00:03
 * of the reference video. Used on the Sign In / Sign Up artwork panel.
 */
export function FloatingGlassBubbles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    function resize() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const spheres = [
      { x: 0.52, y: 0.44, r: 0.25, speed: 0.55, phase: 0.2, core: true },
      { x: 0.2, y: 0.68, r: 0.14, speed: 0.4, phase: 1.6, core: false },
      { x: 0.82, y: 0.22, r: 0.11, speed: 0.65, phase: 2.5, core: false },
      { x: 0.78, y: 0.74, r: 0.16, speed: 0.35, phase: 4.1, core: false },
      { x: 0.26, y: 0.2, r: 0.08, speed: 0.7, phase: 3.3, core: false },
      { x: 0.46, y: 0.14, r: 0.04, speed: 0.9, phase: 0.9, core: false },
    ];

    function render(ms: number) {
      if (!ctx) return;
      const t = prefersReducedMotion ? 0 : ms * 0.0008;
      ctx.clearRect(0, 0, width, height);

      const minDim = Math.min(width, height);

      // Luminous sky backdrop
      const wash = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        minDim * 0.08,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78,
      );
      wash.addColorStop(0, '#f8fbff');
      wash.addColorStop(0.45, '#dcedfb');
      wash.addColorStop(1, '#c8dff5');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height);

      for (const s of spheres) {
        const cx = s.x * width + Math.sin(t * s.speed + s.phase) * 14;
        const cy = s.y * height + Math.cos(t * s.speed * 0.85 + s.phase) * 12;
        const r = Math.max(12, s.r * minDim);

        // Outer soft shadow
        const outer = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 1.42);
        outer.addColorStop(0, 'rgba(62, 114, 214, 0.16)');
        outer.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.42, 0, Math.PI * 2);
        ctx.fill();

        // Frosted sphere
        const grad = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.36, r * 0.06, cx, cy, r);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        grad.addColorStop(0.45, s.core ? 'rgba(182, 212, 250, 0.78)' : 'rgba(218, 236, 252, 0.64)');
        grad.addColorStop(0.84, s.core ? 'rgba(72, 120, 218, 0.56)' : 'rgba(130, 174, 236, 0.42)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0.82)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Crystalline cobalt interior spark on the hero sphere
        if (s.core) {
          const core = ctx.createRadialGradient(cx + r * 0.08, cy + r * 0.14, 2, cx + r * 0.08, cy + r * 0.14, r * 0.52);
          core.addColorStop(0, 'rgba(25, 68, 176, 0.72)');
          core.addColorStop(0.45, 'rgba(92, 148, 240, 0.32)');
          core.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();

          // Delicate starburst filaments
          ctx.save();
          ctx.translate(cx + r * 0.06, cy + r * 0.12);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + t * 0.15;
            const len = r * (0.18 + (i % 3) * 0.1);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
            ctx.strokeStyle = 'rgba(235, 246, 255, 0.65)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Specular highlight
        ctx.beginPath();
        ctx.ellipse(cx - r * 0.34, cy - r * 0.36, r * 0.2, r * 0.11, -0.7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.stroke();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    resize();
    render(0);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}
