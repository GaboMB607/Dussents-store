# Sistema de movimiento

## Quién controla qué

| Herramienta | Se usa para | Archivos |
|---|---|---|
| GSAP + ScrollTrigger | Entrada del hero, salida del hero con `scrub`, revelaciones de sección, línea de pasos, parallax de capas | `HeroScene.tsx`, `motion/Reveal.tsx`, `HowItWorks.tsx` |
| Motion (React) | Microinteracciones: botón magnético, contador de precios, barra de progreso, indicadores deslizantes (`layoutId`), menús, carrito, lista de pagos, errores de formulario | `motion/Interactive.tsx`, `Navbar.tsx`, `PaymentMethods.tsx`, `Checkout.tsx` |
| requestAnimationFrame | Marquesinas (px/s exactos, frenado suave), partículas en canvas, inclinación/reflejo de tarjetas | `motion/InfiniteMarquee.tsx`, `HeroScene.tsx`, `useSpotlight` |
| CSS | Movimiento ambiental (monedas, luces, reflejos, respiración), hover, acordeones, pasos del checkout | `styles/motion.css`, `styles/globals.css` |

Regla para evitar conflictos: **cada propiedad tiene un solo dueño por elemento**. Las capas del hero
están anidadas (scroll › cursor › entrada › ambiente), cada envoltura con su propia transformación.
Las revelaciones animan variables CSS (`--rv-y`, `--rv-s`, `--rv-o`, `--rv-clip`) que se aplican con
`translate`/`scale`/`opacity`/`clip-path`, así no compiten con la inclinación, que usa `transform`.

## Tokens

`src/lib/motion/tokens.ts` (JS) y `:root` de `src/styles/motion.css` (CSS): duraciones
(micro 180 ms, hover 280 ms, componente 420 ms, revelación 800 ms, entrada 1,6 s), curvas sin
rebote, distancias, escalas, stagger, profundidad de parallax por capa, velocidades de marquesina
(reseñas 34 y 27 px/s, cinta 30 px/s), ciclos ambientales de 4 a 12 s e inclinación máxima.

## Componentes

`MotionProvider`, `RevealText`, `StaggerContainer`, `AnimatedSection`, `ParallaxLayer`,
`FloatingAsset`, `InfiniteMarquee`, `MagneticButton`, `AnimatedCounter`, `useSpotlight`
(SpotlightCard), `ScrollProgress`, `MotionToggle`.

## Movimiento reducido

- Un script en `<head>` (`lib/motion/headScript.ts`) decide el modo antes de pintar:
  `html[data-motion="full" | "reduced"]`, según la preferencia guardada o `prefers-reduced-motion`.
- En modo reducido todo el contenido está visible y quieto: sin parallax, sin marquesinas (filas
  fijas), partículas en un cuadro estático; los colores y opacidades sí cambian.
- Si el sistema pide menos movimiento, el hero muestra «Activar animaciones»; el pie de página
  siempre tiene «Reducir / Activar animaciones». La elección se guarda en `localStorage` (`ds_motion`).
- En este equipo Windows tiene desactivados los «Efectos de animación», por eso los navegadores
  piden movimiento reducido por defecto.

## Rendimiento

- Solo `transform`, `opacity` y `clip-path`; nada anima tamaño ni posición de layout.
- Las animaciones ambientales CSS se pausan fuera de pantalla (`data-offscreen`) y con la pestaña oculta.
- Marquesinas y partículas detienen su bucle fuera de pantalla.
- Cursor e inclinación solo con puntero fino (escritorio); en móvil, 3 monedas y reseñas deslizables.
- Lenis no se usa: el scroll nativo con ScrollTrigger es suficiente y no altera teclado ni lectores de pantalla.

## Pruebas

`/?motionprobe=1` registra la entrada del hero fotograma a fotograma en `window.__heroProbe`.
En desarrollo, `window.gsap` y `window.ScrollTrigger` quedan expuestos para depurar.
