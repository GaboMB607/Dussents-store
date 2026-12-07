import { NextResponse } from "next/server";
import { getApprovedReviews, reviewSchema, submitReview } from "@/server/services";
import { errorResponse, forbidden, rateLimit, sameOrigin, tooMany } from "@/server/security";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ items: await getApprovedReviews() });
}

export async function POST(req: Request) {
  if (!(await sameOrigin())) return forbidden();
  if (!(await rateLimit("review", 5, 60_000))) return tooMany();
  try {
    await submitReview(reviewSchema.parse(await req.json()));
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
