import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { getUserFromRequest } from "../../../lib/supabaseServer";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
    });
    return NextResponse.json(profile);
  } catch (error) {
    console.error("Failed to load profile", error);
    return NextResponse.json({ error: "Failed to load profile" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = (await req.json()) as { name?: string; avatarUrl?: string };
    const name =
      body.name?.trim() ||
      user.user_metadata?.full_name ||
      user.email ||
      "Usuario";

    const profile = await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        name,
        email: user.email ?? null,
        avatarUrl: body.avatarUrl ?? null,
      },
      create: {
        userId: user.id,
        name,
        email: user.email ?? null,
        avatarUrl: body.avatarUrl ?? null,
      },
    });
    return NextResponse.json(profile);
  } catch (error) {
    console.error("Failed to upsert profile", error);
    return NextResponse.json({ error: "Failed to upsert profile" }, { status: 500 });
  }
}
