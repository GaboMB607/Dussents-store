import { NextResponse } from "next/server";
import { createOrder, createOrderSchema } from "@/server/services";
import { errorResponse, forbidden, rateLimit, sameOrigin, tooMany } from "@/server/security";

export async function POST(req: Request) {
  if (!(await sameOrigin())) return forbidden();
  if (!(await rateLimit("order", 10, 60_000))) return tooMany();
  try {
    const body: unknown = await req.json();
    const input = createOrderSchema.parse(body);
    const { order, duplicate } = await createOrder(input);
    return NextResponse.json({ order }, { status: duplicate ? 200 : 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
