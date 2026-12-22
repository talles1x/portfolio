"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { crafts } from "@/lib/data";

/**
 * O que eu faço: palavras grandes em lista. No desktop, passar o mouse numa linha
 * faz a imagem real daquele trabalho aparecer seguindo o cursor. No celular
 * (sem hover) a imagem aparece pequena ao lado da palavra.
 */
export function HoverList() {
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    const ul = list.current;
    if (!el || !ul) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const tick = () => {
      cx += (x - cx) * (reduce ? 1 : 0.18);
      cy += (y - cy) * (reduce ? 1 : 0.18);
      el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const r = ul.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    ul.addEventListener("pointermove", onMove);
    return () => {
      ul.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="relative">
      <ul ref={list} className="relative border-t border-line" onPointerLeave={() => setActive(null)}>
        {crafts.map((c, i) => (
          <li
            key={c.word}
            onPointerEnter={() => setActive(i)}
            className={`craft group grid grid-cols-[1fr_auto] items-center gap-4 border-b border-line py-6 sm:grid-cols-[110px_1fr_1.1fr] sm:gap-8 sm:py-8 ${
              active !== null && active !== i ? "is-dim" : ""
            }`}
          >
            <span className="hidden font-mono text-xs text-muted sm:block">
              <span className="text-accent">{String(i + 1).padStart(2, "0")}</span> / {c.tag}
            </span>
            <span className="craft-word text-5xl font-semibold leading-none tracking-[-0.045em] text-fg sm:text-7xl lg:text-8xl">
              {c.word}
            </span>
            <span className="col-span-2 max-w-md text-base leading-relaxed text-muted sm:col-span-1">
              {c.text}
              <a href={c.href} target="_blank" rel="noreferrer" className="mt-2 block w-fit font-mono text-xs text-accent hover:underline">
                {c.linkLabel} ↗<span className="sr-only"> (abre em nova aba)</span>
              </a>
            </span>
            {/* miniatura no celular */}
            <span className="relative col-start-2 row-start-1 block h-16 w-24 overflow-hidden rounded-lg border border-line sm:hidden">
              <Image src={c.image} alt="" fill sizes="96px" className="object-cover" />
            </span>
          </li>
        ))}
      </ul>

      {/* imagem que segue o cursor (desktop) */}
      <div
        ref={box}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-10 hidden sm:block"
      >
        <div className="relative -translate-x-1/2 -translate-y-1/2">
          {crafts.map((c, i) => (
            <div
              key={c.word}
              className={`craft-img absolute left-0 top-0 h-[230px] w-[320px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl shadow-2xl shadow-black/40 ${
                active === i ? "is-on" : ""
              }`}
            >
              <Image src={c.image} alt="" fill sizes="320px" className="object-cover" style={{ objectPosition: c.position ?? "center" }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
