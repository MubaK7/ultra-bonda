/**
 * Imports the last 50 photos from public Telegram channel https://t.me/Ultrabondaa
 * into public/uploads/originals/telegram/ and publishes them to the store database.
 *
 * Run with: npx tsx scripts/import-telegram.ts
 */
import { syncTelegramChannel } from "../src/lib/telegram-sync";

async function main() {
  console.log("Syncing last 50 photos from https://t.me/s/Ultrabondaa ...");
  const summary = await syncTelegramChannel({
    channel: "Ultrabondaa",
    limit: 50,
    maxPages: 25,
    autoPublish: true,
  });
  console.log("Import complete:", summary);
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
