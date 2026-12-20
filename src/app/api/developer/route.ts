import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  dsaProblemSchema,
  interviewSchema,
  jobApplicationSchema,
  projectSchema,
} from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const [skills, dsaProblems, projects, applications, interviews] = await Promise.all([
      prisma.skill.findMany({ where: { userId: user.id }, orderBy: [{ category: "asc" }, { proficiency: "desc" }] }),
      prisma.dSAProblem.findMany({ where: { userId: user.id }, orderBy: { solvedDate: "desc" } }),
      prisma.project.findMany({
        where: { userId: user.id },
        include: { milestones: { orderBy: { createdAt: "asc" } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.jobApplication.findMany({
        where: { userId: user.id },
        include: { interviews: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.interview.findMany({ where: { userId: user.id }, orderBy: { scheduledAt: "asc" } }),
    ]);

    return NextResponse.json({ skills, dsaProblems, projects, applications, interviews });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const entity = body.entity as string;

    if (entity === "dsa") {
      const data = dsaProblemSchema.parse(body.data);
      const problem = await prisma.dSAProblem.create({
        data: {
          userId: user.id,
          ...data,
          link: data.link || null,
          notes: data.notes || null,
          solvedDate: data.solvedDate ? new Date(data.solvedDate) : new Date(),
        },
      });
      return NextResponse.json({ problem }, { status: 201 });
    }

    if (entity === "project") {
      const data = projectSchema.parse(body.data);
      const project = await prisma.project.create({
        data: {
          userId: user.id,
          ...data,
          description: data.description || null,
          techStack: data.techStack || null,
          githubUrl: data.githubUrl || null,
          liveUrl: data.liveUrl || null,
          targetDate: data.targetDate ? new Date(data.targetDate) : null,
        },
        include: { milestones: true },
      });
      return NextResponse.json({ project }, { status: 201 });
    }

    if (entity === "projectMilestone") {
      const project = await prisma.project.findFirst({
        where: { id: body.projectId, userId: user.id },
      });
      if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
      const milestone = await prisma.projectMilestone.create({
        data: {
          projectId: project.id,
          title: String(body.title).trim(),
          dueDate: body.dueDate ? new Date(body.dueDate) : null,
        },
      });
      return NextResponse.json({ milestone }, { status: 201 });
    }

    if (entity === "application") {
      const data = jobApplicationSchema.parse(body.data);
      const application = await prisma.jobApplication.create({
        data: {
          userId: user.id,
          ...data,
          location: data.location || null,
          salaryRange: data.salaryRange || null,
          resumeVersion: data.resumeVersion || null,
          jobUrl: data.jobUrl || null,
          networking: data.networking || null,
          notes: data.notes || null,
          appliedDate: data.appliedDate ? new Date(data.appliedDate) : null,
        },
      });
      return NextResponse.json({ application }, { status: 201 });
    }

    if (entity === "interview") {
      const data = interviewSchema.parse(body.data);
      const interview = await prisma.interview.create({
        data: {
          userId: user.id,
          applicationId: data.applicationId || null,
          company: data.company,
          round: data.round,
          scheduledAt: new Date(data.scheduledAt),
          isMock: data.isMock,
          outcome: data.outcome,
          feedback: data.feedback || null,
        },
      });
      return NextResponse.json({ interview }, { status: 201 });
    }

    return NextResponse.json({ error: "Invalid entity" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const { entity, id, data } = body;

    if (entity === "dsa") {
      const existing = await prisma.dSAProblem.findFirst({ where: { id, userId: user.id } });
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const parsed = dsaProblemSchema.partial().parse(data);
      const updated = await prisma.dSAProblem.update({ where: { id }, data: parsed });
      return NextResponse.json({ problem: updated });
    }

    if (entity === "project") {
      const existing = await prisma.project.findFirst({ where: { id, userId: user.id } });
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const parsed = projectSchema.partial().parse(data);
      const updated = await prisma.project.update({
        where: { id },
        data: {
          ...parsed,
          targetDate: parsed.targetDate === undefined ? undefined : parsed.targetDate ? new Date(parsed.targetDate) : null,
        },
      });
      return NextResponse.json({ project: updated });
    }

    if (entity === "toggleProjectMilestone") {
      const milestone = await prisma.projectMilestone.findFirst({
        where: { id, project: { userId: user.id } },
      });
      if (!milestone) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const updated = await prisma.projectMilestone.update({
        where: { id },
        data: { completed: !milestone.completed },
      });
      const allM = await prisma.projectMilestone.findMany({ where: { projectId: milestone.projectId } });
      if (allM.length > 0) {
        const pct = Math.round((allM.filter((m) => m.completed).length / allM.length) * 100);
        await prisma.project.update({ where: { id: milestone.projectId }, data: { progress: pct } });
      }
      return NextResponse.json({ milestone: updated });
    }

    if (entity === "application") {
      const existing = await prisma.jobApplication.findFirst({ where: { id, userId: user.id } });
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const parsed = jobApplicationSchema.partial().parse(data);
      const updated = await prisma.jobApplication.update({
        where: { id },
        data: {
          ...parsed,
          appliedDate: parsed.appliedDate === undefined ? undefined : parsed.appliedDate ? new Date(parsed.appliedDate) : null,
        },
      });
      return NextResponse.json({ application: updated });
    }

    if (entity === "interview") {
      const existing = await prisma.interview.findFirst({ where: { id, userId: user.id } });
      if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const parsed = interviewSchema.partial().parse(data);
      const updated = await prisma.interview.update({
        where: { id },
        data: {
          ...parsed,
          scheduledAt: parsed.scheduledAt ? new Date(parsed.scheduledAt) : undefined,
        },
      });
      return NextResponse.json({ interview: updated });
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

    if (entity === "dsa") await prisma.dSAProblem.deleteMany({ where: { id, userId: user.id } });
    if (entity === "project") await prisma.project.deleteMany({ where: { id, userId: user.id } });
    if (entity === "application") await prisma.jobApplication.deleteMany({ where: { id, userId: user.id } });
    if (entity === "interview") await prisma.interview.deleteMany({ where: { id, userId: user.id } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
