import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/demo-store";
import { getSessionCookieConfig, signSessionToken, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { identifier, password } = (await req.json()) as {
      identifier?: string;
      password?: string;
    };
    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email or phone and password are required." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const idClean = identifier.trim().toLowerCase();
    const user = db.users.find(
      (u) =>
        (u.email && u.email.toLowerCase() === idClean) ||
        u.phone.toLowerCase() === idClean
    );
    if (!user) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      branchId: user.branchId,
    };
    const token = signSessionToken(sessionUser);
    const res = NextResponse.json({ user: sessionUser });
    res.cookies.set(getSessionCookieConfig(token));
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
