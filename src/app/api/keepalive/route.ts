import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "../../../lib/prisma";

export const runtime = "nodejs";
// Sin esto Next.js podría cachear la respuesta y la consulta no llegaría a la base.
export const dynamic = "force-dynamic";

// Vercel Cron llama a esta ruta una vez por día (ver vercel.json).
// Hace una consulta real y mínima a Postgres para que Supabase vea actividad
// y no pause el proyecto del plan gratuito por inactividad.
export async function GET(req: NextRequest) {
  // Vercel manda CRON_SECRET como "Authorization: Bearer <secreto>".
  // Así nadie de afuera puede usar esta ruta para generar tráfico.
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Lectura liviana sobre una tabla real (no un SELECT 1 vacío).
    await prisma.event.findFirst({ select: { id: true } });
    return NextResponse.json({ ok: true, checkedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Keepalive query failed", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
