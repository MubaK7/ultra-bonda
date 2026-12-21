/**
 * Ultra Bonda — Asynchronous AI 3D Studio Worker Process
 *
 * Run in a second terminal:
 *   npm run worker
 *
 * Production uses pg-boss (PostgreSQL-backed queue) so 3D reconstruction
 * and headless Three.js + FFmpeg video rendering never block web requests.
 * In DEMO_MODE, polls queued jobs from the local store and prints progress.
 */
import { readDb, runStudioPipeline } from "../src/lib/demo-store";
import { getAiProviderStatus } from "../src/lib/ai/adapters";

const POLL_INTERVAL_MS = 4000;

async function tick() {
  const db = await readDb();
  const queuedProductIds = Array.from(
    new Set(
      db.aiJobs
        .filter((j) => j.status === "QUEUED")
        .map((j) => j.productId)
    )
  );

  for (const productId of queuedProductIds) {
    console.log(`[worker] Processing queued AI pipeline for product ${productId}...`);
    try {
      const result = await runStudioPipeline(productId);
      console.log(
        `[worker] Finished ${productId}: status=${result.product.status}, sufficientFor3D=${result.coverage.sufficientFor3D}`
      );
    } catch (err) {
      console.error(`[worker] Failed ${productId}:`, err);
    }
  }
}

async function main() {
  const status = getAiProviderStatus();
  console.log("==================================================");
  console.log("Ultra Bonda AI 3D Fashion Studio Worker");
  console.log("Providers:", JSON.stringify(status, null, 2));
  console.log("==================================================");

  await tick();
  setInterval(() => {
    void tick();
  }, POLL_INTERVAL_MS);
}

void main();
