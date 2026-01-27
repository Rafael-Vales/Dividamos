import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { createEvent } from "../../../lib/eventService";
import { getUserFromRequest } from "../../../lib/supabaseServer";
import { upsertProfileFromUser } from "../../../lib/profileService";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { id?: string; name?: string };
    const id = body.id?.trim();
    const name = body.name?.trim();
    if (!id || !name) {
      return NextResponse.json({ error: "id and name are required" }, { status: 400 });
    }
    const user = await getUserFromRequest(req);
    if (user) {
      await upsertProfileFromUser(prisma, user);
    }
    await createEvent(prisma, id, name, user?.id ?? null);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to create event", error);
    return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
  }
}
