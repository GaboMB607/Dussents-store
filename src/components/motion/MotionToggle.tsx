"use client";

import { Sparkles, PauseCircle } from "lucide-react";
import { useMotionPref } from "./MotionProvider";

/** Control accesible para pausar o activar todo el movimiento continuo. */
export function MotionToggle({ variant = "link" }: { variant?: "link" | "hint" }) {
  const { full, pref, systemReduced, setPref } = useMotionPref();

  if (variant === "hint") {
    // Solo aparece cuando el sistema pide menos movimiento y la persona no ha elegido nada.
    if (!(systemReduced && pref === "system")) return null;
    return (
      <button type="button" className="motion-hint" onClick={() => setPref("full")}>
        <Sparkles size={16} aria-hidden="true" />
        Tu sistema pide menos movimiento. Activar animaciones
      </button>
    );
  }

  return (
    <button
      type="button"
      className="motion-toggle"
      aria-pressed={!full}
      onClick={() => setPref(full ? "reduced" : "full")}
    >
      {full ? <PauseCircle size={16} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
      {full ? "Reducir animaciones" : "Activar animaciones"}
    </button>
  );
}
