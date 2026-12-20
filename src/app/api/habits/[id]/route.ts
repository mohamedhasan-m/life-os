import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError, startOfDayUTC } from "@/lib/utils";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const date = startOfDayUTC(body.date || new Date());

    const habit = await prisma.habit.findFirst({ where: { id, userId: user.id } });
    if (!habit) return NextResponse.json({ error: "Habit not found" }, { status: 404 });

    const existing = await prisma.habitLog.findUnique({
      where: { habitId_date: { habitId: id, date } },
    });

    if (existing) {
      const updated = await prisma.habitLog.update({
        where: { id: existing.id },
        data: { completed: !existing.completed },
      });
      return NextResponse.json({ log: updated });
    }

    const log = await prisma.habitLog.create({
      data: {
        userId: user.id,
        habitId: id,
        date,
        completed: true,
        note: body.note || null,
      },
    });
    return NextResponse.json({ log }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const habit = await prisma.habit.findFirst({ where: { id, userId: user.id } });
    if (!habit) return NextResponse.json({ error: "Habit not found" }, { status: 404 });
    await prisma.habit.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
