import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { deleteEvent, getEvent } from "../../../../lib/eventService";
import { getUserFromRequest } from "../../../../lib/supabaseServer";

type Params = { params: Promise<{ eventId: string }> };

export const runtime = "nodejs";

export async function GET(_: Request, { params }: Params) {
  try {
    const { eventId } = await params;
    const event = await getEvent(prisma, eventId);
    if (!event) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(event);
  } catch (error) {
    console.error("Failed to fetch event", error);
    return NextResponse.json({ error: "Failed to fetch event" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: Params) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { eventId } = await params;
    await deleteEvent(prisma, eventId, user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete event", error);
    return NextResponse.json({ error: "Failed to delete event" }, { status: 500 });
  }
}
