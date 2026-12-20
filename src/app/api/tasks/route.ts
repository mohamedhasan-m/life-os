import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { taskSchema } from "@/lib/validation";
import { endOfDayUTC, handleApiError, startOfDayUTC } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");
    const status = searchParams.get("status");

    const where: Record<string, unknown> = { userId: user.id };
    if (dateParam) {
      where.dueDate = {
        gte: startOfDayUTC(dateParam),
        lte: endOfDayUTC(dateParam),
      };
    }
    if (status && status !== "ALL") {
      where.status = status;
    }

    const tasks = await prisma.task.findMany({
      where,
      include: { subtasks: { orderBy: { createdAt: "asc" } }, goal: { select: { id: true, title: true } } },
      orderBy: [{ status: "asc" }, { priority: "desc" }, { dueDate: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ tasks });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = taskSchema.parse(body);

    const task = await prisma.task.create({
      data: {
        userId: user.id,
        title: data.title,
        description: data.description || null,
        category: data.category,
        priority: data.priority,
        status: data.status,
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
        scheduledStart: data.scheduledStart || null,
        scheduledEnd: data.scheduledEnd || null,
        estimatedMinutes: data.estimatedMinutes,
        actualMinutes: data.actualMinutes,
        isRecurring: data.isRecurring,
        recurrenceRule: data.recurrenceRule || null,
        goalId: data.goalId || null,
        completedAt: data.status === "COMPLETED" ? new Date() : null,
      },
      include: { subtasks: true, goal: { select: { id: true, title: true } } },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
