import { NextResponse } from "next/server";
import { commerceEnabled, DomainError, transitionOrder } from "@/server/services";
import { errorResponse, forbidden, rateLimit, sameOrigin, tooMany } from "@/server/security";

// Demo: el cliente marca "Ya pagué" y el pedido pasa a revisión. Con pagos reales esto
// lo hace el webhook firmado del proveedor, nunca el navegador.
export async function POST(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  if (!(await sameOrigin())) return forbidden();
  if (!(await rateLimit("order-pay", 10, 60_000))) return tooMany();
  try {
    if (commerceEnabled()) throw new DomainError("disabled", "Con pagos reales el estado lo confirma el proveedor", 409);
    const { code } = await ctx.params;
    const order = await transitionOrder(code, "PAYMENT_REVIEW", "customer", "Pago simulado en la demo");
    return NextResponse.json({ order });
  } catch (err) {
    return errorResponse(err);
  }
}
