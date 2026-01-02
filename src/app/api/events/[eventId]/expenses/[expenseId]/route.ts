import { NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { removeExpense } from "../../../../../../lib/eventService";

type Params = { params: Promise<{ eventId: string; expenseId: string }> };

export const runtime = "nodejs";

export async function DELETE(_: Request, { params }: Params) {
  try {
    const { expenseId } = await params;
    await removeExpense(prisma, expenseId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to remove expense", error);
    return NextResponse.json({ error: "Failed to remove expense" }, { status: 500 });
  }
}
