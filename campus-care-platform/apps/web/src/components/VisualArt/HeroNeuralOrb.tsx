'use client';

import { useEffect, useRef } from 'react';

/**
 * Interactive translucent neural glass dome inspired by the reference video.
 * Renders soft ice-blue, cobalt periwinkle, blush silk filaments, and floating
 * glass droplets with subtle ambient motion and mouse parallax.
 */
export function HeroNeuralOrb() {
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
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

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

    function onPointerMove(e: PointerEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 28;
      targetY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 18;
    }

    const droplets = Array.from({ length: 18 }, (_, i) => ({
      x: 0.1 + ((i * 0.173) % 0.88),
      y: 0.08 + ((i * 0.241) % 0.82),
      r: 3 + (i % 6) * 3.2,
      speed: 0.3 + (i % 5) * 0.12,
      phase: i * 1.3,
      pink: i % 4 === 0,
    }));

    const strands = Array.from({ length: 11 }, (_, i) => ({
      angle: -0.62 + i * 0.095,
      offset: (i - 5) * 34,
      pink: i % 2 === 0,
      alpha: 0.14 + (i % 3) * 0.06,
    }));

    function drawDendrite(
      cx: number,
      cy: number,
      angle: number,
      length: number,
      depth: number,
      t: number,
    ) {
      if (!ctx || depth <= 0 || length < 5) return;
      const sway = Math.sin(t * 0.8 + depth * 1.4 + angle * 3) * 0.07;
      const nx = cx + Math.cos(angle + sway) * length;
      const ny = cy + Math.sin(angle + sway) * length;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(
        (cx + nx) * 0.5 + Math.sin(angle) * 6,
        (cy + ny) * 0.5 - Math.cos(angle) * 6,
        nx,
        ny,
      );
      ctx.lineWidth = Math.max(0.55, depth * 0.62);
      ctx.strokeStyle =
        depth > 3
          ? 'rgba(225, 240, 255, 0.72)'
          : 'rgba(130, 178, 252, 0.38)';
      ctx.stroke();

      drawDendrite(nx, ny, angle - 0.36, length * 0.72, depth - 1, t);
      drawDendrite(nx, ny, angle + 0.32, length * 0.68, depth - 1, t);
    }

    function render(ms: number) {
      if (!ctx) return;
      const t = prefersReducedMotion ? 0 : ms * 0.00075;
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;

      ctx.clearRect(0, 0, width, height);

      // Soft airy ambient washes
      const bgGlow = ctx.createRadialGradient(
        width * 0.63 + currentX * 0.6,
        height * 0.52 + currentY * 0.6,
        30,
        width * 0.62,
        height * 0.52,
        Math.max(width, height) * 0.65,
      );
      bgGlow.addColorStop(0, 'rgba(176, 210, 252, 0.42)');
      bgGlow.addColorStop(0.45, 'rgba(232, 224, 247, 0.25)');
      bgGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      // Diagonal blush & sky silk strands (signature video motif)
      ctx.save();
      ctx.translate(width * 0.58 + currentX * 0.25, height * 0.44 + currentY * 0.25);
      for (const s of strands) {
        ctx.save();
        ctx.rotate(s.angle + Math.sin(t + s.offset) * 0.015);
        ctx.beginPath();
        ctx.moveTo(-width * 0.9, s.offset);
        ctx.bezierCurveTo(
          -width * 0.25,
          s.offset + Math.sin(t * 1.1 + s.offset) * 32,
          width * 0.25,
          s.offset - Math.cos(t * 0.9 + s.offset) * 28,
          width * 0.9,
          s.offset + 10,
        );
        ctx.lineWidth = s.pink ? 1.3 : 1.1;
        ctx.strokeStyle = s.pink
          ? `rgba(241, 178, 214, ${s.alpha})`
          : `rgba(116, 166, 242, ${s.alpha * 0.85})`;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Main frosted translucent organic neural dome
      const orbX = width * 0.58 + currentX;
      const orbY = height * 0.59 + currentY + Math.sin(t * 1.2) * 8;
      const rx = Math.min(width * 0.27, 290);
      const ry = Math.min(height * 0.34, 220);

      // Soft outer halo
      const halo = ctx.createRadialGradient(orbX, orbY, rx * 0.2, orbX, orbY, rx * 1.45);
      halo.addColorStop(0, 'rgba(66, 118, 224, 0.24)');
      halo.addColorStop(0.6, 'rgba(164, 204, 252, 0.14)');
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.ellipse(orbX, orbY, rx * 1.45, ry * 1.45, -0.22, 0, Math.PI * 2);
      ctx.fill();

      // Glass body clip
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(orbX, orbY, rx, ry, -0.24, 0, Math.PI * 2);
      ctx.clip();

      const bodyGrad = ctx.createRadialGradient(
        orbX - rx * 0.32,
        orbY - ry * 0.38,
        rx * 0.08,
        orbX + rx * 0.1,
        orbY + ry * 0.12,
        rx * 1.15,
      );
      bodyGrad.addColorStop(0, 'rgba(248, 252, 255, 0.94)');
      bodyGrad.addColorStop(0.28, 'rgba(179, 214, 250, 0.84)');
      bodyGrad.addColorStop(0.62, 'rgba(56, 108, 212, 0.82)');
      bodyGrad.addColorStop(0.88, 'rgba(32, 72, 168, 0.72)');
      bodyGrad.addColorStop(1, 'rgba(195, 224, 255, 0.85)');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(orbX - rx * 1.3, orbY - ry * 1.3, rx * 2.6, ry * 2.6);

      // Luminous inner cyan core glow
      const coreGlow = ctx.createRadialGradient(
        orbX + rx * 0.12,
        orbY + ry * 0.05,
        8,
        orbX + rx * 0.12,
        orbY + ry * 0.05,
        rx * 0.65,
      );
      coreGlow.addColorStop(0, 'rgba(220, 244, 255, 0.88)');
      coreGlow.addColorStop(0.35, 'rgba(84, 152, 248, 0.48)');
      coreGlow.addColorStop(1, 'rgba(36, 78, 178, 0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(orbX - rx * 1.3, orbY - ry * 1.3, rx * 2.6, ry * 2.6);

      // Delicate glowing branching neural veins inside dome
      const originX = orbX + rx * 0.08;
      const originY = orbY + ry * 0.12;
      drawDendrite(originX, originY, -2.2, rx * 0.28, 5, t);
      drawDendrite(originX, originY, -1.5, rx * 0.24, 4, t + 1.2);
      drawDendrite(originX, originY, -0.5, rx * 0.25, 4, t + 2.1);
      drawDendrite(originX, originY, 0.4, rx * 0.22, 4, t + 0.7);
      drawDendrite(originX, originY, 2.4, rx * 0.2, 4, t + 1.9);

      // Glossy top-left specular crescent
      const spec = ctx.createRadialGradient(
        orbX - rx * 0.42,
        orbY - ry * 0.46,
        6,
        orbX - rx * 0.34,
        orbY - ry * 0.36,
        rx * 0.62,
      );
      spec.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      spec.addColorStop(0.42, 'rgba(255, 255, 255, 0.28)');
      spec.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = spec;
      ctx.fillRect(orbX - rx * 1.3, orbY - ry * 1.3, rx * 2.6, ry * 2.6);
      ctx.restore();

      // Subtle glass rim stroke
      ctx.beginPath();
      ctx.ellipse(orbX, orbY, rx, ry, -0.24, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.stroke();

      // Secondary translucent glass droplet accents
      for (const d of droplets) {
        const dx = d.x * width + Math.sin(t * d.speed + d.phase) * 14 + currentX * 0.35;
        const dy = d.y * height + Math.cos(t * d.speed * 0.8 + d.phase) * 10 + currentY * 0.35;
        const g = ctx.createRadialGradient(dx - d.r * 0.35, dy - d.r * 0.35, 0.5, dx, dy, d.r);
        if (d.pink) {
          g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
          g.addColorStop(0.55, 'rgba(242, 198, 224, 0.46)');
          g.addColorStop(1, 'rgba(195, 166, 228, 0.14)');
        } else {
          g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          g.addColorStop(0.55, 'rgba(155, 198, 252, 0.38)');
          g.addColorStop(1, 'rgba(72, 124, 222, 0.12)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.stroke();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    }

    resize();
    render(0);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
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
