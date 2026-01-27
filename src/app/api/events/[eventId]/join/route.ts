import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { ensureEventMember } from "../../../../../lib/eventService";
import { getUserFromRequest } from "../../../../../lib/supabaseServer";
import { upsertProfileFromUser } from "../../../../../lib/profileService";

type Params = { params: Promise<{ eventId: string }> };

export const runtime = "nodejs";

export async function POST(req: Request, { params }: Params) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ ok: true });
    }
    await upsertProfileFromUser(prisma, user);
    const { eventId } = await params;
    await ensureEventMember(prisma, eventId, user.id, "member");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to join event", error);
    return NextResponse.json({ error: "Failed to join event" }, { status: 500 });
  }
}
