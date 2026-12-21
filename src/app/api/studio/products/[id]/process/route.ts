import { NextRequest, NextResponse } from "next/server";
import { canAccessStudio, getSessionUser } from "@/lib/auth";
import { runStudioPipeline } from "@/lib/demo-store";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || !canAccessStudio(user.role)) {
    return NextResponse.json({ error: "Studio staff access required." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const result = await runStudioPipeline(id);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Pipeline execution failed" },
      { status: 400 }
    );
  }
}
