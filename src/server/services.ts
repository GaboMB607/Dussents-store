import "server-only";
import { z } from "zod";
import { readDb, mutateDb, newId, newOrderCode, audit, type Order, type Review, type Db } from "./store.ts";
import type { CountryCode, DeliveryMethodId, PaymentMethodId } from "./domain/catalogSeed.ts";
import { isCurrencyCode, type CurrencyCode } from "./domain/money.ts";
import { canTransition, type OrderStatus } from "./domain/orderState.ts";

export const commerceEnabled = (): boolean => process.env.COMMERCE_ENABLED === "true";

// ---------- Catálogo público ----------

export interface PublicPackage {
  amount: number;
  method: DeliveryMethodId;
  currency: CurrencyCode;
  priceMinor: number | null;
  available: boolean;
}

export interface PublicCatalog {
  countries: Db["countries"];
  deliveryMethods: Db["deliveryMethods"];
  paymentMethods: Array<Omit<Db["paymentMethods"][number], never>>;
  packages: PublicPackage[];
  amounts: number[];
  commerceEnabled: boolean;
  settings: Db["settings"];
  faqs: Db["faqs"];
}

export async function getCatalog(): Promise<PublicCatalog> {
  const db = await readDb();
  const amounts = [...new Set(db.prices.map((p) => p.amount))].sort((a, b) => a - b);
  return {
    countries: db.countries,
    deliveryMethods: db.deliveryMethods.filter((m) => m.enabled),
    paymentMethods: db.paymentMethods.filter((m) => m.enabled),
    packages: db.prices.map((p) => ({
      amount: p.amount,
      method: p.method,
      currency: p.currency,
      priceMinor: p.available ? p.priceMinor : null,
      available: p.available,
    })),
    amounts,
    commerceEnabled: commerceEnabled(),
    settings: db.settings,
    faqs: db.faqs,
  };
}

// ---------- Pedidos ----------

const ROBLOX_USERNAME = /^(?=.{3,20}$)[A-Za-z0-9]+(?:_[A-Za-z0-9]+)?$/;

