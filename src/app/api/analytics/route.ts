import { NextResponse } from "next/server";
import { subDays, format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { handleApiError, startOfDayUTC } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "weekly"; // daily | weekly | monthly | quarterly | annual
    const now = new Date();
    const daysMap: Record<string, number> = {
      daily: 1,
      weekly: 7,
      monthly: 30,
      quarterly: 90,
      annual: 365,
    };
    const days = daysMap[range] ?? 7;
    const since = startOfDayUTC(subDays(now, Math.max(0, days - 1)));

    const [
      tasks,
      habitLogs,
      habitsCount,
      goals,
      learningSessions,
      dsaProblems,
      healthLogs,
      transactions,
      focusSessions,
    ] = await Promise.all([
      prisma.task.findMany({ where: { userId: user.id, createdAt: { gte: since } } }),
      prisma.habitLog.findMany({ where: { userId: user.id, date: { gte: since }, completed: true } }),
      prisma.habit.count({ where: { userId: user.id, isActive: true } }),
      prisma.goal.findMany({ where: { userId: user.id } }),
      prisma.learningSession.findMany({ where: { userId: user.id, date: { gte: since } } }),
      prisma.dSAProblem.findMany({ where: { userId: user.id, solvedDate: { gte: since } } }),
      prisma.healthLog.findMany({ where: { userId: user.id, date: { gte: since } }, orderBy: { date: "asc" } }),
      prisma.financeTransaction.findMany({ where: { userId: user.id, date: { gte: since } } }),
      prisma.focusSession.findMany({ where: { userId: user.id, startedAt: { gte: since } } }),
    ]);

    const buckets = days <= 14 ? days : Math.min(12, Math.ceil(days / (days === 30 ? 3 : days === 90 ? 10 : 30)));
    const bucketSize = Math.max(1, Math.ceil(days / buckets));

    const trendSeries = Array.from({ length: buckets }).map((_, i) => {
      const bucketEnd = subDays(now, Math.max(0, days - 1 - (i + 1) * bucketSize + 1));
      const bucketStart = subDays(now, Math.min(days - 1, days - 1 - i * bucketSize));
      const startMs = startOfDayUTC(bucketStart).getTime();
      const endMs = startOfDayUTC(bucketEnd).getTime() + 86399999;

      const label =
        days <= 7 ? format(bucketEnd, "EEE") : days <= 90 ? format(bucketEnd, "MMM d") : format(bucketEnd, "MMM");

      const completedTasks = tasks.filter((t) => {
        const ts = (t.completedAt || t.updatedAt).getTime();
        return t.status === "COMPLETED" && ts >= startMs && ts <= endMs;
      }).length;
      const habitChecks = habitLogs.filter((l) => {
        const ts = l.date.getTime();
        return ts >= startMs && ts <= endMs;
      }).length;
      const learningHrs =
        learningSessions
          .filter((s) => s.date.getTime() >= startMs && s.date.getTime() <= endMs)
          .reduce((a, b) => a + b.minutes, 0) / 60;
      const codingHrs =
        focusSessions
          .filter((s) => s.category === "CODING" && s.startedAt.getTime() >= startMs && s.startedAt.getTime() <= endMs)
          .reduce((a, b) => a + b.durationMins, 0) / 60;
      const dsaCount = dsaProblems.filter(
        (p) => p.solvedDate.getTime() >= startMs && p.solvedDate.getTime() <= endMs
      ).length;

      return {
        label,
        tasks: completedTasks,
        habits: habitChecks,
        learningHours: Number(learningHrs.toFixed(1)),
        codingHours: Number(codingHrs.toFixed(1)),
        dsa: dsaCount,
      };
    });

    const timeByCatMap: Record<string, number> = {};
    for (const s of focusSessions) {
      timeByCatMap[s.category] = (timeByCatMap[s.category] || 0) + s.durationMins;
    }
    const timeAllocation = Object.entries(timeByCatMap).map(([category, minutes]) => ({
      category,
      hours: Number((minutes / 60).toFixed(1)),
    }));

    const income = transactions.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
    const expenses = transactions.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
    const savings = transactions.filter((t) => t.type === "SAVINGS").reduce((s, t) => s + t.amount, 0);

    const sleepSeries = healthLogs
      .filter((h) => h.sleepHours !== null)
      .map((h) => ({ date: format(h.date, "MMM d"), hours: h.sleepHours, workoutMins: h.workoutMinutes }));

    const summary = {
      range,
      tasksCreated: tasks.length,
      tasksCompleted: tasks.filter((t) => t.status === "COMPLETED").length,
      habitConsistency:
        habitsCount > 0 ? Math.min(100, Math.round((habitLogs.length / (habitsCount * days)) * 100)) : 0,
      avgGoalProgress:
        goals.length > 0 ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length) : 0,
      learningHours: Number((learningSessions.reduce((s, x) => s + x.minutes, 0) / 60).toFixed(1)),
      codingHours: Number(
        (focusSessions.filter((s) => s.category === "CODING").reduce((s, x) => s + x.durationMins, 0) / 60).toFixed(1)
      ),
      dsaSolved: dsaProblems.filter((p) => p.solved).length,
      avgSleep:
        sleepSeries.length > 0
          ? Number((sleepSeries.reduce((s, x) => s + (x.hours || 0), 0) / sleepSeries.length).toFixed(1))
          : 0,
      totalWorkoutMins: healthLogs.reduce((s, h) => s + h.workoutMinutes, 0),
      income,
      expenses,
      savings,
      netCashFlow: income - expenses,
    };

    return NextResponse.json({ summary, trendSeries, timeAllocation, sleepSeries });
  } catch (err) {
    return handleApiError(err);
  }
}
