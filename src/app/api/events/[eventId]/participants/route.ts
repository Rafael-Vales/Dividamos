import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { EventAccessDenied, addParticipant, requireEventMember } from "../../../../../lib/eventService";
import { getUserFromRequest } from "../../../../../lib/supabaseServer";

type Params = { params: Promise<{ eventId: string }> };

export const runtime = "nodejs";

export async function POST(req: Request, { params }: Params) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { eventId } = await params;
    await requireEventMember(prisma, eventId, user.id);
    const body = (await req.json()) as { name?: string };
    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const participant = await addParticipant(prisma, eventId, name);
    return NextResponse.json(participant);
  } catch (error) {
    if (error instanceof EventAccessDenied) return NextResponse.json({ error: "Solo lectura" }, { status: 403 });
    console.error("Failed to add participant", error);
    return NextResponse.json({ error: "Failed to add participant" }, { status: 500 });
  }
}
