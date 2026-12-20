import { NextResponse } from "next/server";
import { addDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: [{ isRead: "asc" }, { createdAt: "desc" }],
      take: 100,
    });
    return NextResponse.json({ notifications });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();

    if (body.action === "sync") {
      const soon = addDays(new Date(), 3);
      const [dueTasks, dueGoals] = await Promise.all([
        prisma.task.findMany({
          where: { userId: user.id, status: { in: ["TODO", "IN_PROGRESS"] }, dueDate: { lte: soon } },
          take: 5,
        }),
        prisma.goal.findMany({
          where: { userId: user.id, status: { not: "COMPLETED" }, targetDate: { lte: soon } },
          take: 5,
        }),
      ]);

      let created = 0;
      for (const t of dueTasks) {
        const exists = await prisma.notification.findFirst({
          where: { userId: user.id, title: `Task due: ${t.title}` },
        });
        if (!exists) {
          await prisma.notification.create({
            data: {
              userId: user.id,
              title: `Task due: ${t.title}`,
              message: `Priority ${t.priority} task is due soon.`,
              type: "TASK_REMINDER",
              dueAt: t.dueDate,
            },
          });
          created++;
        }
      }
      for (const g of dueGoals) {
        const exists = await prisma.notification.findFirst({
          where: { userId: user.id, title: `Goal deadline: ${g.title}` },
        });
        if (!exists) {
          await prisma.notification.create({
            data: {
              userId: user.id,
              title: `Goal deadline: ${g.title}`,
              message: `Currently at ${g.progress}% progress.`,
              type: "GOAL_DEADLINE",
              dueAt: g.targetDate,
            },
          });
          created++;
        }
      }
      return NextResponse.json({ created });
    }

    const notification = await prisma.notification.create({
      data: {
        userId: user.id,
        title: String(body.title || "Reminder").slice(0, 120),
        message: String(body.message || "").slice(0, 500),
        type: body.type || "SYSTEM",
        dueAt: body.dueAt ? new Date(body.dueAt) : null,
      },
    });
    return NextResponse.json({ notification }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    if (body.markAllRead) {
      await prisma.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true },
      });
      return NextResponse.json({ ok: true });
    }
    if (body.id) {
      await prisma.notification.updateMany({
        where: { id: body.id, userId: user.id },
        data: { isRead: Boolean(body.isRead) },
      });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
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
    await prisma.notification.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
