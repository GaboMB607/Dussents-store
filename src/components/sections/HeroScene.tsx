"use client";

import { useRef } from "react";
import { gsap, useGSAP, motionFull, finePointer } from "@/lib/motion/gsap";
import { EASE, PARALLAX } from "@/lib/motion/tokens";
import { track } from "@/lib/analytics";

/**
 * Motor del hero: entrada cinematográfica (≈1,6 s), parallax con el cursor, salida ligada al
 * scroll (ScrollTrigger + scrub) y partículas en canvas. Cada capa tiene envolturas separadas para
 * que entrada, cursor, scroll y movimiento ambiental nunca escriban la misma propiedad.
 */
export function HeroScene() {
  const marker = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const hero = marker.current?.closest<HTMLElement>("[data-hero]");
    if (!hero) return;
    const html = document.documentElement;
    const q = <T extends Element = HTMLElement>(s: string) => Array.from(hero.querySelectorAll<T & Element>(s)) as unknown as T[];
    const full = motionFull();
    const mobile = window.matchMedia("(max-width: 767px)").matches;

    track("landing_viewed");
    const cta = hero.querySelector('[data-track="hero_cta"]');
    const onCta = () => track("hero_cta_clicked");
    cta?.addEventListener("click", onCta);

    const stopParticles = startParticles(hero, full, mobile);

    if (!full) {
      html.classList.add("hero-entered");
      return () => {
        cta?.removeEventListener("click", onCta);
        stopParticles();
      };
    }

    // ---------- 1. Entrada cinematográfica ----------
    const bg = hero.querySelector(".hero__bg");
    const picture = hero.querySelector(".hero__scene picture");
    const lines = q(".line__in");
    const fades = q("[data-hero-fade]");
    const facts = q("[data-hero-fact]");
    const coinImgs = q(".hero-coin img");
    const particles = hero.querySelector(".hero__particles canvas");

    gsap.set(bg, { opacity: 0 });
    gsap.set(picture, { opacity: 0, scale: 1.12, x: mobile ? 0 : 60, y: 0 });
    gsap.set(lines, { yPercent: 115, y: 0 });
    gsap.set(fades, { opacity: 0, y: 18 });
    gsap.set(facts, { opacity: 0, y: 16 });
    gsap.set(coinImgs, { opacity: 0, scale: 0.5, y: 30 });
    gsap.set(particles, { opacity: 0 });
    html.classList.add("hero-entered"); // desde aquí GSAP controla los estados iniciales

    const intro = gsap
      .timeline({ defaults: { ease: EASE.enter } })
      .to(bg, { opacity: 1, duration: 0.9 }, 0)
      .to(picture, { opacity: 1, scale: 1, x: 0, duration: 1.5 }, 0.05)
      .to(particles, { opacity: 1, duration: 1.2 }, 0.3)
      .to(lines, { yPercent: 0, y: 0, duration: 0.95, stagger: 0.12 }, 0.3)
      .to(coinImgs, { opacity: 1, scale: 1, y: 0, duration: 1.1, stagger: 0.08 }, 0.45)
      .to(fades, { opacity: 1, y: 0, duration: 0.7, stagger: 0.07 }, 0.6)
      .to(facts, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06 }, 1.0);

    // Sonda de pruebas (solo con ?motionprobe=1): registra la entrada fotograma a fotograma.
    if (location.search.includes("motionprobe")) {
      const probe: Array<Record<string, number>> = [];
      (window as unknown as { __heroProbe: typeof probe }).__heroProbe = probe;
      const t0 = performance.now();
      const sample = () => {
        probe.push({
          ms: Math.round(performance.now() - t0),
          progress: +intro.progress().toFixed(3),
          picture: +Number(gsap.getProperty(picture, "opacity")).toFixed(2),
          line2: +Number(gsap.getProperty(lines[1]!, "yPercent")).toFixed(1),
          buttons: +Number(gsap.getProperty(fades[3]!, "opacity")).toFixed(2),
          facts: +Number(gsap.getProperty(facts[0]!, "opacity")).toFixed(2),
        });
        if (intro.progress() >= 1) gsap.ticker.remove(sample);
      };
      gsap.ticker.add(sample);
    }

    // ---------- 2. Salida ligada al scroll (scrub) ----------
    const coins = q<HTMLElement>(".hero-coin");
    const exit = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 },
    });
    exit
      .to(".hero__scene", { scale: 1.16, yPercent: 8 }, 0)
      .to(".hero__bg", { yPercent: 22 }, 0)
      .to(".hero__particles", { yPercent: 30 }, 0)
      .to("[data-hero-copy]", { y: -90, opacity: 0 }, 0)
      .to("[data-hero-facts]", { y: -40, opacity: 0 }, 0);
    coins.forEach((c) => {
      const depth = Number(c.dataset.depth ?? 1);
      const left = parseFloat(c.style.left) < 60 ? -1 : 1;
      exit.to(c, { x: left * depth * 140, y: -depth * 180, scale: 1 + depth * 0.25, rotate: left * depth * 12 }, 0);
    });

    // ---------- 3. Parallax con el cursor (solo escritorio con puntero fino) ----------
    let removeMouse = () => {};
    if (finePointer() && !mobile) {
      const mk = (el: Element | null, depth: number) =>
        el
          ? {
              x: gsap.quickTo(el, "x", { duration: 0.9, ease: EASE.out }),
              y: gsap.quickTo(el, "y", { duration: 0.9, ease: EASE.out }),
              depth,
            }
          : null;
      const layers = [
        mk(hero.querySelector(".hero__bg-mouse"), PARALLAX.bg),
        mk(hero.querySelector(".hero__scene-mouse"), PARALLAX.scene),
        mk(hero.querySelector(".hero__particles canvas"), PARALLAX.particles),
        ...q<HTMLElement>(".hero-coin").map((c) => mk(c.querySelector(".hero-coin__mouse"), PARALLAX.coins * Number(c.dataset.depth ?? 1))),
      ].filter(Boolean) as Array<{ x: (v: number) => void; y: (v: number) => void; depth: number }>;
      const sheen = hero.querySelector<HTMLElement>(".hero__sheen");
      const onMove = (e: PointerEvent) => {
        const r = hero.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5; // -0.5..0.5, limitado por construcción
        const py = (e.clientY - r.top) / r.height - 0.5;
        for (const l of layers) {
          l.x(-px * l.depth);
          l.y(-py * l.depth);
        }
        sheen?.style.setProperty("--sx", `${(px * PARALLAX.light).toFixed(1)}px`);
      };
      const onLeave = () => layers.forEach((l) => (l.x(0), l.y(0)));
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
      removeMouse = () => {
        hero.removeEventListener("pointermove", onMove);
        hero.removeEventListener("pointerleave", onLeave);
      };
    }

    return () => {
      removeMouse();
      cta?.removeEventListener("click", onCta);
      stopParticles();
    };
  });

  return <span ref={marker} hidden />;
}

