import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { EventAccessDenied, removeParticipant, requireEventMember } from "../../../../../../lib/eventService";
import { getUserFromRequest } from "../../../../../../lib/supabaseServer";

type Params = { params: Promise<{ eventId: string; participantId: string }> };

export const runtime = "nodejs";

export async function DELETE(req: Request, { params }: Params) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { participantId, eventId } = await params;
    await requireEventMember(prisma, eventId, user.id);
    await removeParticipant(prisma, eventId, participantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof EventAccessDenied) return NextResponse.json({ error: "Solo lectura" }, { status: 403 });
    console.error("Failed to remove participant", error);
    return NextResponse.json({ error: "Failed to remove participant" }, { status: 500 });
  }
}
