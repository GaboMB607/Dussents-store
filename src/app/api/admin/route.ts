import { NextResponse } from "next/server";
import { z } from "zod";
import {
  faqSchema,
  getAdminData,
  moderateReview,
  priceSchema,
  reviewModerationSchema,
  settingsSchema,
  updateFaqs,
  updateSettings,
  upsertPrice,
} from "@/server/admin";
import { transitionOrder } from "@/server/services";
import { isOrderStatus } from "@/server/domain/orderState";
import { errorResponse, forbidden, isAdmin, sameOrigin } from "@/server/security";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return forbidden();
  return NextResponse.json(await getAdminData(), { headers: { "Cache-Control": "no-store" } });
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("transition"), code: z.string(), to: z.string().refine(isOrderStatus), note: z.string().max(200).optional() }),
  z.object({ action: z.literal("price"), price: priceSchema }),
  z.object({ action: z.literal("review"), id: z.string(), ...reviewModerationSchema.shape }),
  z.object({ action: z.literal("settings"), settings: settingsSchema }),
  z.object({ action: z.literal("faqs"), ...faqSchema.shape }),
]);

export async function POST(req: Request) {
  if (!(await sameOrigin()) || !(await isAdmin())) return forbidden();
  try {
    const a = actionSchema.parse(await req.json());
    switch (a.action) {
      case "transition":
        await transitionOrder(a.code, a.to as never, "admin", a.note);
        break;
      case "price":
        await upsertPrice(a.price, "admin");
        break;
      case "review":
        await moderateReview(a.id, a.status, "admin");
        break;
      case "settings":
        await updateSettings(a.settings, "admin");
        break;
      case "faqs":
        await updateFaqs({ faqs: a.faqs }, "admin");
        break;
    }
    return NextResponse.json(await getAdminData());
  } catch (err) {
    return errorResponse(err);
  }
}
