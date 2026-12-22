"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "./Icons";

/**
 * Minijogo em 3 fases, uma por aba, mostrando o que eu faço:
 * 1. Design: montar a tela arrastando as peças (ou tocando nelas).
 * 2. Bot: classificar mensagens reais de clientes, como o meu chatbot faz.
 * 3. Automação: ligar regras e ver a fila de tarefas sumir sozinha.
 */
const tabs = [
  { id: "design", label: "Design", hint: "monte" },
  { id: "bot", label: "Bot", hint: "treine" },
  { id: "auto", label: "Automação", hint: "ligue" },
] as const;
type TabId = (typeof tabs)[number]["id"];

export function DesignCode() {
  const [tab, setTab] = useState<TabId>("design");
  const [done, setDone] = useState<Record<TabId, boolean>>({ design: false, bot: false, auto: false });
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const finish = (id: TabId) => setDone((d) => ({ ...d, [id]: true }));
  const go = (id: TabId) => setTab(id);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + tabs.length) % tabs.length;
    setTab(tabs[next].id);
    refs.current[next]?.focus();
  };

  return (
    <div id="design-code" className="rounded-3xl border border-line bg-surface p-3 shadow-[0_30px_80px_-40px_rgb(124_58_237/0.45)]">
      <div role="tablist" aria-label="Minijogo: design, bot e automação" className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
        {tabs.map((t, i) => {
          const selected = tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`flex min-h-11 flex-col items-center justify-center rounded-xl text-sm font-medium transition-colors sm:flex-row sm:gap-2 ${
                selected ? "bg-bg text-fg shadow-sm" : "text-muted hover:text-fg"
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {done[t.id] && <Check className="size-3.5 text-emerald-500" />}
                {t.label}
              </span>
              <span className={`font-mono text-[10px] ${selected ? "text-accent" : "text-muted"}`}>{t.hint}</span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="relative mt-3 h-[390px] overflow-hidden rounded-2xl border border-line bg-bg"
      >
        <div aria-hidden className="canvas-grid absolute inset-0" />
        <div key={tab} className="rise relative flex h-full flex-col p-4">
          {tab === "design" && <BuildGame onDone={() => finish("design")} next={() => go("bot")} />}
          {tab === "bot" && <BotGame onDone={() => finish("bot")} next={() => go("auto")} />}
          {tab === "auto" && <AutoGame onDone={() => finish("auto")} />}
        </div>
      </div>
    </div>
  );
}

/* ---------- partes comuns ---------- */

function Header({ step, title }: { step: number; title: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <p className="text-sm font-semibold text-fg">{title}</p>
      <span className="shrink-0 font-mono text-[11px] text-muted">
        <span className="text-accent">0{step}</span> / 03
      </span>
    </div>
  );
}

function Win({ text, cta, onCta, onReset }: { text: React.ReactNode; cta?: string; onCta?: () => void; onReset: () => void }) {
  return (
    <div className="mt-auto flex items-center justify-between gap-3 pt-3 text-xs" aria-live="polite">
      <p className="text-muted">{text}</p>
      <span className="flex shrink-0 items-center gap-3">
        <button type="button" onClick={onReset} className="text-muted hover:text-fg">
          De novo
        </button>
        {cta && (
          <button
            type="button"
            onClick={onCta}
            className="min-h-9 rounded-full bg-accent-solid px-4 font-semibold text-on-accent transition-transform hover:scale-[1.03] active:scale-95"
          >
            {cta} →
          </button>
        )}
      </span>
    </div>
  );
}

/* ---------- 1. Design: monte a tela ---------- */

const pieces = [
  { id: "meta", label: "Horário e vagas" },
  { id: "route", label: "Rota" },
  { id: "price", label: "Preço" },
  { id: "cta", label: "Botão" },
] as const;
type PieceId = (typeof pieces)[number]["id"];
const tilt = ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6"];

function PieceView({ id }: { id: PieceId }) {
  if (id === "meta")
    return (
      <span className="flex w-full items-center justify-between gap-4 font-mono text-[11px] text-muted">
        <span>Hoje · 07:30</span>
        <span>12 vagas</span>
      </span>
    );
  if (id === "route") return <span className="text-base font-semibold tracking-tight text-fg">Monteiro → Campina Grande</span>;
  if (id === "price")
    return (
      <span className="block">
        <span className="block text-[10px] text-muted">a partir de</span>
        <span className="block text-xl font-semibold leading-tight text-fg">R$ 45</span>
      </span>
    );
  return <span className="inline-block rounded-full bg-accent-solid px-4 py-2 text-sm font-semibold text-on-accent">Reservar</span>;
}

function BuildGame({ onDone, next }: { onDone: () => void; next: () => void }) {
  const [placed, setPlaced] = useState<PieceId[]>([]);
  const [wrong, setWrong] = useState<PieceId | null>(null);
  const slots = useRef<Partial<Record<PieceId, HTMLDivElement | null>>>({});
  const drag = useRef<{ id: PieceId; x: number; y: number; el: HTMLElement; moved: boolean } | null>(null);
  const all = placed.length === pieces.length;

  useEffect(() => {
    if (all) onDone();
  }, [all, onDone]);

  const place = (id: PieceId) => setPlaced((p) => (p.includes(id) ? p : [...p, id]));

  const down = (e: React.PointerEvent<HTMLButtonElement>, id: PieceId) => {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    drag.current = { id, x: e.clientX, y: e.clientY, el, moved: false };
    el.style.transition = "none";
    el.style.zIndex = "20";
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    d.el.style.transform = `translate(${dx}px, ${dy}px) rotate(0deg) scale(1.05)`;
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    d.el.style.transition = "";
    d.el.style.transform = "";
    d.el.style.zIndex = "";
    if (!d.moved) return place(d.id); // toque simples também encaixa
    const hit = (Object.entries(slots.current) as [PieceId, HTMLDivElement][]).find(([, s]) => {
      const r = s.getBoundingClientRect();
      return e.clientX > r.left - 16 && e.clientX < r.right + 16 && e.clientY > r.top - 16 && e.clientY < r.bottom + 16;
    });
    if (hit?.[0] === d.id) place(d.id);
    else if (hit) {
      setWrong(d.id);
      window.setTimeout(() => setWrong(null), 450);
    }
  };

  const slot = (id: PieceId, cls: string) => {
    const on = placed.includes(id);
    return (
      <div
        ref={(el) => {
          slots.current[id] = el;
        }}
        className={`slot ${cls} rounded-lg transition-colors ${on ? "is-on" : "border border-dashed border-accent/40 bg-accent/5"}`}
      >
        {on ? (
          <span className="slot-in block">
            <PieceView id={id} />
          </span>
        ) : (
          <span className="block font-mono text-[10px] text-accent/70">{pieces.find((p) => p.id === id)!.label}</span>
        )}
      </div>
    );
  };

  return (
    <>
      <Header step={1} title={all ? "Tela montada." : "Arraste as peças para montar a tela"} />
      <div className={`mx-auto mt-4 w-full max-w-[300px] rounded-2xl border bg-surface p-4 transition-colors ${all ? "border-accent" : "border-line"}`}>
        {slot("meta", "flex h-6 items-center px-2")}
        {slot("route", "mt-2 flex h-8 items-center px-2")}
        <div className="mt-3 flex items-end justify-between gap-3">
          {slot("price", "flex h-12 w-24 items-center px-2")}
          {slot("cta", "flex h-10 w-28 items-center justify-center px-1")}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {pieces.map((p, i) =>
          placed.includes(p.id) ? null : (
            <button
              key={p.id}
              type="button"
              onPointerDown={(e) => down(e, p.id)}
              onPointerMove={move}
              onPointerUp={up}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), place(p.id))}
              aria-label={`Encaixar ${p.label}`}
              className={`piece ${tilt[i]} ${wrong === p.id ? "is-wrong" : ""} touch-none cursor-grab select-none rounded-xl border border-line bg-surface px-3 py-2 shadow-lg shadow-black/20 active:cursor-grabbing`}
            >
              <PieceView id={p.id} />
            </button>
          ),
        )}
      </div>

      {all ? (
        <Win text="Do Figma ao componente." cta="Treinar o bot" onCta={next} onReset={() => setPlaced([])} />
      ) : (
        <p className="mt-auto pt-3 text-center font-mono text-[11px] text-muted">
          {placed.length} / {pieces.length} · ou toque na peça
        </p>
      )}
    </>
  );
}

/* ---------- 2. Bot: classifique as mensagens ---------- */

const boxes = ["Financeiro", "Suporte", "Atendente"] as const;
type Box = (typeof boxes)[number];
const messages: { text: string; box: Box }[] = [
  { text: "me manda a segunda via do boleto", box: "Financeiro" },
  { text: "a internet caiu aqui em casa desde cedo", box: "Suporte" },
  { text: "quero falar com uma pessoa por favor", box: "Atendente" },
  { text: "consigo pagar só sexta, pode ser?", box: "Financeiro" },
  { text: "a luz do roteador tá piscando vermelho", box: "Suporte" },
];

function BotGame({ onDone, next }: { onDone: () => void; next: () => void }) {
  const [i, setI] = useState(0);
  const [hits, setHits] = useState(0);
  const [last, setLast] = useState<{ ok: boolean; box: Box } | null>(null);
  const end = i >= messages.length;

  useEffect(() => {
    if (end) onDone();
  }, [end, onDone]);

  const pick = (b: Box) => {
    if (end || last) return;
    const ok = messages[i].box === b;
    if (ok) setHits((h) => h + 1);
    setLast({ ok, box: messages[i].box });
    window.setTimeout(() => {
      setLast(null);
      setI((n) => n + 1);
    }, 650);
  };
  const reset = () => {
    setI(0);
    setHits(0);
    setLast(null);
  };

  return (
    <>
      <Header step={2} title={end ? "Bot treinado." : "Para onde vai essa mensagem?"} />
      <div className="mt-4 flex flex-1 flex-col justify-center gap-2">
        {!end ? (
          <>
            <p className="font-mono text-[10px] text-muted">cliente · WhatsApp · {i + 1} de {messages.length}</p>
            <div key={i} className="bubble-in max-w-[85%] rounded-2xl rounded-tl-sm border border-line bg-surface px-4 py-3 text-[15px] text-fg">
              {messages[i].text}
            </div>
            <p className={`h-5 font-mono text-[11px] ${last ? (last.ok ? "text-emerald-500" : "text-rose-400") : ""}`} aria-live="polite">
              {last && (last.ok ? `✓ ${last.box}` : `✗ era ${last.box}`)}
            </p>
          </>
        ) : (
          <div className="text-center">
            <p className="text-5xl font-semibold tracking-[-0.04em] text-fg">
              {hits}
              <span className="text-muted">/{messages.length}</span>
            </p>
            <p className="mx-auto mt-3 max-w-[260px] text-sm text-muted">
              O bot que fiz pra um provedor faz isso sozinho com <span className="text-fg">mais de 100 frases reais</span>.
            </p>
          </div>
        )}
      </div>
      {!end ? (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {boxes.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => pick(b)}
              className={`min-h-11 rounded-xl border text-sm font-medium transition-all active:scale-95 ${
                last?.box === b ? "border-accent bg-accent/15 text-fg" : "border-line bg-surface text-muted hover:border-accent/60 hover:text-fg"
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      ) : (
        <Win text="Atendimento sem fila." cta="Automatizar" onCta={next} onReset={reset} />
      )}
    </>
  );
}

/* ---------- 3. Automação: ligue as regras ---------- */

const rules = [
  { id: "boleto", when: "boleto venceu", then: "manda lembrete", task: "Lembrar cliente do boleto", min: 4 },
  { id: "reserva", when: "nova reserva", then: "confirma no WhatsApp", task: "Confirmar reserva", min: 3 },
  { id: "post", when: "vídeo aprovado", then: "agenda o post", task: "Agendar post do cliente", min: 6 },
] as const;
type RuleId = (typeof rules)[number]["id"];

function AutoGame({ onDone }: { onDone: () => void }) {
  const [on, setOn] = useState<RuleId[]>([]);
  const [queue, setQueue] = useState<{ k: number; r: RuleId }[]>([]);
  const [saved, setSaved] = useState(0);
  const seq = useRef(0);
  const all = on.length === rules.length;

  // a fila enche sozinha; regra ligada resolve a tarefa dela na hora
  useEffect(() => {
    const t = window.setInterval(() => {
      const r = rules[seq.current % rules.length];
      seq.current++;
      setQueue((q) => (q.length >= 5 ? q : [...q, { k: seq.current, r: r.id }]));
    }, 900);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    const solved = queue.filter((q) => on.includes(q.r));
    if (!solved.length) return;
    const t = window.setTimeout(() => {
      setQueue((q) => q.filter((x) => !on.includes(x.r)));
      setSaved((s) => s + solved.reduce((a, q) => a + rules.find((r) => r.id === q.r)!.min, 0));
    }, 380);
    return () => window.clearTimeout(t);
  }, [queue, on]);
  useEffect(() => {
    if (all) onDone();
  }, [all, onDone]);

  const toggle = (id: RuleId) => setOn((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));

  return (
    <>
      <Header step={3} title={all ? "Tudo no automático." : "Ligue as regras e veja a fila sumir"} />
      <div className="mt-3 space-y-1.5">
        {rules.map((r) => {
          const active = on.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              role="switch"
              aria-checked={active}
              onClick={() => toggle(r.id)}
              className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-[13px] transition-colors ${
                active ? "border-accent/60 bg-accent/10" : "border-line bg-surface hover:border-accent/40"
              }`}
            >
              <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${active ? "bg-accent-solid" : "bg-surface-2"}`}>
                <span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${active ? "left-[18px]" : "left-0.5"}`} />
              </span>
              <span className="text-muted">
                quando <span className="text-fg">{r.when}</span> → <span className="text-fg">{r.then}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-muted">
        <span>fila de tarefas manuais</span>
        <span>
          <span className="text-accent">{saved}</span> min economizados
        </span>
      </div>
      <ul className="mt-1.5 flex-1 space-y-1 overflow-hidden">
        {queue.map((q) => {
          const r = rules.find((x) => x.id === q.r)!;
          const solving = on.includes(q.r);
          return (
            <li
              key={q.k}
              className={`task-in flex items-center justify-between rounded-lg border border-line px-3 py-1.5 text-xs transition-all duration-300 ${
                solving ? "translate-x-6 border-emerald-500/40 text-emerald-500 opacity-0" : "text-fg"
              }`}
            >
              {r.task}
              <span className="font-mono text-[10px] text-muted">{r.min} min</span>
            </li>
          );
        })}
        {!queue.length && <li className="pt-2 text-center text-xs text-muted">Fila vazia. Ninguém precisou fazer nada.</li>}
      </ul>
      {all && <Win text="É isso que eu faço no dia a dia." onReset={() => { setOn([]); setSaved(0); }} />}
    </>
  );
}
