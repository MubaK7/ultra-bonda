import { NextRequest, NextResponse } from "next/server";
import {
  ingestTelegramBotChannelPost,
  TelegramBotMessage,
} from "@/lib/telegram-sync";

/**
 * Instant Telegram Bot Webhook endpoint:
 * Add a Telegram Bot as Admin to @Ultrabondaa and register:
 *   https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://ultra-bonda-et.vercel.app/api/integrations/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>
 *
 * Every new photo posted to @Ultrabondaa is immediately published to the website.
 */
export async function POST(req: NextRequest) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const headerSecret = req.headers.get("x-telegram-bot-api-secret-token");
    if (headerSecret !== expectedSecret) {
      return NextResponse.json({ error: "Invalid webhook secret" }, { status: 401 });
    }
  }

  try {
    const update = (await req.json()) as {
      channel_post?: TelegramBotMessage;
      edited_channel_post?: TelegramBotMessage;
    };
    const post = update.channel_post || update.edited_channel_post;
    if (!post) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const result = await ingestTelegramBotChannelPost(post);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook processing error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    channel: process.env.TELEGRAM_CHANNEL || "Ultrabondaa",
    autoPollingEnabled: process.env.AUTO_TELEGRAM_SYNC !== "false",
    botWebhookConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN),
  });
}
