import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { goalSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json();

    const existing = await prisma.goal.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Goal not found" }, { status: 404 });

    if (body.addMilestone) {
      const m = await prisma.milestone.create({
        data: {
          goalId: id,
          title: String(body.addMilestone.title || body.addMilestone).trim(),
          targetDate: body.addMilestone.targetDate ? new Date(body.addMilestone.targetDate) : null,
        },
      });
      return NextResponse.json({ milestone: m });
    }

    if (body.toggleMilestoneId) {
      const m = await prisma.milestone.findFirst({
        where: { id: body.toggleMilestoneId, goalId: id },
      });
      if (!m) return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
      const updatedM = await prisma.milestone.update({
        where: { id: m.id },
        data: { completed: !m.completed, completedAt: !m.completed ? new Date() : null },
      });
      // Recalculate goal progress from milestones
      const allM = await prisma.milestone.findMany({ where: { goalId: id } });
      if (allM.length > 0) {
        const pct = Math.round((allM.filter((x) => x.completed).length / allM.length) * 100);
        await prisma.goal.update({
          where: { id },
          data: {
            progress: pct,
            status: pct === 100 ? "COMPLETED" : pct > 0 ? "IN_PROGRESS" : "NOT_STARTED",
            completedAt: pct === 100 ? new Date() : null,
          },
        });
      }
      return NextResponse.json({ milestone: updatedM });
    }

    const partial = goalSchema.partial().parse(body);
    const updated = await prisma.goal.update({
      where: { id },
      data: {
        ...partial,
        targetDate: partial.targetDate === undefined ? undefined : partial.targetDate ? new Date(partial.targetDate) : null,
        parentId: partial.parentId === undefined ? undefined : partial.parentId || null,
        completedAt:
          partial.status === "COMPLETED" || partial.progress === 100
            ? existing.completedAt ?? new Date()
            : partial.status
            ? null
            : undefined,
      },
      include: { milestones: true, _count: { select: { tasks: true, children: true } } },
    });

    return NextResponse.json({ goal: updated });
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
    const existing = await prisma.goal.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    await prisma.goal.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
