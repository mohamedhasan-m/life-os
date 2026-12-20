import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { goalSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const level = searchParams.get("level");

    const where: Record<string, unknown> = { userId: user.id };
    if (category && category !== "ALL") where.category = category;
    if (level && level !== "ALL") where.level = level;

    const goals = await prisma.goal.findMany({
      where,
      include: {
        milestones: { orderBy: { createdAt: "asc" } },
        parent: { select: { id: true, title: true, level: true } },
        _count: { select: { tasks: true, children: true } },
      },
      orderBy: [{ level: "asc" }, { priority: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ goals });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = goalSchema.parse(body);

    const goal = await prisma.goal.create({
      data: {
        userId: user.id,
        title: data.title,
        description: data.description || null,
        category: data.category,
        level: data.level,
        status: data.progress >= 100 ? "COMPLETED" : data.status,
        priority: data.priority,
        progress: data.progress,
        targetDate: data.targetDate ? new Date(data.targetDate) : null,
        parentId: data.parentId || null,
        notes: data.notes || null,
        completedAt: data.status === "COMPLETED" || data.progress >= 100 ? new Date() : null,
      },
      include: { milestones: true, _count: { select: { tasks: true, children: true } } },
    });

    return NextResponse.json({ goal }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
