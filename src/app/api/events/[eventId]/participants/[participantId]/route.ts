import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { removeParticipant } from "../../../../../../lib/eventService";

type Params = { params: Promise<{ eventId: string; participantId: string }> };

export const runtime = "nodejs";

export async function DELETE(_: Request, { params }: Params) {
  try {
    const { participantId } = await params;
    await removeParticipant(prisma, participantId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to remove participant", error);
    return NextResponse.json({ error: "Failed to remove participant" }, { status: 500 });
  }
}
