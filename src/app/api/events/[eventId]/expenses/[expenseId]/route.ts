import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { removeExpense, requireEventMember } from "../../../../../../lib/eventService";
import { getUserFromRequest } from "../../../../../../lib/supabaseServer";

type Params = { params: Promise<{ eventId: string; expenseId: string }> };

export const runtime = "nodejs";

export async function DELETE(req: Request, { params }: Params) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { expenseId, eventId } = await params;
    await requireEventMember(prisma, eventId, user.id);
    await removeExpense(prisma, expenseId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to remove expense", error);
    return NextResponse.json({ error: "Failed to remove expense" }, { status: 500 });
  }
}
