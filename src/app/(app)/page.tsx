"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  CheckCircle2,
  Circle,
  Target,
  Flame,
  Code2,
  GraduationCap,
  Moon,
  Wallet,
  Plus,
  Calendar,
  ArrowUpRight,
  Activity,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  LoadingSpinner,
  ProgressBar,
  StatCard,
} from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

interface DashboardData {
  user: { name: string; role: string; currency: string };
  yearProgress: {
    elapsed: number;
    remaining: number;
    percent: number;
    daysUntilStart: number;
    isStarted: boolean;
  };
  metrics: {
    lifeScore: number;
    hasData: boolean;
    activeGoalsCount: number;
    completedGoalsCount: number;
    avgGoalProgress: number;
    tasksTodayTotal: number;
    tasksTodayDone: number;
    habitsTotal: number;
    habitsDoneToday: number;
    bestStreak: number;
    totalLearningHours: number;
    totalCodingHours: number;
    dsaSolved: number;
    avgSleep: number;
    finance: {
      income: number;
      expenses: number;
      savings: number;
      netCashFlow: number;
      savingsRate: number;
    };
  };
  tasksToday: Array<{ id: string; title: string; priority: string; status: string; category: string }>;
  habitsWithStats: Array<{
    id: string;
    name: string;
    color: string;
    doneToday: boolean;
    currentStreak: number;
  }>;
  weeklyActivity: Array<{
    day: string;
    tasks: number;
    habits: number;
    learningHours: number;
    codingHours: number;
  }>;
  goalByCategory: Array<{ category: string; progress: number }>;
  upcomingDeadlines: Array<{ id: string; title: string; type: string; date: string }>;
  recentJournals: Array<{ id: string; title: string; type: string; date: string }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [now, setNow] = useState(new Date());

