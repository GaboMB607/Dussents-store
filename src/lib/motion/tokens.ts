// Motion Design System de Dussets: una sola fuente para duraciones, curvas, distancias y velocidades.
// GSAP lee los valores en segundos; Motion (React) también; el CSS usa las variables de motion.css,
// que repiten estos mismos números.

export const DUR = {
  micro: 0.18, // 150–250 ms: press, check, badge
  hover: 0.28, // 200–350 ms
  component: 0.42, // 300–500 ms: selectores, paneles, acordeones
  reveal: 0.8, // 500–900 ms: revelaciones de sección
  cinematic: 1.6, // 1000–1800 ms: entrada del hero
} as const;

/** Curvas sin rebote ni sobrepaso. */
export const EASE = {
  out: "power3.out",
  enter: "expo.out",
  inOut: "power2.inOut",
  none: "none",
} as const;

/** Las mismas curvas para Motion (cubic-bezier). */
export const BEZIER = {
  out: [0.2, 0.8, 0.2, 1] as [number, number, number, number],
  enter: [0.22, 1, 0.36, 1] as [number, number, number, number],
};

export const DIST = { xs: 6, sm: 14, md: 28, lg: 56 } as const;
export const SCALE = { press: 0.975, hover: 1.02, enterFrom: 1.1 } as const;
export const STAGGER = { tight: 0.05, base: 0.08, loose: 0.14 } as const;

/** Desplazamiento máximo (px) por capa con el cursor: más profundidad = más movimiento. */
export const PARALLAX = { bg: 8, scene: 16, particles: 26, coins: 42, light: 30 } as const;

/** Velocidades de marquesina en píxeles por segundo. */
export const MARQUEE = { reviewsA: 34, reviewsB: 27, ticker: 30 } as const;

/** Ciclos ambientales (s): entre 4 y 12, con fases distintas. */
export const AMBIENT = { min: 4, max: 12 } as const;

/** Inclinación máxima de tarjetas (grados). */
export const TILT = { method: 6, pack: 5 } as const;
