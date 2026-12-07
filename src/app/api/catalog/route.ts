import { NextResponse } from "next/server";
import { getCatalog } from "@/server/services";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getCatalog());
}
