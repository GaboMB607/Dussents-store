"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** true dentro de las copias de relleno: los hijos pueden quitarse del orden de tabulación. */
const CopyCtx = createContext(false);
export const useIsMarqueeCopy = () => useContext(CopyCtx);

/**
 * Marquesina infinita sin saltos: el contenido se repite tantas veces como haga falta para cubrir
 * el ancho, y un bucle requestAnimationFrame mueve la pista con translate3d a `speed` px/s.
 * Al pausar (hover, foco, botón, fuera de pantalla) frena con suavidad en vez de cortar.
 * Si cambian los datos, conserva la posición: la animación no se reinicia.
 */
export function InfiniteMarquee({
  children,
  speed = 30,
  direction = "left",
  paused = false,
  manualOnMobile = false,
  gap = 20,
  className = "",
  label,
  onActivity,
}: {
  children: ReactNode;
  speed?: number;
  direction?: "left" | "right";
  paused?: boolean;
  manualOnMobile?: boolean;
  gap?: number;
  className?: string;
  label?: string;
  onActivity?: (state: { hover: boolean; focus: boolean }) => void;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);
  const [mode, setMode] = useState<"auto" | "manual" | "still">("still");
  const hover = useRef(false);
  const focus = useRef(false);
  const visible = useRef(false);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const width = useRef(0);
  const x = useRef(0);
  const v = useRef(0);

  // Modo: auto (animado), manual (desliza el usuario, móvil) o still (movimiento reducido).
  useEffect(() => {
    const decide = () => {
      const full = document.documentElement.dataset.motion === "full";
      const mobile = window.matchMedia("(max-width: 767px)").matches;
      setMode(manualOnMobile && mobile ? "manual" : full ? "auto" : "still");
    };
    decide();
    const mq = window.matchMedia("(max-width: 767px)");
    mq.addEventListener("change", decide);
    return () => mq.removeEventListener("change", decide);
  }, [manualOnMobile]);

  // Mide el grupo y calcula cuántas copias cubren el viewport + 1.
  useLayoutEffect(() => {
    if (mode !== "auto") return;
    const measure = () => {
      const g = first.current;
      const vp = viewport.current;
      if (!g || !vp) return;
      width.current = g.offsetWidth + gap;
      const need = Math.max(2, Math.ceil(vp.clientWidth / Math.max(1, width.current)) + 1);
      setCopies((c) => (c === need ? c : need));
      if (direction === "right" && x.current === 0) x.current = -width.current;
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (first.current) ro.observe(first.current);
    if (viewport.current) ro.observe(viewport.current);
    return () => ro.disconnect();
  }, [mode, gap, direction, children]);

  // Bucle de animación.
  useEffect(() => {
    if (mode !== "auto") {
      if (track.current) track.current.style.transform = "";
      return;
    }
    let raf = 0;
    let last = performance.now();
    const io = new IntersectionObserver(([e]) => {
      visible.current = !!e?.isIntersecting;
      if (visible.current && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const stop = pausedRef.current || hover.current || focus.current || document.hidden;
      const target = stop ? 0 : speed;
      v.current += (target - v.current) * Math.min(1, dt * 6); // frenado y arranque suaves
      const w = width.current;
      if (w > 0) {
        x.current += (direction === "left" ? -1 : 1) * v.current * dt;
        if (x.current <= -w) x.current += w;
        if (x.current > 0) x.current -= w;
        if (track.current) track.current.style.transform = `translate3d(${x.current.toFixed(2)}px,0,0)`;
      }
      if (visible.current) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    if (viewport.current) io.observe(viewport.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [mode, speed, direction]);

  const n = mode === "auto" ? copies : 1;
  return (
    <div
      ref={viewport}
      className={`im im--${mode} ${className}`}
      aria-label={label}
      role={label ? "region" : undefined}
      onPointerEnter={() => {
        hover.current = true;
        onActivity?.({ hover: true, focus: focus.current });
      }}
      onPointerLeave={() => {
        hover.current = false;
        onActivity?.({ hover: false, focus: focus.current });
      }}
      onFocus={() => {
        focus.current = true;
        onActivity?.({ hover: hover.current, focus: true });
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          focus.current = false;
          onActivity?.({ hover: hover.current, focus: false });
        }
      }}
    >
      <div ref={track} className="im__track" style={{ gap }} data-marquee-track>
        {Array.from({ length: n }, (_, i) => (
          <div
            key={i}
            ref={i === 0 ? first : undefined}
            className="im__group"
            style={{ gap }}
            aria-hidden={i > 0 ? true : undefined}
          >
            <CopyCtx.Provider value={i > 0}>{children}</CopyCtx.Provider>
          </div>
        ))}
      </div>
    </div>
  );
}