  async function load() {
    try {
      const res = await fetch("/api/dashboard");
      if (!res.ok) throw new Error("Failed to load dashboard");
      const json = await res.json();
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  async function toggleTask(id: string, currentStatus: string) {
    const status = currentStatus === "COMPLETED" ? "TODO" : "COMPLETED";
    await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  async function toggleHabit(id: string) {
    await fetch(`/api/habits/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: new Date().toISOString() }),
    });
    load();
  }

  if (loading) return <LoadingSpinner label="Loading your 2027 Life OS..." />;
  if (error || !data) {
    return (
      <EmptyState
        icon={<Activity className="h-5 w-5" />}
        title="Unable to load dashboard"
        description={error || "Please check your PostgreSQL database connection."}
        action={<Button onClick={load}>Retry</Button>}
      />
    );
  }

  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const { user, yearProgress, metrics } = data;

  return (
    <div className="space-y-6">
      {/* Top Greeting & 2027 Year Progress */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {greeting}, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {format(now, "EEEE, MMMM d, yyyy · h:mm a")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/planner">
            <Button variant="primary" size="sm">
              <Plus className="h-3.5 w-3.5" /> New Task
            </Button>
          </Link>
          <Link href="/goals">
            <Button variant="outline" size="sm">
              <Target className="h-3.5 w-3.5" /> Add Goal
            </Button>
          </Link>
          <Link href="/time">
            <Button variant="secondary" size="sm">
              <Code2 className="h-3.5 w-3.5" /> Start Focus
            </Button>
          </Link>
        </div>
      </div>

      {/* 2027 Progress Banner */}
      <Card className="p-5 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/60 border-indigo-100">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1 flex-1">
            <div className="flex items-center gap-2">
              <Badge tone="indigo">2027 Progress</Badge>
              <span className="text-xs font-medium text-slate-600">
                {yearProgress.isStarted
                  ? `Day ${yearProgress.elapsed} of 365 · ${yearProgress.remaining} days remaining`
                  : `${yearProgress.daysUntilStart} days until 2027 begins`}
              </span>
            </div>
            <div className="pt-2 max-w-xl">
              <ProgressBar value={yearProgress.percent} color="bg-indigo-600" />
            </div>
          </div>
          <div className="flex items-center gap-6 shrink-0">
            <div className="text-right">
              <p className="text-xs font-medium text-slate-500">Overall Life Score</p>
              <p className="text-3xl font-semibold tracking-tight text-indigo-600">
                {metrics.hasData ? `${metrics.lifeScore}` : "—"}
                {metrics.hasData && <span className="text-sm text-slate-400 font-normal">/100</span>}
              </p>
            </div>
            <div className="h-10 w-px bg-slate-200 hidden sm:block" />
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-slate-500">Year Elapsed</p>
              <p className="text-2xl font-semibold tracking-tight text-slate-900">
                {yearProgress.percent}%
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Today's Tasks"
          value={`${metrics.tasksTodayDone}/${metrics.tasksTodayTotal}`}
          sublabel="Completed today"
          icon={<CheckCircle2 className="h-4 w-4" />}
          accent="indigo"
        />
        <StatCard
          label="Habits & Streak"
          value={`${metrics.habitsDoneToday}/${metrics.habitsTotal}`}
          sublabel={`Best streak: ${metrics.bestStreak}d`}
          icon={<Flame className="h-4 w-4" />}
          accent="amber"
        />
        <StatCard
          label="Goals Progress"
          value={`${metrics.avgGoalProgress}%`}
          sublabel={`${metrics.activeGoalsCount} active · ${metrics.completedGoalsCount} done`}
          icon={<Target className="h-4 w-4" />}
          accent="violet"
        />
        <StatCard
          label="DSA Solved"
          value={metrics.dsaSolved}
          sublabel={`${metrics.totalCodingHours}h coding logged`}
          icon={<Code2 className="h-4 w-4" />}
          accent="blue"
        />
        <StatCard
          label="Learning Hours"
          value={`${metrics.totalLearningHours}h`}
          sublabel="Last 30 days"
          icon={<GraduationCap className="h-4 w-4" />}
          accent="indigo"
        />
        <StatCard
          label="Average Sleep"
          value={metrics.avgSleep > 0 ? `${metrics.avgSleep}h` : "—"}
          sublabel="Last 30 days"
          icon={<Moon className="h-4 w-4" />}
          accent="emerald"
        />
        <StatCard
          label="Monthly Income"
          value={formatCurrency(metrics.finance.income, user.currency)}
          sublabel={`Expenses: ${formatCurrency(metrics.finance.expenses, user.currency)}`}
          icon={<Wallet className="h-4 w-4" />}
          accent="emerald"
        />
        <StatCard
          label="Net Cash Flow"
          value={formatCurrency(metrics.finance.netCashFlow, user.currency)}
          sublabel={`Savings rate: ${metrics.finance.savingsRate}%`}
          icon={<ArrowUpRight className="h-4 w-4" />}
          accent={metrics.finance.netCashFlow >= 0 ? "emerald" : "rose"}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Weekly Activity (Tasks & Habits)</CardTitle>
            <Badge tone="slate">Last 7 days</Badge>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weeklyActivity}>
                <defs>
                  <linearGradient id="indigoFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="skyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Area type="monotone" dataKey="tasks" name="Tasks Done" stroke="#6366f1" fill="url(#indigoFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="habits" name="Habit Checks" stroke="#0ea5e9" fill="url(#skyFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Goal Progress by Category</CardTitle>
            <Link href="/goals" className="text-xs font-medium text-indigo-600 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="h-64">
            {data.goalByCategory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Add goals to visualize category progress.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.goalByCategory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="category" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                  <Bar dataKey="progress" name="Avg %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Today's Actionable Lists */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Tasks */}
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Tasks</CardTitle>
            <Link href="/planner" className="text-xs font-medium text-indigo-600 hover:underline">
              Open Planner
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.tasksToday.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No tasks scheduled yet. Add one in Daily Planner.
              </p>
            ) : (
              data.tasksToday.slice(0, 6).map((t) => (
                <button
                  key={t.id}
                  onClick={() => toggleTask(t.id, t.status)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-slate-100 px-3 py-2 text-left transition-colors hover:bg-slate-50"
                >
                  {t.status === "COMPLETED" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                  )}
                  <span
                    className={`flex-1 truncate text-xs font-medium ${
                      t.status === "COMPLETED" ? "line-through text-slate-400" : "text-slate-800"
                    }`}
                  >
                    {t.title}
                  </span>
                  <Badge tone={t.priority === "CRITICAL" || t.priority === "HIGH" ? "rose" : "slate"}>
                    {t.priority}
                  </Badge>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Habits */}
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Habits</CardTitle>
            <Link href="/habits" className="text-xs font-medium text-indigo-600 hover:underline">
              Manage
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.habitsWithStats.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No habits created yet. Build consistency in Habits.
              </p>
            ) : (
              data.habitsWithStats.slice(0, 6).map((h) => (
                <button
                  key={h.id}
                  onClick={() => toggleHabit(h.id)}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-slate-100 px-3 py-2 text-left transition-colors hover:bg-slate-50"
                >
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: h.doneToday ? h.color : "#e2e8f0" }}
                  />
                  <span
                    className={`flex-1 truncate text-xs font-medium ${
                      h.doneToday ? "text-slate-900" : "text-slate-600"
                    }`}
                  >
                    {h.name}
                  </span>
                  <span className="text-[11px] text-amber-600 font-medium">
                    {h.currentStreak}d
                  </span>
                </button>
              ))
            )}
          </CardContent>
        </Card>

        {/* Upcoming Deadlines */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Deadlines</CardTitle>
            <Link href="/calendar" className="text-xs font-medium text-indigo-600 hover:underline">
              Calendar
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.upcomingDeadlines.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No upcoming deadlines found.
              </p>
            ) : (
              data.upcomingDeadlines.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-100 px-3 py-2"
                >
                  <Calendar className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800">{d.title}</p>
                    <p className="text-[10px] text-slate-400">{format(new Date(d.date), "MMM d, yyyy")}</p>
                  </div>
                  <Badge tone="indigo">{d.type}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
