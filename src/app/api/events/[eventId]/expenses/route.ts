import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { addExpense } from "../../../../../lib/eventService";

type Params = { params: Promise<{ eventId: string }> };

export const runtime = "nodejs";

export async function POST(req: Request, { params }: Params) {
  try {
    const { eventId } = await params;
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
    console.error("Failed to add expense", error);
    return NextResponse.json({ error: "Failed to add expense" }, { status: 500 });
  }
}
