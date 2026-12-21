import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { nowIso, uid, withTransaction } from "@/lib/demo-store";

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "MANAGER") {
    return NextResponse.json({ error: "Manager access required." }, { status: 403 });
  }

  try {
    const body = (await req.json()) as {
      id: string;
      addressEn?: string;
      addressAm?: string;
      phone?: string;
      hoursEn?: string;
      hoursAm?: string;
      latitude?: number | null;
      longitude?: number | null;
      verified?: boolean;
    };
    const updated = await withTransaction((db) => {
      const branch = db.branches.find((b) => b.id === body.id);
      if (!branch) throw new Error("Branch not found.");
      if (body.addressEn !== undefined) branch.addressEn = body.addressEn.trim();
      if (body.addressAm !== undefined) branch.addressAm = body.addressAm.trim();
      if (body.phone !== undefined) branch.phone = body.phone.trim();
      if (body.hoursEn !== undefined) branch.hoursEn = body.hoursEn.trim();
      if (body.hoursAm !== undefined) branch.hoursAm = body.hoursAm.trim();
      if (body.latitude !== undefined) branch.latitude = body.latitude;
      if (body.longitude !== undefined) branch.longitude = body.longitude;
      if (body.verified !== undefined) {
        if (body.verified && (branch.latitude === null || branch.longitude === null)) {
          throw new Error("Pin valid latitude and longitude before marking branch verified.");
        }
        branch.verified = body.verified;
      }

      db.auditLogs.unshift({
        id: uid("log"),
        userId: user.id,
        action: "BRANCH_UPDATED",
        entity: "branch",
        entityId: branch.id,
        details: { verified: branch.verified, latitude: branch.latitude, longitude: branch.longitude },
        createdAt: nowIso(),
      });
      return branch;
    });
    return NextResponse.json({ branch: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Branch update failed" },
      { status: 400 }
    );
  }
}
