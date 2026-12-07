"use client";

// Registro único de GSAP y ScrollTrigger (solo en el cliente).
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

let registered = false;
export function ensureGsap() {
  if (registered || typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  gsap.defaults({ ease: "power3.out" });
  registered = true;
  if (process.env.NODE_ENV === "development") Object.assign(window, { gsap, ScrollTrigger });
}
ensureGsap();

/** ¿Animaciones completas? Lo decide el atributo que pone el script del <head> (sistema o preferencia guardada). */
export function motionFull(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.motion === "full";
}

export function finePointer(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export { gsap, ScrollTrigger, useGSAP };
