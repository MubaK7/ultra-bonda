import { NextRequest, NextResponse } from "next/server";
import { applyTelebirrNotification } from "@/lib/demo-store";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, string | number>;
    const signature = String(body.sign || req.headers.get("x-telebirr-sign") || "");
    const result = await applyTelebirrNotification({
      payload: body,
      signature,
    });
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status || 400 }
      );
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid notification payload" },
      { status: 400 }
    );
  }
}
