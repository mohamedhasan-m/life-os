"use client";

import React, { useEffect, useState } from "react";
import { subDays, format } from "date-fns";
import { Flame, Plus, Repeat, Trash2, Check } from "lucide-react";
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
  Select,
} from "@/components/ui/primitives";

interface Habit {
  id: string;
  name: string;
  category: string;
  color: string;
  frequency: string;
  doneToday: boolean;
  currentStreak: number;
  longestStreak: number;
  completedLast30: number;
  missedLast30: number;
  completionRate: number;
  completedDateKeys: string[];
}

const COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

export default function HabitsPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "Health",
    color: "#6366f1",
    frequency: "DAILY",
    targetPerWeek: "7",
  });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/habits");
    if (res.ok) {
      const json = await res.json();
      setHabits(json.habits || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/habits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, targetPerWeek: Number(form.targetPerWeek) }),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm({ name: "", category: "Health", color: "#6366f1", frequency: "DAILY", targetPerWeek: "7" });
      load();
    }
  }

  async function toggleCheckIn(id: string, dateStr?: string) {
    await fetch(`/api/habits/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: dateStr || new Date().toISOString() }),
    });
    load();
  }

  async function deleteHabit(id: string) {
    await fetch(`/api/habits/${id}`, { method: "DELETE" });
    load();
  }

  const last30Days = Array.from({ length: 30 }).map((_, i) => subDays(new Date(), 29 - i));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Habit Tracker"
        subtitle="Daily check-ins, streaks, completion rates, and 30-day consistency heatmap."
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Habit
          </Button>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : habits.length === 0 ? (
        <EmptyState
          icon={<Repeat className="h-5 w-5" />}
          title="No habits tracked yet"
          description="Create daily habits to build consistency and visualize your 30-day heatmap."
          action={<Button onClick={() => setModalOpen(true)}>Add First Habit</Button>}
        />
      ) : (
        <div className="space-y-4">
          {habits.map((h) => (
            <Card key={h.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleCheckIn(h.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border transition-colors"
                    style={{
                      backgroundColor: h.doneToday ? h.color : "#ffffff",
                      borderColor: h.doneToday ? h.color : "#e2e8f0",
                      color: h.doneToday ? "#ffffff" : "#94a3b8",
                    }}
                    title="Toggle today"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <div>
                    <CardTitle>{h.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge tone="slate">{h.category}</Badge>
                      <span className="text-[11px] text-slate-400">{h.frequency}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-4 text-xs">
                    <span className="flex items-center gap-1 font-semibold text-amber-600">
                      <Flame className="h-3.5 w-3.5" /> {h.currentStreak}d streak
                    </span>
                    <span className="text-slate-500">Best: {h.longestStreak}d</span>
                    <span className="font-semibold text-indigo-600">{h.completionRate}%</span>
                  </div>
                  <button
                    onClick={() => deleteHabit(h.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {last30Days.map((d) => {
                    const key = format(d, "yyyy-MM-dd");
                    const done = h.completedDateKeys.includes(key);
                    return (
                      <button
                        key={key}
                        onClick={() => toggleCheckIn(h.id, key)}
                        title={`${format(d, "MMM d")}: ${done ? "Completed" : "Missed"}`}
                        className="h-6 w-6 rounded-md border text-[9px] font-medium transition-transform hover:scale-105"
                        style={{
                          backgroundColor: done ? h.color : "#f1f5f9",
                          borderColor: done ? h.color : "#e2e8f0",
                          color: done ? "#fff" : "#94a3b8",
                        }}
                      >
                        {format(d, "d")}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  Last 30 days: {h.completedLast30} completed · {h.missedLast30} missed (click any day to toggle)
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Habit">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Habit Name</label>
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Solve 2 DSA Problems" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {["Health", "Coding", "Learning", "Spiritual", "Mindset", "Productivity"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Frequency</label>
              <Select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                {["DAILY", "WEEKDAYS", "WEEKENDS", "WEEKLY"].map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Color</label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className={`h-7 w-7 rounded-full border-2 ${form.color === c ? "border-slate-900 scale-110" : "border-transparent"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Habit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
