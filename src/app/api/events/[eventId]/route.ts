import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { EventAccessDenied, deleteEvent, getEvent, getEventMember } from "../../../../lib/eventService";
import { getUserFromRequest } from "../../../../lib/supabaseServer";

type Params = { params: Promise<{ eventId: string }> };

export const runtime = "nodejs";

export async function GET(req: Request, { params }: Params) {
  try {
    const { eventId } = await params;
    const event = await getEvent(prisma, eventId);
    if (!event) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const user = await getUserFromRequest(req);
    const member = user ? await getEventMember(prisma, eventId, user.id) : null;
    return NextResponse.json({ ...event, role: member?.role ?? null }, {
      headers: { "Cache-Control": "private, no-store", Vary: "Authorization" },
    });
  } catch (error) {
    if (error instanceof EventAccessDenied) return NextResponse.json({ error: "Solo lectura" }, { status: 403 });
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
    if (error instanceof EventAccessDenied) return NextResponse.json({ error: "Solo lectura" }, { status: 403 });
    console.error("Failed to delete event", error);
    return NextResponse.json({ error: "Failed to delete event" }, { status: 500 });
  }
}
