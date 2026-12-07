"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useScroll, useSpring, useMotionValue } from "motion/react";
import { BEZIER } from "@/lib/motion/tokens";

const isFine = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const isFull = () => typeof document !== "undefined" && document.documentElement.dataset.motion === "full";

/* ---------------- MagneticButton (Motion) ---------------- */

/** Envuelve un botón: lo atrae un poco hacia el cursor (máx. 8 px). Solo escritorio y animaciones completas. */
export function MagneticButton({ children, strength = 0.22, max = 8 }: { children: ReactNode; strength?: number; max?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 220, damping: 18, mass: 0.4 });
  const y = useSpring(my, { stiffness: 220, damping: 18, mass: 0.4 });
  const [on, setOn] = useState(false);
  useEffect(() => setOn(isFine() && isFull()), []);

  return (
    <motion.span
      ref={ref}
      className="magnetic"
      style={on ? { x, y } : undefined}
      onPointerMove={(e) => {
        if (!on || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * strength;
        const dy = (e.clientY - (r.top + r.height / 2)) * strength;
        mx.set(Math.max(-max, Math.min(max, dx)));
        my.set(Math.max(-max, Math.min(max, dy)));
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}

/* ---------------- AnimatedCounter (Motion) ---------------- */

/**
 * Número que pasa del valor anterior al nuevo. Redondea a entero en cada cuadro y termina
 * exactamente en el valor real; si cambia la unidad (moneda), cambia sin interpolar.
 */
export function AnimatedCounter({ value, format, unitKey, duration = 0.55 }: { value: number; format: (n: number) => string; unitKey?: string; duration?: number }) {
  const [text, setText] = useState(() => format(value));
  const prev = useRef({ value, unitKey });
  const fmt = useRef(format);
  fmt.current = format;

  useEffect(() => {
    const p = prev.current;
    prev.current = { value, unitKey };
    if (p.unitKey !== unitKey || !isFull() || p.value === value) {
      setText(fmt.current(value));
      return;
    }
    const controls = animate(p.value, value, {
      duration,
      ease: BEZIER.out,
      onUpdate: (v) => setText(fmt.current(Math.round(v))),
      onComplete: () => setText(fmt.current(value)),
    });
    return () => controls.stop();
  }, [value, unitKey, duration]);

  return <span className="counter">{text}</span>;
}

/* ---------------- SpotlightCard (hook) ---------------- */

/**
 * Reflejo metálico que sigue al cursor e inclinación 3D moderada, por variables CSS
 * (--mx, --my, --px, --py, --rx, --ry). Interpolado con requestAnimationFrame; vuelve suave al salir.
 */
export function useSpotlight<T extends HTMLElement>(tilt = 6) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !isFine() || !isFull()) return;
    let raf = 0;
    const cur = { rx: 0, ry: 0, px: 0, py: 0 };
    const tgt = { rx: 0, ry: 0, px: 0, py: 0 };
    const loop = () => {
      let moving = false;
      for (const k of ["rx", "ry", "px", "py"] as const) {
        cur[k] += (tgt[k] - cur[k]) * 0.14;
        if (Math.abs(tgt[k] - cur[k]) > 0.001) moving = true;
      }
      el.style.setProperty("--rx", `${cur.rx.toFixed(3)}deg`);
      el.style.setProperty("--ry", `${cur.ry.toFixed(3)}deg`);
      el.style.setProperty("--px", cur.px.toFixed(4));
      el.style.setProperty("--py", cur.py.toFixed(4));
      raf = moving ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--mx", `${((px + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${((py + 0.5) * 100).toFixed(1)}%`);
      tgt.rx = -py * tilt;
      tgt.ry = px * tilt;
      tgt.px = px;
      tgt.py = py;
      kick();
    };
    const enter = () => el.setAttribute("data-spot", "on");
    const leave = () => {
      el.removeAttribute("data-spot");
      tgt.rx = tgt.ry = tgt.px = tgt.py = 0;
      kick();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, [tilt]);
  return ref;
}

/* ---------------- ScrollProgress (Motion) ---------------- */

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return <motion.div className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}
