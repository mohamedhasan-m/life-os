import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError, toCSV } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format") || "json";
    const moduleName = searchParams.get("module") || "all";

    if (format === "csv") {
      if (moduleName === "tasks") {
        const rows = await prisma.task.findMany({ where: { userId: user.id } });
        return new NextResponse(toCSV(rows as unknown as Record<string, unknown>[]), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="life-os-tasks.csv"',
          },
        });
      }
      if (moduleName === "finance") {
        const rows = await prisma.financeTransaction.findMany({ where: { userId: user.id } });
        return new NextResponse(toCSV(rows as unknown as Record<string, unknown>[]), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="life-os-finance.csv"',
          },
        });
      }
      if (moduleName === "dsa") {
        const rows = await prisma.dSAProblem.findMany({ where: { userId: user.id } });
        return new NextResponse(toCSV(rows as unknown as Record<string, unknown>[]), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="life-os-dsa.csv"',
          },
        });
      }
    }

    const [
      settings,
      tasks,
      goals,
      habits,
      habitLogs,
      skills,
      courses,
      learningSessions,
      dsaProblems,
      projects,
      jobApplications,
      interviews,
      healthLogs,
      financeTransactions,
      budgets,
      spiritualLogs,
      journalEntries,
      focusSessions,
      calendarEvents,
    ] = await Promise.all([
      prisma.userSettings.findUnique({ where: { userId: user.id } }),
      prisma.task.findMany({ where: { userId: user.id }, include: { subtasks: true } }),
      prisma.goal.findMany({ where: { userId: user.id }, include: { milestones: true } }),
      prisma.habit.findMany({ where: { userId: user.id } }),
      prisma.habitLog.findMany({ where: { userId: user.id } }),
      prisma.skill.findMany({ where: { userId: user.id } }),
      prisma.course.findMany({ where: { userId: user.id } }),
      prisma.learningSession.findMany({ where: { userId: user.id } }),
      prisma.dSAProblem.findMany({ where: { userId: user.id } }),
      prisma.project.findMany({ where: { userId: user.id }, include: { milestones: true } }),
      prisma.jobApplication.findMany({ where: { userId: user.id } }),
      prisma.interview.findMany({ where: { userId: user.id } }),
      prisma.healthLog.findMany({ where: { userId: user.id } }),
      prisma.financeTransaction.findMany({ where: { userId: user.id } }),
      prisma.budget.findMany({ where: { userId: user.id } }),
      prisma.spiritualLog.findMany({ where: { userId: user.id } }),
      prisma.journalEntry.findMany({ where: { userId: user.id } }),
      prisma.focusSession.findMany({ where: { userId: user.id } }),
      prisma.calendarEvent.findMany({ where: { userId: user.id } }),
    ]);

    const payload = {
      exportedAt: new Date().toISOString(),
      version: "2027-life-os-v1",
      settings,
      tasks,
      goals,
      habits,
      habitLogs,
      skills,
      courses,
      learningSessions,
      dsaProblems,
      projects,
      jobApplications,
      interviews,
      healthLogs,
      financeTransactions,
      budgets,
      spiritualLogs,
      journalEntries,
      focusSessions,
      calendarEvents,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="life-os-2027-backup.json"',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const payload = await req.json();
    let imported = 0;

    if (Array.isArray(payload.goals)) {
      for (const g of payload.goals) {
        if (!g?.title) continue;
        await prisma.goal.create({
          data: {
            userId: user.id,
            title: String(g.title),
            description: g.description || null,
            category: g.category || "PERSONAL",
            level: g.level || "YEARLY",
            status: g.status || "NOT_STARTED",
            priority: g.priority || "MEDIUM",
            progress: Number(g.progress) || 0,
            targetDate: g.targetDate ? new Date(g.targetDate) : null,
          },
        });
        imported++;
      }
    }

    if (Array.isArray(payload.tasks)) {
      for (const t of payload.tasks) {
        if (!t?.title) continue;
        await prisma.task.create({
          data: {
            userId: user.id,
            title: String(t.title),
            category: t.category || "Personal",
            priority: t.priority || "MEDIUM",
            status: t.status || "TODO",
            dueDate: t.dueDate ? new Date(t.dueDate) : null,
            estimatedMinutes: Number(t.estimatedMinutes) || 30,
          },
        });
        imported++;
      }
    }

    if (Array.isArray(payload.habits)) {
      for (const h of payload.habits) {
        if (!h?.name) continue;
        await prisma.habit.create({
          data: {
            userId: user.id,
            name: String(h.name),
            category: h.category || "General",
            color: h.color || "#6366f1",
            frequency: h.frequency || "DAILY",
          },
        });
        imported++;
      }
    }

    if (Array.isArray(payload.journalEntries)) {
      for (const j of payload.journalEntries) {
        if (!j?.title || !j?.content) continue;
        await prisma.journalEntry.create({
          data: {
            userId: user.id,
            title: String(j.title),
            content: String(j.content),
            type: j.type || "DAILY",
            date: j.date ? new Date(j.date) : new Date(),
          },
        });
        imported++;
      }
    }

    return NextResponse.json({ imported });
  } catch (err) {
    return handleApiError(err);
  }
}
