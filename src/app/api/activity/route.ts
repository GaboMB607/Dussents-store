import { NextResponse } from "next/server";
import { getActivity } from "@/server/services";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ items: await getActivity(8) }, { headers: { "Cache-Control": "no-store" } });
}
