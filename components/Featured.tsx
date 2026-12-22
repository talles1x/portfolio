"use client";

import type React from "react";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { featured } from "@/lib/data";
import { ArrowUpRight } from "./Icons";

/**
 * Projetos em destaque. Cada projeto entra quando chega na tela:
 * a imagem se abre de baixo para cima e sai do zoom, e as linhas de texto
 * sobem uma depois da outra. Com o scroll, a imagem anda um pouco mais devagar
 * que a página (parallax leve). Tudo desliga com prefers-reduced-motion.
 */
export function Featured() {
  const root = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = root.current;
    if (!list) return;
    const items = Array.from(list.querySelectorAll<HTMLElement>("[data-reveal]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      items.forEach((el) => el.setAttribute("data-on", ""));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.querySelectorAll("[data-reveal]").forEach((el) => el.setAttribute("data-on", ""));
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    list.querySelectorAll(":scope > li").forEach((el) => io.observe(el));

    // parallax: só transform, agendado no próximo quadro
    const frames = Array.from(list.querySelectorAll<HTMLElement>("[data-parallax]"));
    let pending = false;
    const step = () => {
      pending = false;
      const vh = window.innerHeight;
      frames.forEach((el) => {
        const r = el.parentElement!.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh; // -1..1 em torno do centro da tela
        el.style.setProperty("--py", `${(p * -6).toFixed(2)}%`);
      });
    };
    const ask = () => {
      if (!pending) {
        pending = true;
        requestAnimationFrame(step);
      }
    };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    step();
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  return (
    <ol ref={root} className="feat-list space-y-24 sm:space-y-32">
      {featured.map((p, i) => {
        const flip = i % 2 === 1;
        return (
          <li key={p.title} className="feat grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* imagem do trabalho */}
            <a
              style={{ "--dir": flip ? 1 : -1 } as React.CSSProperties}
              href={p.href}
              target="_blank"
              rel="noreferrer"
              data-reveal
              className={`feat-frame group relative block overflow-hidden rounded-2xl border border-line bg-surface lg:col-span-7 ${
                flip ? "lg:order-2 lg:col-start-6" : ""
              }`}
              aria-label={`${p.hrefLabel}: ${p.title} (abre em nova aba)`}
            >
              <div data-parallax className="feat-img relative aspect-[16/10]">
                <div className="feat-zoom absolute inset-0">
                <Image
                  src={p.image.src}
                  alt={p.image.alt}
                  fill
                  sizes="(min-width: 1024px) 640px, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  style={{ objectPosition: p.image.position ?? "center top" }}
                  priority={i === 0}
                />
                </div>
              </div>
              <span className="feat-tag absolute right-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white backdrop-blur-sm">
                {p.hrefLabel}
                <ArrowUpRight className="size-3.5" />
              </span>
            </a>

            {/* texto */}
            <div data-reveal className={`feat-text lg:col-span-5 ${flip ? "lg:order-1 lg:col-start-1" : ""}`}>
              <p style={{ "--i": 0 } as React.CSSProperties} className="line font-mono text-xs uppercase tracking-[0.16em] text-muted">
                <span className="text-accent">{String(i + 1).padStart(2, "0")}</span>
                <span aria-hidden> / {String(featured.length).padStart(2, "0")} · </span>
                <span className="sr-only">, </span>
                {p.kind}
              </p>
              <h3 style={{ "--i": 1 } as React.CSSProperties} className="line mt-4 text-4xl font-semibold leading-[0.95] tracking-[-0.04em] text-fg sm:text-6xl">
                {p.title}
              </h3>
              <p style={{ "--i": 2 } as React.CSSProperties} className="line mt-5 text-lg leading-relaxed text-muted">{p.summary}</p>
              <ul style={{ "--i": 3 } as React.CSSProperties} className="line mt-6 divide-y divide-line border-y border-line">
                {p.points.map((pt) => (
                  <li key={pt} className="py-3 text-[15px] text-fg/90">
                    {pt}
                  </li>
                ))}
              </ul>
              <p style={{ "--i": 4 } as React.CSSProperties} className="line mt-5 font-mono text-xs text-muted">{p.stack.join(" / ")}</p>
              <div style={{ "--i": 5 } as React.CSSProperties} className="line mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                <a
                  href={p.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group/l inline-flex min-h-11 items-center gap-1.5 border-b-2 border-accent pb-0.5 font-semibold text-fg"
                >
                  {p.hrefLabel}
                  <ArrowUpRight className="size-4 transition-transform group-hover/l:-translate-y-0.5 group-hover/l:translate-x-0.5" />
                  <span className="sr-only">(abre em nova aba)</span>
                </a>
                {p.code && (
                  <a
                    href={p.code}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center gap-1.5 text-muted transition-colors hover:text-fg"
                  >
                    Código
                    <ArrowUpRight className="size-4" />
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
