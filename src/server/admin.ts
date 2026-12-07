import "server-only";
import { z } from "zod";
import { audit, mutateDb, readDb } from "./store.ts";
import { isCurrencyCode, type CurrencyCode } from "./domain/money.ts";
import { DomainError } from "./services.ts";

export async function getAdminData() {
  const db = await readDb();
  return {
    orders: db.orders.slice(0, 200),
    prices: db.prices,
    countries: db.countries,
    deliveryMethods: db.deliveryMethods,
    paymentMethods: db.paymentMethods,
    reviews: db.reviews,
    faqs: db.faqs,
    settings: db.settings,
    audit: db.audit.slice(0, 50),
    stats: {
      orders: db.orders.length,
      completed: db.orders.filter((o) => o.status === "COMPLETED").length,
      awaiting: db.orders.filter((o) => o.status === "AWAITING_PAYMENT" || o.status === "PAYMENT_REVIEW").length,
      pendingReviews: db.reviews.filter((r) => r.status === "pending").length,
    },
  };
}

export const priceSchema = z.object({
  amount: z.number().int().positive().max(1_000_000),
  method: z.enum(["group", "gamepass"]),
  currency: z.string().refine(isCurrencyCode),
  priceMinor: z.number().int().nonnegative().max(1_000_000_000_000),
  available: z.boolean(),
});

export async function upsertPrice(input: z.infer<typeof priceSchema>, actor: string) {
  return mutateDb((db) => {
    const currency = input.currency as CurrencyCode;
    const existing = db.prices.find((p) => p.amount === input.amount && p.method === input.method && p.currency === currency);
    if (existing) {
      audit(db, actor, "price.update", `${input.amount} ${input.method} ${input.currency}: ${existing.priceMinor} -> ${input.priceMinor}, disponible ${input.available}`);
      existing.priceMinor = input.priceMinor;
      existing.available = input.available;
    } else {
      db.prices.push({ ...input, currency });
      audit(db, actor, "price.create", `${input.amount} ${input.method} ${input.currency}: ${input.priceMinor}`);
    }
  });
}

export const reviewModerationSchema = z.object({ status: z.enum(["approved", "rejected"]) });

export async function moderateReview(id: string, status: "approved" | "rejected", actor: string) {
  return mutateDb((db) => {
    const r = db.reviews.find((x) => x.id === id);
    if (!r) throw new DomainError("not_found", "Reseña no encontrada", 404);
    r.status = status;
    audit(db, actor, "review.moderate", `${id} -> ${status}`);
  });
}

export const settingsSchema = z.object({
  supportHours: z.string().trim().min(5).max(120),
  deliveredRobuxClaim: z.string().trim().max(20).nullable(),
  paymentMethods: z.record(z.string(), z.boolean()).optional(),
  deliveryMethods: z.record(z.string(), z.boolean()).optional(),
});

export async function updateSettings(input: z.infer<typeof settingsSchema>, actor: string) {
  return mutateDb((db) => {
    db.settings.supportHours = input.supportHours;
    db.settings.deliveredRobuxClaim = input.deliveredRobuxClaim || null;
    for (const p of db.paymentMethods) if (input.paymentMethods && p.id in input.paymentMethods) p.enabled = !!input.paymentMethods[p.id];
    for (const m of db.deliveryMethods) if (input.deliveryMethods && m.id in input.deliveryMethods) m.enabled = !!input.deliveryMethods[m.id];
    audit(db, actor, "settings.update", JSON.stringify(input));
  });
}

export const faqSchema = z.object({
  faqs: z.array(z.object({ id: z.string().min(1).max(40), q: z.string().trim().min(5).max(160), a: z.string().trim().min(10).max(800) })).max(20),
});

export async function updateFaqs(input: z.infer<typeof faqSchema>, actor: string) {
  return mutateDb((db) => {
    db.faqs = input.faqs;
    audit(db, actor, "faq.update", `${input.faqs.length} preguntas`);
  });
}
