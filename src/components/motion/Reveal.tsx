"use client";

import { Fragment, useRef, type ElementType, type ReactNode, type ComponentPropsWithoutRef } from "react";
import { gsap, useGSAP, motionFull } from "@/lib/motion/gsap";
import { DUR, EASE, STAGGER } from "@/lib/motion/tokens";

/* ---------------------------------------------------------------------------
   Revelaciones ligadas al scroll (GSAP ScrollTrigger).
   Las tarjetas animan variables CSS (--rv-y, --rv-x, --rv-s, --rv-o, --rv-clip) que motion.css
   aplica con las propiedades individuales translate/scale/opacity/clip-path. Así la inclinación
   (transform) y el hover nunca compiten con la revelación por la misma propiedad.
--------------------------------------------------------------------------- */

export type RevealVariant = "rise" | "clip" | "scale" | "left" | "right" | "pop";

const FROM: Record<RevealVariant, gsap.TweenVars> = {
  rise: { "--rv-y": "48px", "--rv-o": 0 },
  clip: { "--rv-clip": "100%", "--rv-y": "28px", "--rv-o": 0.4 },
  scale: { "--rv-s": 0.92, "--rv-y": "24px", "--rv-o": 0 },
  left: { "--rv-x": "-40px", "--rv-o": 0 },
  right: { "--rv-x": "40px", "--rv-o": 0 },
  pop: { "--rv-s": 0.6, "--rv-o": 0 },
};
const TO: gsap.TweenVars = { "--rv-y": "0px", "--rv-x": "0px", "--rv-s": 1, "--rv-o": 1, "--rv-clip": "0%" };

export interface RevealOptions {
  variant?: RevealVariant;
  stagger?: number;
  duration?: number;
  start?: string;
  /** selector de los elementos dentro del contenedor; por defecto los hijos directos */
  items?: string;
}

/** Hook base: revela los elementos de `scope` cuando entran en pantalla, una vez. */
export function useReveal(scope: React.RefObject<HTMLElement | null>, opts: RevealOptions = {}) {
  const { variant = "rise", stagger = STAGGER.base, duration = DUR.reveal, start = "top 82%", items } = opts;
  useGSAP(
    () => {
      const root = scope.current;
      if (!root || !motionFull()) return;
      const targets = items ? root.querySelectorAll<HTMLElement>(items) : (Array.from(root.children) as HTMLElement[]);
      if (!targets.length) return;
      gsap.fromTo(targets, { ...FROM[variant] }, {
        ...TO,
        duration,
        ease: variant === "clip" ? EASE.inOut : EASE.out,
        stagger,
        scrollTrigger: { trigger: root, start, once: true },
      });
    },
    { scope, dependencies: [] },
  );
}

type Poly<T extends ElementType> = { as?: T; children?: ReactNode } & RevealOptions & Omit<ComponentPropsWithoutRef<T>, "as" | "children">;

/** Contenedor cuyos hijos aparecen escalonados. */
export function StaggerContainer<T extends ElementType = "div">({ as, children, variant, stagger, duration, start, items, ...rest }: Poly<T>) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, { variant, stagger, duration, start, items });
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag ref={ref} data-rv-scope {...rest}>
      {children}
    </Tag>
  );
}

/** Sección con revelación de los elementos marcados con data-rv-item (o sus hijos directos). */
export function AnimatedSection({ children, variant = "rise", stagger, start, ...rest }: { children: ReactNode } & RevealOptions & ComponentPropsWithoutRef<"section">) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref, { variant, stagger, start, items: "[data-rv-item]" });
  return (
    <section ref={ref} {...rest}>
      {children}
    </section>
  );
}

/**
 * Título con máscara: cada palabra sube desde detrás de su propia máscara.
 * El texto completo está en el HTML desde el servidor (legible sin JavaScript).
 */
export function RevealText<T extends ElementType = "h2">({
  as,
  children,
  delay = 0,
  stagger = 0.045,
  className,
  ...rest
}: { as?: T; children: string; delay?: number; stagger?: number; className?: string } & Omit<ComponentPropsWithoutRef<T>, "as" | "children">) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !motionFull()) return;
      const words = el.querySelectorAll(".rt-i");
      // Inicio y fin explícitos (y: 0 incluido): si React ejecuta el efecto dos veces en desarrollo,
      // GSAP no hereda una transformación previa convertida a píxeles.
      gsap.fromTo(words, { yPercent: 115, y: 0 }, {
        yPercent: 0,
        y: 0,
        duration: 0.9,
        ease: EASE.enter,
        stagger,
        delay,
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    },
    { scope: ref },
  );
  const Tag = (as ?? "h2") as ElementType;
  const words = children.split(" ");
  return (
    <Tag ref={ref} className={className} {...rest}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="rt-w">
            <span className="rt-i">{w}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}

/** Capa que se desplaza a otra velocidad que la página (solo decorativa, nunca texto). */
export function ParallaxLayer({ children, speed = 0.15, className, ...rest }: { children?: ReactNode; speed?: number; className?: string } & ComponentPropsWithoutRef<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el || !motionFull()) return;
      gsap.fromTo(
        el,
        { yPercent: -speed * 100 },
        {
          yPercent: speed * 100,
          ease: "none",
          scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
        },
      );
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className} aria-hidden="true" {...rest}>
      {children}
    </div>
  );
}

/** Elemento con flotación ambiental (CSS), con su propio ciclo y fase. */
export function FloatingAsset({
  children,
  duration = 7,
  delay = 0,
  y = 10,
  rotate = 0,
  className = "",
}: {
  children: ReactNode;
  duration?: number;
  delay?: number;
  y?: number;
  rotate?: number;
  className?: string;
}) {
  return (
    <span
      className={`float ${className}`}
      style={{ ["--fd" as string]: `${duration}s`, ["--fdl" as string]: `${-delay}s`, ["--fy" as string]: `${-y}px`, ["--fr" as string]: `${rotate}deg` }}
    >
      {children}
    </span>
  );
}
