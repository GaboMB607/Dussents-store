# Pendientes

## Bloqueante antes de vender

- **Autorización de Roblox.** Roblox restringe vender Robux por dinero real fuera de sus programas autorizados. Pagos reales, compras automáticas de Gamepass y Group Payouts siguen desactivados (`COMMERCE_ENABLED=false`) hasta tener esa autorización por escrito y revisión legal.

## Integraciones que requieren aprobación o credenciales

| Integración | Estado | Qué falta |
|---|---|---|
| Nequi | Simulado | Contrato comercial / API de pagos, logo oficial |
| Bancolombia | Simulado | Botón o QR comercial, logo oficial |
| Binance Pay (USDT) | Simulado | Cuenta de comercio, claves API, webhook firmado |
| PayPal (USD) | Simulado | Cuenta Business, `PAYPAL_CLIENT_ID/SECRET`, `PAYPAL_WEBHOOK_ID` |
| PostgreSQL | Esquema listo | `DATABASE_URL`, instalar Prisma, migrar `store.ts` |
| Inicio de sesión de clientes (Google, correo, Discord) | No hecho | Elegir proveedor (Auth.js), credenciales OAuth |
| Correos de aviso | No hecho | Proveedor de email transaccional |
| Analítica | Cola local | Elegir herramienta sin cookies (Plausible, Umami) |
| Redis | No hace falta aún | Solo con varias instancias (rate limit compartido) |

## Datos que Dussets debe confirmar

- «300.000+ Robux entregados» se tomó de la referencia visual. Si no está verificado, déjalo vacío en `/admin` → Ajustes y desaparece.
- Plazos «14 a 15 días» (Grupo) y «pendientes 5 días» (Gamepass) vienen de la referencia visual.
- Gamepass: se asumió que el cliente recibe la cantidad completa y que Dussets asume el 30 % de Roblox (por eso el Gamepass cuesta 1.429 Robux para entregar 1.000). Confirmar.
- Para Binance y PayPal en Colombia, el valor en USDT/USD se confirma antes de pagar; falta definir cómo se calcula.
- Precios de México, Perú, Argentina, Brasil y Global: sin publicar.
- Textos legales (`/terminos`, `/privacidad`): borradores para revisión de un abogado.

## Pendiente técnico

- Pruebas de integración de la API y Playwright (hoy solo hay pruebas de dominio con `node --test`; la API se probó a mano).
- No se midieron Core Web Vitals reales (LCP, INP, CLS).
- Las comprobaciones de la skill marcan secciones que no miden exactamente 1 o 2 pantallas en móvil y la marquesina saliendo por el borde (intencional).
- CSP con `'unsafe-inline'` en scripts: migrar a nonces antes de producción.
- El almacén JSON lee el archivo en cada petición; sirve para la demo, no para producción.
- No se hizo la investigación en vivo de los sitios de referencia (ver `docs/design-research.md`).
- Cantidad personalizada de Robux: no implementada.
- Programa de fidelización: no implementado; si se hace, sin ruletas ni recompensas aleatorias (audiencia con menores).
