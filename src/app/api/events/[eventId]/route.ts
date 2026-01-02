import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { getEvent } from "../../../../lib/eventService";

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