export const createOrderSchema = z.object({
  country: z.enum(["CO", "MX", "PE", "AR", "BR", "GL"]),
  currency: z.string().refine(isCurrencyCode, "Moneda no válida"),
  method: z.enum(["group", "gamepass"]),
  amount: z.number().int().positive(),
  paymentMethod: z.enum(["nequi", "bancolombia", "binance", "paypal"]),
  robloxUsername: z
    .string()
    .trim()
    .regex(ROBLOX_USERNAME, "Escribe tu usuario de Roblox: 3 a 20 letras o números, con un guion bajo como máximo"),
  email: z
    .string()
    .trim()
    .max(254)
    .email("Escribe un correo con @ y dominio")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  acceptTerms: z.literal(true, { message: "Acepta las condiciones para continuar" }),
  idempotencyKey: z.string().uuid(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export class DomainError extends Error {
  constructor(public code: string, message: string, public status = 400) {
    super(message);
  }
}

/** Crea un pedido. El precio sale del servidor; lo que mande el cliente como precio se ignora. */
export async function createOrder(input: CreateOrderInput): Promise<{ order: PublicOrder; duplicate: boolean }> {
  return mutateDb((db) => {
    const existing = db.orders.find((o) => o.idempotencyKey === input.idempotencyKey);
    if (existing) return { order: toPublicOrder(existing), duplicate: true };

    const country = db.countries.find((c) => c.code === input.country);
    if (!country) throw new DomainError("country", "País no disponible");
    const currency = input.currency as CurrencyCode;
    if (!country.currencies.includes(currency)) {
      throw new DomainError("currency", "Esa moneda no está disponible en el país elegido");
    }
    const method = db.deliveryMethods.find((m) => m.id === input.method && m.enabled);
    if (!method) throw new DomainError("method", "Método de entrega no disponible");

    const pay = db.paymentMethods.find((p) => p.id === input.paymentMethod && p.enabled);
    if (!pay || !pay.countries.includes(input.country)) {
      throw new DomainError("paymentMethod", "Ese método de pago no está disponible en tu país");
    }

    const price = db.prices.find(
      (p) => p.amount === input.amount && p.method === input.method && p.currency === currency,
    );
    if (!price || !price.available) {
      throw new DomainError("amount", "Ese paquete no tiene precio publicado en tu país todavía", 409);
    }

    // Duplicados: el mismo usuario con el mismo paquete pendiente en los últimos 10 minutos.
    const tenMin = Date.now() - 10 * 60_000;
    const dup = db.orders.find(
      (o) =>
        o.robloxUsername.toLowerCase() === input.robloxUsername.toLowerCase() &&
        o.amount === input.amount &&
        o.method === input.method &&
        o.status === "AWAITING_PAYMENT" &&
        Date.parse(o.createdAt) > tenMin,
    );
    if (dup) {
      throw new DomainError("duplicate", `Ya tienes un pedido igual esperando pago: ${dup.code}`, 409);
    }

    const now = new Date().toISOString();
    let code = newOrderCode();
    while (db.orders.some((o) => o.code === code)) code = newOrderCode();

    const feesMinor = 0; // Dussets no cobra comisiones adicionales en la tabla entregada.
    const order: Order = {
      id: newId(),
      code,
      createdAt: now,
      updatedAt: now,
      status: "AWAITING_PAYMENT",
      demo: !commerceEnabled(),
      country: country.code,
      currency: price.currency,
      method: method.id,
      amount: price.amount,
      priceMinor: price.priceMinor,
      feesMinor,
      totalMinor: price.priceMinor + feesMinor,
      timingSnapshot: method.timing,
      paymentMethod: pay.id,
      robloxUsername: input.robloxUsername,
      email: input.email,
      idempotencyKey: input.idempotencyKey,
      history: [
        { status: "CREATED", at: now, actor: "customer" },
        { status: "AWAITING_PAYMENT", at: now, actor: "system" },
      ],
      reviewed: false,
    };
    db.orders.unshift(order);
    audit(db, "customer", "order.create", `${code} ${order.amount} Robux ${order.method} ${order.currency}`);
    return { order: toPublicOrder(order), duplicate: false };
  });
}

export interface PublicOrder {
  code: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  demo: boolean;
  country: CountryCode;
  currency: CurrencyCode;
  method: DeliveryMethodId;
  amount: number;
  priceMinor: number;
  feesMinor: number;
  totalMinor: number;
  timingSnapshot: string;
  paymentMethod: PaymentMethodId;
  robloxUsername: string;
  history: Order["history"];
  reviewed: boolean;
}

/** Vista sin correo ni datos internos. */
export function toPublicOrder(o: Order): PublicOrder {
  const { id: _id, email: _email, idempotencyKey: _k, ...rest } = o;
  return rest;
}

export async function getOrderByCode(code: string): Promise<PublicOrder | null> {
  const db = await readDb();
  const o = db.orders.find((x) => x.code === code.toUpperCase());
  return o ? toPublicOrder(o) : null;
}

export async function transitionOrder(
  code: string,
  to: OrderStatus,
  actor: "system" | "customer" | "admin",
  note?: string,
): Promise<PublicOrder> {
  return mutateDb((db) => {
    const o = db.orders.find((x) => x.code === code.toUpperCase());
    if (!o) throw new DomainError("not_found", "Pedido no encontrado", 404);
    if (!canTransition(o.status, to)) {
      throw new DomainError("transition", `No se puede pasar de ${o.status} a ${to}`, 409);
    }
    const now = new Date().toISOString();
    o.status = to;
    o.updatedAt = now;
    o.history.push({ status: to, at: now, actor, note });
    audit(db, actor, "order.transition", `${o.code} -> ${to}${note ? ` (${note})` : ""}`);
    return toPublicOrder(o);
  });
}

// ---------- Actividad (solo pedidos completados, anonimizados) ----------

export interface ActivityItem {
  user: string;
  amount: number;
  country: CountryCode;
  method: DeliveryMethodId;
  status: OrderStatus;
  at: string;
  demo: boolean;
}

export function maskUser(name: string): string {
  if (name.length <= 2) return `${name[0] ?? "*"}*****`;
  return `${name.slice(0, 2)}*****`;
}

export async function getActivity(limit = 8): Promise<ActivityItem[]> {
  const db = await readDb();
  return db.orders
    .filter((o) => o.status === "COMPLETED")
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, limit)
    .map((o) => ({
      user: maskUser(o.robloxUsername),
      amount: o.amount,
      country: o.country,
      method: o.method,
      status: o.status,
      at: o.updatedAt,
      demo: o.demo,
    }));
}

// ---------- Reseñas ----------

export type PublicReview = Omit<Review, "orderCode" | "status">;

export async function getApprovedReviews(): Promise<PublicReview[]> {
  const db = await readDb();
  return db.reviews
    .filter((r) => r.status === "approved")
    .map(({ orderCode: _c, status: _s, ...r }) => r);
}

export const reviewSchema = z.object({
  orderCode: z.string().trim().toUpperCase().regex(/^DS-[A-Z0-9]{6}$/),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10, "Escribe al menos 10 caracteres").max(280, "Máximo 280 caracteres"),
});

/** Solo un pedido completado puede dejar una reseña; queda pendiente de moderación. */
export async function submitReview(input: z.infer<typeof reviewSchema>): Promise<void> {
  await mutateDb((db) => {
    const o = db.orders.find((x) => x.code === input.orderCode);
    if (!o || o.status !== "COMPLETED") throw new DomainError("order", "Solo un pedido completado puede dejar reseña", 409);
    if (o.reviewed) throw new DomainError("order", "Este pedido ya tiene una reseña", 409);
    o.reviewed = true;
    db.reviews.unshift({
      id: newId(),
      name: maskUser(o.robloxUsername).replace("*****", "***") + o.robloxUsername.slice(-1),
      rating: input.rating,
      comment: input.comment,
      createdAt: new Date().toISOString(),
      status: "pending",
      verified: !o.demo,
      demo: o.demo,
      orderCode: o.code,
      country: o.country,
    });
    audit(db, "customer", "review.submit", o.code);
  });
}
