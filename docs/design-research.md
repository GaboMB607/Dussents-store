# Investigación y decisiones de diseño

> Nota de honestidad: en esta sesión **no se volvieron a visitar** los sitios de referencia (Peek Store, Apple, Stripe, Linear, Framer, Figma, Razer, Nike, Riot, Awwwards, Baymard, web.dev). Lo que sigue son principios de diseño ampliamente conocidos de ese tipo de sitios, no mediciones ni datos de conversión. Antes de lanzar conviene revisarlos de nuevo y anotar hallazgos concretos aquí.

## Principios adaptados

| Principio | De dónde viene | Cómo se aplica en Dussets |
|---|---|---|
| El hero es el producto, a pantalla completa | Páginas de producto de Apple, Razer | Personaje y monedas a sangre completa, texto HTML a la izquierda, 100svh |
| Una idea por pantalla al hacer scroll | Apple, Linear | Cada sección ocupa al menos una pantalla en escritorio |
| Precio visible antes de pedir datos | Guías de checkout tipo Baymard | Precio en cada tarjeta, resumen con total antes de pagar, sin cargos ocultos |
| Checkout como invitado | Baymard | Sin registro; solo usuario de Roblox y correo opcional |
| Resumen permanente del pedido | Stripe Checkout, Nike | Columna derecha fija en escritorio |
| Localización explícita y reversible | Tiendas internacionales | Selector de país en la barra y en el catálogo; se recuerda; sugerencia por idioma del navegador, nunca forzada |
| Movimiento con propósito | Linear, Framer | Entrada del hero, parallax moderado, marquesina de reseñas, contador, línea de pasos; todo respeta reduced motion |
| Rendimiento como parte del diseño | web.dev (Core Web Vitals) | Imagen del hero con prioridad y `srcset`, resto diferido, fuentes autoalojadas, animaciones solo con transform/opacity |

## Decisiones del sistema visual

- **Monocromo estricto** (#000–#FFFFFF, plata #BFC2C5). El color solo aparece en banderas, logos de pago, estados y estrellas.
- **Tipografía:** Sora (titulares, 500) + Figtree (texto), repartidas por la skill tasteskill para el tipo «gaming». Inter y Space Grotesk quedaron fuera porque la skill las descarta por genéricas.
- **Cromado sin neón:** degradado plateado solo en «Más posibilidades.» y en el botón principal; una línea de luz de 1 px arriba de cada tarjeta en lugar de bordes brillantes.
- **Momentos de la skill:** `counter-rolls` (cifra de Robux entregados) y la marquesina (adaptada a tarjetas de reseña por pedido del brief).

## Diferencias con la skill (el brief manda)

- La barra se vuelve sólida al hacer scroll (la skill la quiere opaca siempre).
- La marquesina de reseñas y los acordeones de FAQ los pide el brief; la skill prefiere filas de palabras y FAQ abiertas.
- Las reseñas de demostración están marcadas como tales; la skill prohíbe reseñas inventadas y el brief permite datos demo etiquetados.
- El CTA «Explorar paquetes» viene del brief aunque la skill evita «Explorar».