/** Partículas que suben despacio con un brillo que respira (ciclos de 6–12 s, fases distintas). */
function startParticles(hero: HTMLElement, full: boolean, mobile: boolean): () => void {
  const canvas = hero.querySelector<HTMLCanvasElement>(".hero__particles canvas");
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return () => {};
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  let w = 0;
  let h = 0;
  const N = mobile ? 32 : 70;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const parts = Array.from({ length: N }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: rnd(0.5, 1.7),
    vy: rnd(4, 14),
    amp: rnd(4, 16),
    ph: rnd(0, Math.PI * 2),
    per: rnd(6, 12),
    a: rnd(0.12, 0.55),
  }));
  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  const draw = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    for (const p of parts) {
      const breathe = 0.65 + 0.35 * Math.sin((t / p.per) * Math.PI * 2 + p.ph);
      const x = p.x * w + Math.sin(t / p.per + p.ph) * p.amp;
      const y = p.y * h;
      ctx.globalAlpha = p.a * breathe;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };
  if (!full) {
    draw(0); // cuadro fijo
    return () => {};
  }
  let raf = 0;
  let last = performance.now();
  let visible = true;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const p of parts) {
      p.y -= (p.vy * dt) / Math.max(1, h);
      if (p.y < -0.02) {
        p.y = 1.02;
        p.x = Math.random();
      }
    }
    draw(now / 1000);
    raf = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
  };
  const io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  });
  io.observe(hero);
  const onVis = () => {
    if (!document.hidden && visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  document.addEventListener("visibilitychange", onVis);
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVis);
  };
}
