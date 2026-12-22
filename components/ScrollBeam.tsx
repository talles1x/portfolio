"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Um feixe roxo que vai se desenhando pela página conforme a rolagem,
 * serpenteando entre as seções com uma ponta brilhante que guia o caminho.
 * Fica atrás do conteúdo e não captura clique. Com movimento reduzido,
 * o traço aparece inteiro e parado, sem a ponta.
 */
export function ScrollBeam() {
  const wrap = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const head = useRef<SVGGElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; d: string } | null>(null);

  // monta o caminho a partir das seções reais da página
  useEffect(() => {
    const host = wrap.current?.parentElement;
    if (!host) return;
    const build = () => {
      const w = host.clientWidth;
      const h = host.scrollHeight;
      const top = host.getBoundingClientRect().top + window.scrollY;
      const secs = Array.from(host.querySelectorAll<HTMLElement>(":scope > section, :scope > main > section"));
      const pad = w < 640 ? 10 : Math.max(24, (w - 1152) / 2 - 24);
      const L = pad, R = w - pad;
      const pts: [number, number][] = [[w * 0.62, 90]];
      secs.forEach((s, i) => {
        const y = s.getBoundingClientRect().top + window.scrollY - top;
        if (i === 0) return;
        const x = i % 2 ? L : R;
        pts.push([x, y + 70]);
        pts.push([x, y + s.offsetHeight - 70]);
      });
      pts.push([w / 2, h - 40]);
      // curva suave (Catmull-Rom → Bézier)
      let d = `M${pts[0][0]},${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
      }
      setGeo({ w, h, d });
    };
    build();
    const ro = new ResizeObserver(build);
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  // desenha conforme a rolagem
  useEffect(() => {
    const p = path.current, q = glow.current, g = head.current, el = wrap.current;
    if (!geo || !p || !q || !g || !el) return;
    const total = p.getTotalLength();
    p.style.strokeDasharray = q.style.strokeDasharray = `${total}`;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      p.style.strokeDashoffset = q.style.strokeDashoffset = "0";
      g.style.display = "none";
      return;
    }
    // tabela comprimento → y para achar rápido onde a ponta deve estar
    const N = Math.ceil(total / 12);
    const ys = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) ys[i] = p.getPointAtLength((i / N) * total).y;
    for (let i = 1; i <= N; i++) ys[i] = Math.max(ys[i], ys[i - 1]);

    let raf = 0, cur = 0;
    const target = () => {
      const top = el.getBoundingClientRect().top;
      const y = window.innerHeight * 0.62 - top;
      let lo = 0, hi = N;
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (ys[m] < y) lo = m + 1;
        else hi = m;
      }
      return (lo / N) * total;
    };
    const tick = () => {
      const t = target();
      cur += (t - cur) * 0.12;
      if (Math.abs(t - cur) < 0.5) cur = t;
      p.style.strokeDashoffset = q.style.strokeDashoffset = `${total - cur}`;
      const a = p.getPointAtLength(cur);
      const b = p.getPointAtLength(Math.max(0, cur - 6));
      const ang = (Math.atan2(a.y - b.y, a.x - b.x) * 180) / Math.PI;
      g.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${ang})`);
      g.style.opacity = cur > 4 && cur < total - 4 ? "1" : "0";
      raf = cur === t ? 0 : requestAnimationFrame(tick);
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    cur = target();
    tick();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [geo]);

  return (
    <div ref={wrap} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden" style={{ height: geo?.h ?? 0 }}>
      {geo && (
        <svg width={geo.w} height={geo.h} className="block">
          <defs>
            <filter id="beam-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
            <radialGradient id="beam-head">
              <stop offset="0" stopColor="#fff" />
              <stop offset="0.35" stopColor="var(--accent)" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* rastro fraco do caminho inteiro */}
          <path d={geo.d} fill="none" stroke="var(--accent)" strokeOpacity="0.07" strokeWidth="1" strokeDasharray="2 8" />
          {/* brilho + traço desenhado */}
          <g>
            <path ref={glow} d={geo.d} fill="none" stroke="var(--accent)" strokeWidth="6" strokeOpacity="0.5" strokeLinecap="round" filter="url(#beam-glow)" />
            <path ref={path} d={geo.d} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          {/* ponta da flecha */}
          <g ref={head} style={{ opacity: 0, transition: "opacity 300ms" }}>
            <circle r="22" fill="url(#beam-head)" opacity="0.55" />
            <path d="M-14,-5 L4,0 L-14,5 Z" fill="var(--accent)" />
            <circle r="2.6" fill="#fff" />
          </g>
        </svg>
      )}
    </div>
  );
}
