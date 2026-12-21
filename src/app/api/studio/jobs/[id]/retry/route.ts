import { NextRequest, NextResponse } from "next/server";
import { canAccessStudio, getSessionUser } from "@/lib/auth";
import { readDb, runStudioPipeline } from "@/lib/demo-store";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || !canAccessStudio(user.role)) {
    return NextResponse.json({ error: "Studio staff access required." }, { status: 401 });
  }

  const { id: jobId } = await context.params;
  const db = await readDb();
  const job = db.aiJobs.find((j) => j.id === jobId);
  if (!job) {
    return NextResponse.json({ error: "AI job not found." }, { status: 404 });
  }

  try {
    const result = await runStudioPipeline(job.productId, job.id);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Retry failed" },
      { status: 400 }
    );
  }
}
