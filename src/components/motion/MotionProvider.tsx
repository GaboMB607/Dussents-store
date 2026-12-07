"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { ScrollTrigger, ensureGsap } from "@/lib/motion/gsap";
import { MOTION_KEY } from "@/lib/motion/headScript";

type Pref = "system" | "full" | "reduced";
interface MotionValue {
  /** true = animaciones completas */
  full: boolean;
  pref: Pref;
  systemReduced: boolean;
  setPref(p: Pref): void;
}

const Ctx = createContext<MotionValue>({ full: false, pref: "system", systemReduced: false, setPref: () => {} });
const KEY = MOTION_KEY;

export function MotionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ full: boolean; pref: Pref; systemReduced: boolean }>({ full: false, pref: "system", systemReduced: false });

  const apply = useCallback((pref: Pref) => {
    const sys = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const full = pref === "full" || (pref === "system" && !sys);
    const d = document.documentElement;
    d.dataset.motion = full ? "full" : "reduced";
    d.dataset.motionPref = pref;
    setState({ full, pref, systemReduced: sys });
  }, []);

  useEffect(() => {
    ensureGsap();
    const saved = localStorage.getItem(KEY);
    apply(saved === "full" || saved === "reduced" ? saved : "system");
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => apply((localStorage.getItem(KEY) as Pref | null) ?? "system");
    mq.addEventListener("change", onChange);

    // Pausa las animaciones CSS ambientales que están fuera de pantalla.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) (e.target as HTMLElement).dataset.offscreen = String(!e.isIntersecting);
      },
      { rootMargin: "100px 0px" },
    );
    const observe = () => document.querySelectorAll("[data-ambient-scope]").forEach((el) => io.observe(el));
    observe();
    const mo = new MutationObserver(observe);
    mo.observe(document.body, { childList: true, subtree: true });

    // Pestaña oculta: todo en pausa.
    const onVis = () => (document.documentElement.dataset.tabHidden = String(document.hidden));
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mq.removeEventListener("change", onChange);
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [apply]);

  const setPref = useCallback(
    (p: Pref) => {
      if (p === "system") localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, p);
      apply(p);
      // Recalcula ScrollTrigger y recarga para que cada componente arranque en el modo nuevo.
      ScrollTrigger.refresh();
      window.location.reload();
    },
    [apply],
  );

  return (
    <Ctx.Provider value={{ ...state, setPref }}>
      <MotionConfig reducedMotion={state.full ? "never" : "always"}>{children}</MotionConfig>
    </Ctx.Provider>
  );
}

export const useMotionPref = () => useContext(Ctx);
