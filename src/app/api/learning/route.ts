import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { courseSchema, learningSessionSchema, skillSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const [skills, courses, sessions] = await Promise.all([
      prisma.skill.findMany({ where: { userId: user.id }, orderBy: [{ category: "asc" }, { name: "asc" }] }),
      prisma.course.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
      prisma.learningSession.findMany({
        where: { userId: user.id },
        include: { skill: { select: { name: true } } },
        orderBy: { date: "desc" },
        take: 100,
      }),
    ]);
    return NextResponse.json({ skills, courses, sessions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const entity = body.entity as "skill" | "course" | "session";

    if (entity === "skill") {
      const data = skillSchema.parse(body.data);
      const skill = await prisma.skill.upsert({
        where: { userId_name: { userId: user.id, name: data.name } },
        update: {
          category: data.category,
          proficiency: data.proficiency,
          targetLevel: data.targetLevel,
          hoursPracticed: data.hoursPracticed,
          conceptsLearned: data.conceptsLearned || null,
          notes: data.notes || null,
        },
        create: {
          userId: user.id,
          ...data,
          conceptsLearned: data.conceptsLearned || null,
          notes: data.notes || null,
        },
      });
      return NextResponse.json({ skill }, { status: 201 });
    }

    if (entity === "course") {
      const data = courseSchema.parse(body.data);
      const computedProgress =
        data.totalTopics > 0
          ? Math.min(100, Math.round((data.topicsCompleted / data.totalTopics) * 100))
          : data.progress;
      const course = await prisma.course.create({
        data: {
          userId: user.id,
          title: data.title,
          provider: data.provider || null,
          type: data.type,
          status: computedProgress === 100 ? "COMPLETED" : data.status,
          progress: computedProgress,
          topicsCompleted: data.topicsCompleted,
          totalTopics: data.totalTopics,
          url: data.url || null,
          notes: data.notes || null,
          targetDate: data.targetDate ? new Date(data.targetDate) : null,
        },
      });
      return NextResponse.json({ course }, { status: 201 });
    }

    if (entity === "session") {
      const data = learningSessionSchema.parse(body.data);
      const session = await prisma.learningSession.create({
        data: {
          userId: user.id,
          skillId: data.skillId || null,
          topic: data.topic,
          resource: data.resource || null,
          minutes: data.minutes,
          date: data.date ? new Date(data.date) : new Date(),
          notes: data.notes || null,
          isCoding: data.isCoding,
        },
      });
      if (data.skillId) {
        await prisma.skill.update({
          where: { id: data.skillId },
          data: { hoursPracticed: { increment: Number((data.minutes / 60).toFixed(2)) } },
        });
      }
      return NextResponse.json({ session }, { status: 201 });
    }

    return NextResponse.json({ error: "Invalid entity type" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const { entity, id, data } = body;

    if (entity === "skill") {
      const existing = await prisma.skill.findFirst({ where: { id, userId: user.id } });
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const parsed = skillSchema.partial().parse(data);
      const updated = await prisma.skill.update({ where: { id }, data: parsed });
      return NextResponse.json({ skill: updated });
    }

    if (entity === "course") {
      const existing = await prisma.course.findFirst({ where: { id, userId: user.id } });
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const parsed = courseSchema.partial().parse(data);
      const updated = await prisma.course.update({
        where: { id },
        data: {
          ...parsed,
          targetDate: parsed.targetDate === undefined ? undefined : parsed.targetDate ? new Date(parsed.targetDate) : null,
        },
      });
      return NextResponse.json({ course: updated });
    }

    return NextResponse.json({ error: "Invalid entity" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const entity = searchParams.get("entity");
    const id = searchParams.get("id");
    if (!entity || !id) return NextResponse.json({ error: "Missing params" }, { status: 400 });

    if (entity === "skill") await prisma.skill.deleteMany({ where: { id, userId: user.id } });
    if (entity === "course") await prisma.course.deleteMany({ where: { id, userId: user.id } });
    if (entity === "session") await prisma.learningSession.deleteMany({ where: { id, userId: user.id } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
