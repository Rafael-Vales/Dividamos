import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { EventAccessDenied, addExpense, requireEventMember } from "../../../../../lib/eventService";
import { getUserFromRequest } from "../../../../../lib/supabaseServer";

type Params = { params: Promise<{ eventId: string }> };

export const runtime = "nodejs";

export async function POST(req: Request, { params }: Params) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { eventId } = await params;
    await requireEventMember(prisma, eventId, user.id);
    const body = (await req.json()) as {
      name?: string;
      amount?: number;
      paidBy?: string;
      sharedBy?: string[];
    };

    const payload = {
      name: body.name ?? "",
      amount: Number(body.amount ?? 0),
      paidBy: body.paidBy ?? "",
      sharedBy: Array.isArray(body.sharedBy) ? body.sharedBy : [],
    };

    const expense = await addExpense(prisma, eventId, payload);
    return NextResponse.json(expense);
  } catch (error) {
    if (error instanceof EventAccessDenied) return NextResponse.json({ error: "Solo lectura" }, { status: 403 });
    console.error("Failed to add expense", error);
    return NextResponse.json({ error: "Failed to add expense" }, { status: 500 });
  }
}
