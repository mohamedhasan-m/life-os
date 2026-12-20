"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Droplets, Dumbbell, HeartPulse, Moon, Plus, Trash2 } from "lucide-react";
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
  Modal,
  PageHeader,
  StatCard,
} from "@/components/ui/primitives";

interface HealthLog {
  id: string;
  date: string;
  sleepHours: number | null;
  bedtime: string | null;
  wakeUpTime: string | null;
  workoutType: string | null;
  workoutMinutes: number;
  steps: number;
  waterLiters: number;
  energyLevel: number | null;
  mood: string | null;
  isRestDay: boolean;
}

export default function HealthPage() {
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    sleepHours: "7.5",
    bedtime: "23:00",
    wakeUpTime: "06:30",
    workoutType: "Walking / Gym",
    workoutMinutes: "45",
    steps: "7000",
    waterLiters: "2.5",
    energyLevel: "7",
    mood: "Calm",
    isRestDay: false,
  });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/health");
    if (res.ok) {
      const json = await res.json();
      setLogs(json.logs || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/health", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        sleepHours: Number(form.sleepHours),
        workoutMinutes: Number(form.workoutMinutes),
        steps: Number(form.steps),
        waterLiters: Number(form.waterLiters),
        energyLevel: Number(form.energyLevel),
      }),
    });
    setOpen(false);
    load();
  }

  async function del(id: string) {
    await fetch(`/api/health?id=${id}`, { method: "DELETE" });
    load();
  }

  const sleepLogs = logs.filter((l) => l.sleepHours && l.sleepHours > 0);
  const avgSleep = sleepLogs.length ? (sleepLogs.reduce((s, l) => s + (l.sleepHours || 0), 0) / sleepLogs.length).toFixed(1) : "—";
  const avgWater = logs.length ? (logs.reduce((s, l) => s + l.waterLiters, 0) / logs.length).toFixed(1) : "—";
  const activeDays = logs.filter((l) => l.workoutMinutes > 0).length;

  const chartData = [...logs].reverse().slice(-14).map((l) => ({
    day: format(new Date(l.date), "MMM d"),
    sleep: l.sleepHours || 0,
    energy: l.energyLevel || 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Health & Fitness"
        subtitle="Track sleep, workouts, hydration, steps, energy, and mood."
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Log Today</Button>}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Avg Sleep" value={avgSleep === "—" ? "—" : `${avgSleep}h`} icon={<Moon className="h-4 w-4" />} accent="indigo" />
        <StatCard label="Active Days" value={activeDays} sublabel={`Out of ${logs.length} logged`} icon={<Dumbbell className="h-4 w-4" />} accent="emerald" />
        <StatCard label="Avg Water" value={avgWater === "—" ? "—" : `${avgWater}L`} icon={<Droplets className="h-4 w-4" />} accent="blue" />
        <StatCard label="Logs Recorded" value={logs.length} icon={<HeartPulse className="h-4 w-4" />} accent="rose" />
      </div>

      {chartData.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Sleep & Energy Trend (Last 14 Logs)</CardTitle></CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Line type="monotone" dataKey="sleep" name="Sleep (hrs)" stroke="#6366f1" strokeWidth={2} />
                <Line type="monotone" dataKey="energy" name="Energy (1-10)" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : logs.length === 0 ? (
        <EmptyState icon={<HeartPulse className="h-5 w-5" />} title="No health logs yet" description="Log your sleep, exercise, water intake, and energy level to spot patterns." action={<Button onClick={() => setOpen(true)}>Add First Log</Button>} />
      ) : (
        <div className="space-y-2.5">
          {logs.map((l) => (
            <Card key={l.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{format(new Date(l.date), "EEE, MMM d, yyyy")}</span>
                  {l.mood && <Badge tone="indigo">{l.mood}</Badge>}
                  {l.isRestDay && <Badge tone="slate">Rest Day</Badge>}
                </div>
                <p className="text-xs text-slate-500">
                  Sleep: {l.sleepHours ?? "—"}h · Workout: {l.workoutMinutes}m {l.workoutType ? `(${l.workoutType})` : ""} · Water: {l.waterLiters}L · Steps: {l.steps} · Energy: {l.energyLevel ?? "—"}/10
                </p>
              </div>
              <button onClick={() => del(l.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Log Health & Wellbeing">
        <form onSubmit={handleSave} className="space-y-3">
          <Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500">Sleep (hrs)</label>
              <Input type="number" step="0.5" value={form.sleepHours} onChange={(e) => setForm({ ...form, sleepHours: e.target.value })} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500">Bedtime</label>
              <Input type="time" value={form.bedtime} onChange={(e) => setForm({ ...form, bedtime: e.target.value })} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500">Wake Up</label>
              <Input type="time" value={form.wakeUpTime} onChange={(e) => setForm({ ...form, wakeUpTime: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Workout Type" value={form.workoutType} onChange={(e) => setForm({ ...form, workoutType: e.target.value })} />
            <Input type="number" placeholder="Minutes" value={form.workoutMinutes} onChange={(e) => setForm({ ...form, workoutMinutes: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500">Water (L)</label>
              <Input type="number" step="0.1" value={form.waterLiters} onChange={(e) => setForm({ ...form, waterLiters: e.target.value })} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500">Steps</label>
              <Input type="number" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500">Energy (1-10)</label>
              <Input type="number" min={1} max={10} value={form.energyLevel} onChange={(e) => setForm({ ...form, energyLevel: e.target.value })} />
            </div>
          </div>
          <Input placeholder="Mood (e.g. Focused, Energized, Calm)" value={form.mood} onChange={(e) => setForm({ ...form, mood: e.target.value })} />
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={form.isRestDay} onChange={(e) => setForm({ ...form, isRestDay: e.target.checked })} className="accent-indigo-600" />
            Rest day
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Log</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
