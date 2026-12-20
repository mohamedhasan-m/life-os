import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { healthLogSchema } from "@/lib/validation";
import { handleApiError, startOfDayUTC } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const logs = await prisma.healthLog.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
      take: 90,
    });
    return NextResponse.json({ logs });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = healthLogSchema.parse(body);
    const date = startOfDayUTC(data.date);

    const log = await prisma.healthLog.upsert({
      where: { userId_date: { userId: user.id, date } },
      update: {
        sleepHours: data.sleepHours ?? null,
        bedtime: data.bedtime || null,
        wakeUpTime: data.wakeUpTime || null,
        workoutType: data.workoutType || null,
        workoutMinutes: data.workoutMinutes,
        steps: data.steps,
        waterLiters: data.waterLiters,
        energyLevel: data.energyLevel ?? null,
        mood: data.mood || null,
        mealNotes: data.mealNotes || null,
        isRestDay: data.isRestDay,
        notes: data.notes || null,
      },
      create: {
        userId: user.id,
        date,
        sleepHours: data.sleepHours ?? null,
        bedtime: data.bedtime || null,
        wakeUpTime: data.wakeUpTime || null,
        workoutType: data.workoutType || null,
        workoutMinutes: data.workoutMinutes,
        steps: data.steps,
        waterLiters: data.waterLiters,
        energyLevel: data.energyLevel ?? null,
        mood: data.mood || null,
        mealNotes: data.mealNotes || null,
        isRestDay: data.isRestDay,
        notes: data.notes || null,
      },
    });
    return NextResponse.json({ log }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await prisma.healthLog.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
