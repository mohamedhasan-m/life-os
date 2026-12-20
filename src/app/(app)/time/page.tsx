"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Pause, Play, RotateCcw, Save, Timer, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  LoadingSpinner,
  PageHeader,
  Select,
} from "@/components/ui/primitives";

interface FocusSession {
  id: string;
  title: string;
  category: string;
  durationMins: number;
  distractions: number;
  screenMins: number;
  mode: string;
  startedAt: string;
}

const CATEGORIES = ["CODING", "STUDYING", "WORK", "HEALTH", "PERSONAL", "ENTERTAINMENT", "SPIRITUAL"];

export default function TimePage() {
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [loading, setLoading] = useState(true);

  const [presetMins, setPresetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [title, setTitle] = useState("Deep Work Session");
  const [category, setCategory] = useState("CODING");
  const [distractions, setDistractions] = useState("0");

  async function load() {
    setLoading(true);
    const res = await fetch("/api/time");
    if (res.ok) {
      const json = await res.json();
      setSessions(json.sessions || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  function applyPreset(mins: number) {
    setRunning(false);
    setPresetMins(mins);
    setSecondsLeft(mins * 60);
  }

  async function saveSession() {
    const elapsedMins = Math.max(1, Math.round((presetMins * 60 - secondsLeft) / 60) || presetMins);
    await fetch("/api/time", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title.trim() || "Focus Session",
        category,
        durationMins: elapsedMins,
        distractions: Number(distractions) || 0,
        mode: presetMins === 25 ? "POMODORO" : "DEEP_WORK",
      }),
    });
    setRunning(false);
    setSecondsLeft(presetMins * 60);
    setDistractions("0");
    load();
  }

  async function del(id: string) {
    await fetch(`/api/time?id=${id}`, { method: "DELETE" });
    load();
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const catTotals: Record<string, number> = {};
  for (const s of sessions) {
    catTotals[s.category] = (catTotals[s.category] || 0) + s.durationMins;
  }
  const chartData = Object.entries(catTotals).map(([category, mins]) => ({
    category,
    hours: Number((mins / 60).toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Time Management & Focus"
        subtitle="Pomodoro timer, deep work sessions, distraction logging, and time allocation."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6 flex flex-col items-center text-center space-y-5">
          <div className="flex gap-2">
            {[25, 50, 90].map((m) => (
              <Button key={m} size="sm" variant={presetMins === m ? "primary" : "outline"} onClick={() => applyPreset(m)}>
                {m}m
              </Button>
            ))}
          </div>
          <div className="text-6xl font-semibold tracking-tight tabular-nums text-slate-900">
            {mm}:{ss}
          </div>
          <div className="w-full max-w-sm space-y-2.5">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are you focusing on?" />
            <div className="grid grid-cols-2 gap-2">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
              <Input type="number" min={0} value={distractions} onChange={(e) => setDistractions(e.target.value)} placeholder="Distractions" />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setRunning((r) => !r)}>
              {running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Start</>}
            </Button>
            <Button variant="outline" onClick={() => applyPreset(presetMins)}>
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
            <Button variant="secondary" onClick={saveSession}>
              <Save className="h-4 w-4" /> Save Log
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader><CardTitle>Time Allocation (Hours)</CardTitle></CardHeader>
          <CardContent className="h-72">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Save focus sessions to view category allocation.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="category" tick={{ fontSize: 10, fill: "#64748b" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip />
                  <Bar dataKey="hours" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold text-slate-900">Session History</h2>
        {loading ? (
          <LoadingSpinner />
        ) : sessions.length === 0 ? (
          <EmptyState icon={<Timer className="h-5 w-5" />} title="No focus sessions recorded" description="Use the timer above and click Save Log to track your deep work." />
        ) : (
          sessions.map((s) => (
            <Card key={s.id} className="p-3.5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-900">{s.title}</span>
                  <Badge tone="indigo">{s.category}</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {format(new Date(s.startedAt), "MMM d, h:mm a")} · {s.durationMins} mins · {s.distractions} distractions
                </p>
              </div>
              <button onClick={() => del(s.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
