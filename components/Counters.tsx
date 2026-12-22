"use client";

import { useEffect, useRef } from "react";
import { numbers } from "@/lib/data";

/**
 * Números reais que giram como um odômetro quando entram na tela.
 * O texto final já está no HTML (leitor de tela e sem JavaScript leem certo);
 * a animação só troca a aparência.
 */
export function Counters() {
  const root = useRef<HTMLDListElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.setAttribute("data-on", "");
        io.disconnect();
      },
      { threshold: 0.4 },
    );
    el.setAttribute("data-ready", "");
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <dl ref={root} className="odo-grid grid grid-cols-2 gap-x-8 gap-y-10 border-y border-line py-10 lg:grid-cols-4">
      {numbers.map((n, i) => (
        <div key={n.label}>
          <dt className="sr-only">{n.label}</dt>
          <dd className="text-6xl font-semibold leading-none tracking-[-0.05em] text-fg sm:text-7xl" aria-label={`${n.value}${n.suffix ?? ""}`}>
            <span aria-hidden className="inline-flex">
              {n.value.split("").map((ch, j) =>
                /\d/.test(ch) ? (
                  <span key={j} className="odo">
                    <span className="odo-col" style={{ "--d": Number(ch), "--i": i * 3 + j } as React.CSSProperties}>
                      {Array.from({ length: 10 }, (_, k) => (
                        <span key={k}>{k}</span>
                      ))}
                    </span>
                    <span className="odo-final">{ch}</span>
                  </span>
                ) : (
                  <span key={j}>{ch}</span>
                ),
              )}
              {n.suffix && <span className="text-accent">{n.suffix}</span>}
            </span>
          </dd>
          <dd className="mt-3 max-w-[16rem] text-sm leading-relaxed text-muted">{n.label}</dd>
        </div>
      ))}
    </dl>
  );
}
