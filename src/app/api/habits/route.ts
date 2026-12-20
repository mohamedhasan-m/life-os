import { NextResponse } from "next/server";
import { subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { habitSchema } from "@/lib/validation";
import { calculateStreak, handleApiError, startOfDayUTC } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const today = startOfDayUTC(new Date());
    const start30 = startOfDayUTC(subDays(today, 29));

    const habits = await prisma.habit.findMany({
      where: { userId: user.id },
      include: {
        logs: {
          orderBy: { date: "desc" },
          take: 180,
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const enriched = habits.map((h) => {
      const completedDates = h.logs.filter((l) => l.completed).map((l) => startOfDayUTC(l.date));
      const streak = calculateStreak(completedDates);
      const completedLast30 = completedDates.filter((d) => d >= start30).length;
      const doneToday = completedDates.some((d) => d.getTime() === today.getTime());
      const completionRate = Math.min(100, Math.round((completedLast30 / 30) * 100));
      return {
        ...h,
        doneToday,
        currentStreak: streak.current,
        longestStreak: streak.longest,
        completedLast30,
        missedLast30: Math.max(0, 30 - completedLast30),
        completionRate,
        completedDateKeys: completedDates.map((d) => d.toISOString().slice(0, 10)),
      };
    });

    return NextResponse.json({ habits: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = habitSchema.parse(body);

    const habit = await prisma.habit.create({
      data: {
        userId: user.id,
        name: data.name,
        description: data.description || null,
        category: data.category,
        color: data.color,
        frequency: data.frequency,
        customDays: data.customDays || null,
        targetPerWeek: data.targetPerWeek,
        isActive: data.isActive,
      },
    });
    return NextResponse.json({ habit }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
