import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { addParticipant } from "../../../../../lib/eventService";

type Params = { params: Promise<{ eventId: string }> };

export const runtime = "nodejs";

export async function POST(req: Request, { params }: Params) {
  try {
    const { eventId } = await params;
    const body = (await req.json()) as { name?: string };
    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const participant = await addParticipant(prisma, eventId, name);
    return NextResponse.json(participant);
  } catch (error) {
    console.error("Failed to add participant", error);
    return NextResponse.json({ error: "Failed to add participant" }, { status: 500 });
  }
}
