import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { taskSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.task.findFirst({ where: { id, userId: user.id } });
    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    // Handle subtask creation/toggle shortcut
    if (body.addSubtask) {
      const sub = await prisma.subtask.create({
        data: { taskId: id, title: String(body.addSubtask).trim() },
      });
      return NextResponse.json({ subtask: sub });
    }
    if (body.toggleSubtaskId) {
      const sub = await prisma.subtask.findFirst({
        where: { id: body.toggleSubtaskId, taskId: id },
      });
      if (!sub) return NextResponse.json({ error: "Subtask not found" }, { status: 404 });
      const updated = await prisma.subtask.update({
        where: { id: sub.id },
        data: { completed: !sub.completed },
      });
      return NextResponse.json({ subtask: updated });
    }

    const partial = taskSchema.partial().parse(body);
    const updated = await prisma.task.update({
      where: { id },
      data: {
        ...partial,
        dueDate: partial.dueDate === undefined ? undefined : partial.dueDate ? new Date(partial.dueDate) : null,
        goalId: partial.goalId === undefined ? undefined : partial.goalId || null,
        completedAt:
          partial.status === "COMPLETED"
            ? existing.completedAt ?? new Date()
            : partial.status
            ? null
            : undefined,
      },
      include: { subtasks: true, goal: { select: { id: true, title: true } } },
    });

    return NextResponse.json({ task: updated });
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
    const existing = await prisma.task.findFirst({ where: { id, userId: user.id } });
    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }
    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
