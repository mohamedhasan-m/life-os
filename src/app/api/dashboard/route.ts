import { NextResponse } from "next/server";
import { subDays, format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  calculateStreak,
  endOfDayUTC,
  get2027Progress,
  handleApiError,
  startOfDayUTC,
} from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const now = new Date();
    const todayStart = startOfDayUTC(now);
    const todayEnd = endOfDayUTC(now);
    const sevenDaysAgo = startOfDayUTC(subDays(now, 6));
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

    const [
      tasksToday,
      allTasks7d,
      goals,
      habits,
      habitLogs30d,
      learningSessions30d,
      dsaProblems,
      healthLogs30d,
      financeMonth,
      focusSessions7d,
      upcomingEvents,
      recentJournals,
    ] = await Promise.all([
      prisma.task.findMany({
        where: {
          userId: user.id,
          OR: [
            { dueDate: { gte: todayStart, lte: todayEnd } },
            { status: { in: ["TODO", "IN_PROGRESS"] }, dueDate: null },
          ],
        },
        include: { subtasks: true },
        orderBy: [{ status: "asc" }, { priority: "desc" }],
        take: 15,
      }),
      prisma.task.findMany({
        where: { userId: user.id, updatedAt: { gte: sevenDaysAgo } },
      }),
      prisma.goal.findMany({
        where: { userId: user.id, status: { not: "ARCHIVED" } },
        include: { milestones: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.habit.findMany({
        where: { userId: user.id, isActive: true },
        include: { logs: { orderBy: { date: "desc" }, take: 90 } },
      }),
      prisma.habitLog.findMany({
        where: { userId: user.id, date: { gte: startOfDayUTC(subDays(now, 29)) }, completed: true },
      }),
      prisma.learningSession.findMany({
        where: { userId: user.id, date: { gte: startOfDayUTC(subDays(now, 29)) } },
      }),
      prisma.dSAProblem.findMany({
        where: { userId: user.id },
      }),
      prisma.healthLog.findMany({
        where: { userId: user.id, date: { gte: startOfDayUTC(subDays(now, 29)) } },
        orderBy: { date: "desc" },
      }),
      prisma.financeTransaction.findMany({
        where: { userId: user.id, date: { gte: monthStart } },
      }),
      prisma.focusSession.findMany({
        where: { userId: user.id, startedAt: { gte: sevenDaysAgo } },
      }),
      prisma.calendarEvent.findMany({
        where: { userId: user.id, startAt: { gte: todayStart } },
        orderBy: { startAt: "asc" },
        take: 6,
      }),
      prisma.journalEntry.findMany({
        where: { userId: user.id },
        orderBy: { date: "desc" },
        take: 4,
        select: { id: true, title: true, type: true, date: true },
      }),
    ]);

    const yearProgress = get2027Progress(now);

    const activeGoals = goals.filter((g) => g.status !== "COMPLETED");
    const completedGoals = goals.filter((g) => g.status === "COMPLETED");
    const avgGoalProgress =
      goals.length > 0
        ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length)
        : 0;

    // Habit today status & streaks
    const habitsWithStats = habits.map((h) => {
      const doneToday = h.logs.some(
        (l) => l.completed && startOfDayUTC(l.date).getTime() === todayStart.getTime()
      );
      const streak = calculateStreak(h.logs.filter((l) => l.completed).map((l) => l.date));
      return {
        id: h.id,
        name: h.name,
        category: h.category,
        color: h.color,
        doneToday,
        currentStreak: streak.current,
        longestStreak: streak.longest,
      };
    });
    const bestStreak = habitsWithStats.reduce((m, h) => Math.max(m, h.currentStreak), 0);
    const habitsDoneToday = habitsWithStats.filter((h) => h.doneToday).length;

    // Weekly activity chart (last 7 days)
    const weeklyActivity = Array.from({ length: 7 }).map((_, idx) => {
      const d = subDays(now, 6 - idx);
      const dayKey = startOfDayUTC(d).getTime();
      const label = format(d, "EEE");
      const tasksCompleted = allTasks7d.filter(
        (t) => t.completedAt && startOfDayUTC(t.completedAt).getTime() === dayKey
      ).length;
      const habitDone = habitLogs30d.filter(
        (l) => startOfDayUTC(l.date).getTime() === dayKey
      ).length;
      const learningMins = learningSessions30d
        .filter((s) => startOfDayUTC(s.date).getTime() === dayKey)
        .reduce((sum, s) => sum + s.minutes, 0);
      const codingMins = focusSessions7d
        .filter((s) => s.category === "CODING" && startOfDayUTC(s.startedAt).getTime() === dayKey)
        .reduce((sum, s) => sum + s.durationMins, 0);
      return {
        day: label,
        tasks: tasksCompleted,
        habits: habitDone,
        learningHours: Number((learningMins / 60).toFixed(1)),
        codingHours: Number((codingMins / 60).toFixed(1)),
      };
    });

    const totalLearningHours = Number(
      (learningSessions30d.reduce((s, x) => s + x.minutes, 0) / 60).toFixed(1)
    );
    const totalCodingHours = Number(
      (
        (learningSessions30d.filter((x) => x.isCoding).reduce((s, x) => s + x.minutes, 0) +
          focusSessions7d.filter((x) => x.category === "CODING").reduce((s, x) => s + x.durationMins, 0)) /
        60
      ).toFixed(1)
    );

    const sleepEntries = healthLogs30d.filter((h) => typeof h.sleepHours === "number" && h.sleepHours > 0);
    const avgSleep =
      sleepEntries.length > 0
        ? Number((sleepEntries.reduce((s, h) => s + (h.sleepHours ?? 0), 0) / sleepEntries.length).toFixed(1))
        : 0;

    const income = financeMonth.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
    const expenses = financeMonth.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
    const savings = financeMonth.filter((t) => t.type === "SAVINGS").reduce((s, t) => s + t.amount, 0);

    // Real calculated Life Score (only weighted over areas with actual records)
    const scoreComponents: number[] = [];
    if (tasksToday.length > 0) {
      const done = tasksToday.filter((t) => t.status === "COMPLETED").length;
      scoreComponents.push(Math.round((done / tasksToday.length) * 100));
    }
    if (habits.length > 0) {
      scoreComponents.push(Math.round((habitsDoneToday / habits.length) * 100));
    }
    if (goals.length > 0) {
      scoreComponents.push(avgGoalProgress);
    }
    if (avgSleep > 0) {
      scoreComponents.push(Math.min(100, Math.round((avgSleep / 7.5) * 100)));
    }
    const lifeScore =
      scoreComponents.length > 0
        ? Math.round(scoreComponents.reduce((a, b) => a + b, 0) / scoreComponents.length)
        : 0;

    // Goal progress by category
    const categoryTotals: Record<string, { sum: number; count: number }> = {};
    for (const g of goals) {
      if (!categoryTotals[g.category]) categoryTotals[g.category] = { sum: 0, count: 0 };
      categoryTotals[g.category].sum += g.progress;
      categoryTotals[g.category].count += 1;
    }
    const goalByCategory = Object.entries(categoryTotals).map(([category, val]) => ({
      category,
      progress: Math.round(val.sum / val.count),
    }));

    const upcomingDeadlines = [
      ...goals
        .filter((g) => g.targetDate && g.status !== "COMPLETED")
        .map((g) => ({
          id: g.id,
          title: g.title,
          type: "Goal",
          date: g.targetDate!,
        })),
      ...upcomingEvents.map((e) => ({
        id: e.id,
        title: e.title,
        type: e.type,
        date: e.startAt,
      })),
    ]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 6);

    return NextResponse.json({
      user: { name: user.name, role: user.role, currency: user.settings?.currency || "INR" },
      yearProgress,
      metrics: {
        lifeScore,
        hasData:
          goals.length > 0 ||
          tasksToday.length > 0 ||
          habits.length > 0 ||
          learningSessions30d.length > 0 ||
          healthLogs30d.length > 0 ||
          financeMonth.length > 0,
        activeGoalsCount: activeGoals.length,
        completedGoalsCount: completedGoals.length,
        avgGoalProgress,
        tasksTodayTotal: tasksToday.length,
        tasksTodayDone: tasksToday.filter((t) => t.status === "COMPLETED").length,
        habitsTotal: habits.length,
        habitsDoneToday,
        bestStreak,
        totalLearningHours,
        totalCodingHours,
        dsaSolved: dsaProblems.filter((p) => p.solved).length,
        avgSleep,
        finance: {
          income,
          expenses,
          savings,
          netCashFlow: income - expenses,
          savingsRate: income > 0 ? Math.round(((income - expenses) / income) * 100) : 0,
        },
      },
      tasksToday,
      habitsWithStats,
      weeklyActivity,
      goalByCategory,
      upcomingDeadlines,
      recentJournals,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
