import { NextRequest, NextResponse } from "next/server";
import { syncTelegramChannel } from "@/lib/telegram-sync";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await syncTelegramChannel({
      channel: process.env.TELEGRAM_CHANNEL || "Ultrabondaa",
      limit: 30,
      maxPages: 3,
      autoPublish: true,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Cron sync failed" },
      { status: 500 }
    );
  }
}
