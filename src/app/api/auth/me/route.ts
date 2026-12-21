import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getAiProviderStatus } from "@/lib/ai/adapters";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    providers: getAiProviderStatus(),
  });
}
