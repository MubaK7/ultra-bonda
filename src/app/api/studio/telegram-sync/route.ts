import { NextRequest, NextResponse } from "next/server";
import { canAccessStudio, getSessionUser } from "@/lib/auth";
import { syncTelegramChannel } from "@/lib/telegram-sync";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !canAccessStudio(user.role)) {
    return NextResponse.json({ error: "Studio staff access required." }, { status: 401 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      channel?: string;
      limit?: number;
      autoPublish?: boolean;
    };
    const result = await syncTelegramChannel({
      channel: (body.channel || "Ultrabondaa").trim(),
      limit: Math.min(50, Math.max(1, Number(body.limit) || 50)),
      autoPublish: body.autoPublish ?? true,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Telegram sync failed." },
      { status: 500 }
    );
  }
}
