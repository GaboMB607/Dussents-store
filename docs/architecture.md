# Arquitectura

## Stack

- **Next.js 16 (App Router) + React 19 + TypeScript estricto.** Server Components por defecto; Client Components solo donde hay interacción (navbar, catálogo, checkout, seguimiento, reseñas, admin).
- **CSS propio** (`src/styles/globals.css`) con tokens: una pareja de botones, una receta de tarjeta, escala de espacios 4–128. Sin Tailwind para no duplicar el sistema.
- **Zod** para validar toda entrada en el servidor. **lucide-react** para iconos de interfaz. **next/font** (Sora + Figtree) autoalojadas.
- Sin Zustand, Motion, GSAP ni Lenis: el estado cabe en un contexto (`StoreProvider`) y las animaciones son CSS con `transform`/`opacity` más `IntersectionObserver`. Se pueden añadir si una animación futura lo justifica.

## Carpetas

```
src/
  app/                 rutas: /, /checkout, /pedidos, /pedidos/[code], /admin, /terminos, /privacidad, api/*
  components/
    layout/            Navbar, Footer, Brand, DemoBanner
    sections/          HeroSection, DeliveryMethods, PaymentMethods, HowItWorks, ReviewsMarquee, FaqSection, RecentTransactions
    commerce/          Catalog (PackageGrid, RobuxPackageCard, DeliveryMethodSelector, CountrySelector), Checkout, OrderTracker, OrdersHome
    admin/             AdminPanel
    motion/            CounterRoll
    ui/                Flag
  features/store/      StoreProvider: país, moneda, método, paquete e historial (localStorage)
  lib/analytics.ts     eventos sin datos personales
  server/
    domain/            money.ts, orderState.ts, catalogSeed.ts (puros, probados con node --test)
    store.ts           persistencia de la demo (JSON) — frontera a reemplazar por PostgreSQL
    services.ts        catálogo, pedidos, actividad, reseñas
    admin.ts           precios, moderación, ajustes, FAQ
    security.ts        rate limit, mismo origen, sesión admin firmada, errores
prisma/schema.prisma   modelo objetivo en PostgreSQL
tests/                 pruebas de dominio
```

## Reglas de negocio

- **El precio lo decide el servidor.** El cliente manda cantidad, método, país y moneda; el importe sale de `prices` en la base. Lo que mande el navegador como precio se ignora.
- **Dinero en enteros.** `priceMinor` en unidades mínimas (COP en pesos enteros, el resto con 2 decimales). `formatMoney` usa `Intl.NumberFormat`; USDT se formatea aparte porque no es ISO 4217.
- **Copia en el pedido.** Cada pedido guarda precio, comisiones, total, moneda y el texto de plazo vigente.
- **Máquina de estados** (`orderState.ts`): CREATED → AWAITING_PAYMENT → PAYMENT_REVIEW → PAID → PROCESSING → COMPLETED, más CANCELLED, REFUNDED y FAILED. Toda transición pasa por `canTransition`; una inválida responde 409.
- **Idempotencia y duplicados.** Cada checkout envía un `idempotencyKey` (UUID); repetirlo devuelve el mismo pedido. Un pedido igual esperando pago en los últimos 10 minutos se rechaza.
- **Países sin precio.** Solo Colombia tiene precios (los entregados por Dussets). El resto muestra «sin precio publicado» hasta que se carguen en `/admin`. No hay tasas de cambio inventadas.

## Seguridad

- Validación Zod en cada endpoint; errores por campo.
- Escrituras solo desde el mismo origen (cabecera `Origin`), como defensa CSRF; cookie de admin `httpOnly`, `sameSite=strict`, `secure` en producción, firmada con HMAC-SHA256 y con caducidad de 8 h.
- Comparación de la clave de admin en tiempo constante; login limitado a 5 intentos cada 5 min.
- Rate limit por IP en pedidos, consultas, pagos simulados y reseñas (en memoria: pasar a Redis con varias instancias).
- Cabeceras: CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- La vista pública de un pedido no incluye correo, id interno ni clave de idempotencia. La actividad muestra solo usuario abreviado, cantidad, país y método.
- Nunca se piden ni guardan contraseñas, códigos o cookies de Roblox.
- Registro de auditoría de cada cambio (pedidos, precios, reseñas, ajustes).
- `COMMERCE_ENABLED=false` mantiene todo como demo: los pedidos se marcan `demo: true` y el «pago» lo simula el cliente. Con pagos reales, ese paso lo hará el webhook firmado del proveedor.

## Migrar a PostgreSQL

1. `npm i -D prisma && npm i @prisma/client`, definir `DATABASE_URL`.
2. `npx prisma migrate dev` con `prisma/schema.prisma`.
3. Reimplementar `readDb`/`mutateDb` (o mejor, cada función de `services.ts`/`admin.ts`) con Prisma y transacciones. Los tipos públicos (`PublicOrder`, `PublicCatalog`) no cambian.
