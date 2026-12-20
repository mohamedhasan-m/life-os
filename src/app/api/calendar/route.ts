import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { calendarEventSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const [events, tasks, goals, projects, interviews] = await Promise.all([
      prisma.calendarEvent.findMany({ where: { userId: user.id }, orderBy: { startAt: "asc" } }),
      prisma.task.findMany({
        where: { userId: user.id, dueDate: { not: null } },
        select: { id: true, title: true, dueDate: true, status: true, priority: true },
      }),
      prisma.goal.findMany({
        where: { userId: user.id, targetDate: { not: null } },
        select: { id: true, title: true, targetDate: true, category: true },
      }),
      prisma.project.findMany({
        where: { userId: user.id, targetDate: { not: null } },
        select: { id: true, name: true, targetDate: true, status: true },
      }),
      prisma.interview.findMany({
        where: { userId: user.id },
        select: { id: true, company: true, round: true, scheduledAt: true, isMock: true },
      }),
    ]);

    const items = [
      ...events.map((e) => ({
        id: e.id,
        title: e.title,
        date: e.startAt.toISOString(),
        type: e.type,
        color: e.color,
        source: "event",
        deletable: true,
      })),
      ...tasks.map((t) => ({
        id: `task-${t.id}`,
        title: t.title,
        date: t.dueDate!.toISOString(),
        type: "TASK",
        color: t.status === "COMPLETED" ? "#10b981" : "#6366f1",
        source: "task",
        deletable: false,
      })),
      ...goals.map((g) => ({
        id: `goal-${g.id}`,
        title: `Goal: ${g.title}`,
        date: g.targetDate!.toISOString(),
        type: "GOAL",
        color: "#8b5cf6",
        source: "goal",
        deletable: false,
      })),
      ...projects.map((p) => ({
        id: `proj-${p.id}`,
        title: `Project: ${p.name}`,
        date: p.targetDate!.toISOString(),
        type: "PROJECT_DEADLINE",
        color: "#0ea5e9",
        source: "project",
        deletable: false,
      })),
      ...interviews.map((i) => ({
        id: `int-${i.id}`,
        title: `${i.isMock ? "Mock" : "Interview"}: ${i.company} (${i.round})`,
        date: i.scheduledAt.toISOString(),
        type: "INTERVIEW",
        color: "#f59e0b",
        source: "interview",
        deletable: false,
      })),
    ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = calendarEventSchema.parse(body);

    const event = await prisma.calendarEvent.create({
      data: {
        userId: user.id,
        title: data.title,
        description: data.description || null,
        type: data.type,
        startAt: new Date(data.startAt),
        endAt: data.endAt ? new Date(data.endAt) : null,
        allDay: data.allDay,
        color: data.color,
      },
    });
    return NextResponse.json({ event }, { status: 201 });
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
    await prisma.calendarEvent.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
