"use client";

import { useEffect, useRef } from "react";

/**
 * Fundo do topo: uma grade de pontos que se afasta do cursor e acende na cor
 * de destaque perto dele. Só existe no topo e só se mexe enquanto o mouse anda.
 * Com prefers-reduced-motion (ou em tela de toque) fica parada.
 */
export function HeroField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const host = cv?.parentElement;
    if (!cv || !host) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;

    const GAP = 26;
    let w = 0, h = 0, dpr = 1;
    let pts: { x: number; y: number; ox: number; oy: number }[] = [];
    const mouse = { x: -9999, y: -9999 };
    let raf = 0;
    let colors = { dot: "#2a2a33", accent: "#a78bfa" };

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      colors = { dot: cs.getPropertyValue("--line").trim() || colors.dot, accent: cs.getPropertyValue("--accent").trim() || colors.accent };
    };

    const resize = () => {
      const r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      cv.style.width = `${w}px`; cv.style.height = `${h}px`;
      pts = [];
      for (let y = GAP / 2; y < h; y += GAP) for (let x = GAP / 2; x < w; x += GAP) pts.push({ x, y, ox: 0, oy: 0 });
      draw();
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      let moving = false;
      for (const p of pts) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d = Math.hypot(dx, dy);
        const R = 150;
        const k = d < R ? (1 - d / R) ** 2 : 0;
        const tx = k ? (dx / (d || 1)) * k * 18 : 0;
        const ty = k ? (dy / (d || 1)) * k * 18 : 0;
        p.ox += (tx - p.ox) * 0.16;
        p.oy += (ty - p.oy) * 0.16;
        if (Math.abs(tx - p.ox) > 0.05 || Math.abs(ty - p.oy) > 0.05) moving = true;
        ctx.globalAlpha = 0.55 + k * 0.45;
        ctx.fillStyle = k > 0.05 ? colors.accent : colors.dot;
        ctx.beginPath();
        ctx.arc(p.x + p.ox, p.y + p.oy, 1.1 + k * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return moving;
    };

    const loop = () => {
      raf = draw() ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const onLeave = () => {
      mouse.x = mouse.y = -9999;
      if (!raf) raf = requestAnimationFrame(loop);
    };

    readColors();
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const onTheme = () => { readColors(); draw(); };
    window.addEventListener("themechange", onTheme);
    if (!reduce && fine) {
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("themechange", onTheme);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_75%_70%_at_50%_45%,black_35%,transparent_80%)]"
    />
  );
}
