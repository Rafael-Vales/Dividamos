import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { listUserEvents } from "../../../../lib/eventService";
import { getUserFromRequest } from "../../../../lib/supabaseServer";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const memberships = await listUserEvents(prisma, user.id);
    return NextResponse.json(
      memberships.map((membership) => ({
        eventId: membership.eventId,
        name: membership.event.name,
        createdAt: membership.event.createdAt,
        role: membership.role,
      })),
    );
  } catch (error) {
    console.error("Failed to list events", error);
    return NextResponse.json({ error: "Failed to list events" }, { status: 500 });
  }
}
