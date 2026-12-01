import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getEventMember } from "@/lib/eventService";
import { getUserFromRequest } from "@/lib/supabaseServer";

export async function POST(req: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Ingresá a tu cuenta." }, { status: 401 });
  const { eventId } = await params;
  const membership = await getEventMember(prisma, eventId, user.id);
  if (membership?.role !== "owner") {
    return NextResponse.json({ error: "Solo el organizador puede invitar." }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 320 || !email.includes("@")) {
    return NextResponse.json({ error: "Ingresá un correo válido." }, { status: 400 });
  }
  // Use the confirmed login address. Users can edit the email on their public profile.
  const accounts = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id::text FROM auth.users
    WHERE lower(email) = ${email} AND email_confirmed_at IS NOT NULL AND deleted_at IS NULL
  `;
  if (accounts.length !== 1) {
    return NextResponse.json({ error: "La persona debe tener una cuenta con ese correo confirmado." }, { status: 404 });
  }
  const userId = accounts[0].id;
  if (userId !== user.id) {
    await prisma.$transaction(async (tx) => {
      await tx.profile.upsert({ where: { userId }, update: {}, create: { userId, name: email, email } });
      const key = { eventId, userId };
      await tx.eventMember.upsert({ where: { eventId_userId: key }, update: {}, create: { ...key, role: "editor" } });
      await tx.eventMember.updateMany({ where: { ...key, role: { not: "owner" } }, data: { role: "editor" } });
    });
  }
  return NextResponse.json({ ok: true });
}
