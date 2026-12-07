import { NextResponse } from "next/server";
import { getOrderByCode } from "@/server/services";
import { rateLimit, tooMany } from "@/server/security";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  if (!(await rateLimit("order-lookup", 60, 60_000))) return tooMany();
  const { code } = await ctx.params;
  if (!/^DS-[A-Z0-9]{6}$/i.test(code)) {
    return NextResponse.json({ error: "not_found", message: "Ese código no tiene el formato DS-XXXXXX" }, { status: 404 });
  }
  const order = await getOrderByCode(code);
  if (!order) return NextResponse.json({ error: "not_found", message: "No encontramos un pedido con ese código" }, { status: 404 });
  return NextResponse.json({ order });
}
