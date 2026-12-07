# Dussets Store — prototipo en modo demostración

Tienda de Robux por Grupo o Gamepass con precios por país, checkout de demostración, seguimiento de pedidos y panel de administración.

> **Las ventas reales están desactivadas** (`COMMERCE_ENABLED=false`). Ningún pago se cobra y ningún Robux se entrega. Roblox restringe el intercambio de Robux por dinero fuera de sus programas autorizados: no actives el comercio real sin confirmar esa autorización por escrito. Ver `docs/pending.md`.

## Requisitos

- Node.js 22 o superior (probado con 26.14)
- npm

## Instalación

```powershell
npm install
Copy-Item .env.example .env.local
```

Edita `.env.local` y pon valores largos y aleatorios en `ADMIN_TOKEN` (16+ caracteres) y `SESSION_SECRET` (32+).

## Uso

```powershell
npm run dev
```

- Tienda: http://localhost:3000
- Seguimiento: http://localhost:3000/pedidos
- Panel: http://localhost:3000/admin (pide `ADMIN_TOKEN`)

Los datos de la demo se guardan en `.data/db.json`. Bórralo para volver al estado inicial.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm run typecheck` | TypeScript estricto |
| `npm test` | Pruebas de dominio (precios, dinero, estados) con `node --test` |

## Flujo de demostración

1. Elige país, método (Grupo o Gamepass) y paquete en la landing.
2. «Continuar al pago»: usuario de Roblox, correo opcional, método de pago, condiciones.
3. Se crea el pedido (precio calculado en el servidor) y se abre su seguimiento.
4. «Simular pago» lo pasa a revisión. Desde `/admin` lo avanzas a Pagado → Preparando → Completado.
5. Completado, aparece anonimizado en «Actividad de la comunidad» y el cliente puede dejar reseña (queda pendiente de moderación).

## Documentación

- `docs/architecture.md`: arquitectura, seguridad y modelo de datos
- `docs/design-research.md`: principios de diseño y decisiones visuales
- `docs/assets-credits.md`: origen y licencia de imágenes e iconos
- `docs/pending.md`: problemas pendientes e integraciones que requieren aprobación
