"use client";

import React, { useEffect, useState } from "react";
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
import { BarChart3, Printer } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LoadingSpinner,
  PageHeader,
  StatCard,
} from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

interface AnalyticsData {
  summary: {
    range: string;
    tasksCreated: number;
    tasksCompleted: number;
    habitConsistency: number;
    avgGoalProgress: number;
    learningHours: number;
    codingHours: number;
    dsaSolved: number;
    avgSleep: number;
    totalWorkoutMins: number;
    income: number;
    expenses: number;
    savings: number;
    netCashFlow: number;
  };
  trendSeries: Array<{
    label: string;
    tasks: number;
    habits: number;
    learningHours: number;
    codingHours: number;
    dsa: number;
  }>;
  timeAllocation: Array<{ category: string; hours: number }>;
  sleepSeries: Array<{ date: string; hours: number | null; workoutMins: number }>;
}

const RANGES = ["daily", "weekly", "monthly", "quarterly", "annual"];

export default function AnalyticsPage() {
  const [range, setRange] = useState("weekly");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/analytics?range=${range}`)
      .then((r) => r.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      });
  }, [range]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics & Reports"
        subtitle="Dynamically calculated insights across every module. Zero fabricated metrics."
        action={
          <Button variant="outline" className="no-print" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print Report
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2 no-print">
        {RANGES.map((r) => (
          <Button key={r} size="sm" variant={range === r ? "primary" : "outline"} onClick={() => setRange(r)}>
            {r.charAt(0).toUpperCase() + r.slice(1)}
          </Button>
        ))}
      </div>

      {loading || !data ? (
        <LoadingSpinner />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard label="Tasks Completed" value={data.summary.tasksCompleted} sublabel={`of ${data.summary.tasksCreated} created`} icon={<BarChart3 className="h-4 w-4" />} accent="indigo" />
            <StatCard label="Habit Consistency" value={`${data.summary.habitConsistency}%`} icon={<BarChart3 className="h-4 w-4" />} accent="amber" />
            <StatCard label="Learning + Coding" value={`${(data.summary.learningHours + data.summary.codingHours).toFixed(1)}h`} sublabel={`${data.summary.dsaSolved} DSA solved`} icon={<BarChart3 className="h-4 w-4" />} accent="blue" />
            <StatCard label="Net Cash Flow" value={formatCurrency(data.summary.netCashFlow)} sublabel={`Avg sleep: ${data.summary.avgSleep || "—"}h`} icon={<BarChart3 className="h-4 w-4" />} accent="emerald" />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Productivity & Habits Trend</CardTitle></CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.trendSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="tasks" name="Tasks" stroke="#6366f1" fill="#e0e7ff" strokeWidth={2} />
                    <Area type="monotone" dataKey="habits" name="Habits" stroke="#0ea5e9" fill="#e0f2fe" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Learning & Coding Hours</CardTitle></CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.trendSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip />
                    <Bar dataKey="learningHours" name="Learning (h)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="codingHours" name="Coding (h)" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
