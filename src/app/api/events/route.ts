import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { createEvent } from "../../../lib/eventService";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { id?: string; name?: string };
    const id = body.id?.trim();
    const name = body.name?.trim();
    if (!id || !name) {
      return NextResponse.json({ error: "id and name are required" }, { status: 400 });
    }
    await createEvent(prisma, id, name);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to create event", error);
    return NextResponse.json({ error: "Failed to create event" }, { status: 500 });
  }
}
