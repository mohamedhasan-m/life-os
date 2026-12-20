import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { spiritualLogSchema } from "@/lib/validation";
import { handleApiError, startOfDayUTC } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const [logs, settings] = await Promise.all([
      prisma.spiritualLog.findMany({
        where: { userId: user.id },
        orderBy: { date: "desc" },
        take: 90,
      }),
      prisma.userSettings.findUnique({ where: { userId: user.id } }),
    ]);
    return NextResponse.json({ logs, tradition: settings?.spiritualTradition || "Custom" });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = spiritualLogSchema.parse(body);
    const date = startOfDayUTC(data.date);

    const log = await prisma.spiritualLog.upsert({
      where: { userId_date: { userId: user.id, date } },
      update: {
        prayerCompleted: data.prayerCompleted,
        prayerMinutes: data.prayerMinutes,
        scriptureReading: data.scriptureReading || null,
        scriptureMinutes: data.scriptureMinutes,
        memorization: data.memorization || null,
        gratitude: data.gratitude || null,
        reflection: data.reflection || null,
        intentions: data.intentions || null,
        milestone: data.milestone || null,
      },
      create: {
        userId: user.id,
        date,
        prayerCompleted: data.prayerCompleted,
        prayerMinutes: data.prayerMinutes,
        scriptureReading: data.scriptureReading || null,
        scriptureMinutes: data.scriptureMinutes,
        memorization: data.memorization || null,
        gratitude: data.gratitude || null,
        reflection: data.reflection || null,
        intentions: data.intentions || null,
        milestone: data.milestone || null,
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
    await prisma.spiritualLog.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
