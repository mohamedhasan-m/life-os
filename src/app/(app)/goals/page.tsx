"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { CheckCircle2, Circle, Plus, Target, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
} from "@/components/ui/primitives";

interface Milestone {
  id: string;
  title: string;
  completed: boolean;
}

interface Goal {
  id: string;
  title: string;
  description: string | null;
  category: string;
  level: string;
  status: string;
  priority: string;
  progress: number;
  targetDate: string | null;
  parent: { id: string; title: string; level: string } | null;
  milestones: Milestone[];
}

const CATEGORIES = ["ALL", "PERSONAL", "CAREER", "EDUCATION", "TECHNICAL", "FINANCIAL", "HEALTH", "SPIRITUAL", "RELATIONSHIPS"];
const LEVELS = ["ALL", "YEARLY", "QUARTERLY", "MONTHLY", "WEEKLY"];

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("ALL");
  const [level, setLevel] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "TECHNICAL",
    level: "YEARLY",
    priority: "HIGH",
    targetDate: "2027-12-31",
    parentId: "",
  });

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/goals?category=${category}&level=${level}`);
    if (res.ok) {
      const json = await res.json();
      setGoals(json.goals || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, level]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, parentId: form.parentId || null }),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm({
        title: "",
        description: "",
        category: "TECHNICAL",
        level: "YEARLY",
        priority: "HIGH",
        targetDate: "2027-12-31",
        parentId: "",
      });
      load();
    }
  }

  async function addMilestone(goalId: string) {
    const title = (milestoneInputs[goalId] || "").trim();
    if (!title) return;
    await fetch(`/api/goals/${goalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addMilestone: title }),
    });
    setMilestoneInputs((p) => ({ ...p, [goalId]: "" }));
    load();
  }

  async function toggleMilestone(goalId: string, milestoneId: string) {
    await fetch(`/api/goals/${goalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleMilestoneId: milestoneId }),
    });
    load();
  }

  async function updateProgress(goalId: string, progress: number) {
    await fetch(`/api/goals/${goalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        progress,
        status: progress === 100 ? "COMPLETED" : progress > 0 ? "IN_PROGRESS" : "NOT_STARTED",
      }),
    });
    load();
  }

  async function deleteGoal(id: string) {
    await fetch(`/api/goals/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goals Hierarchy"
        subtitle="Yearly Goal → Quarterly Milestone → Monthly Target → Weekly Action."
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> New Goal
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {LEVELS.map((l) => (
          <Button key={l} size="sm" variant={level === l ? "primary" : "outline"} onClick={() => setLevel(l)}>
            {l}
          </Button>
        ))}
        <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-44 h-8 text-xs">
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No goals set yet"
          description="Create your 2027 yearly goals and break them down into quarterly milestones."
          action={<Button onClick={() => setModalOpen(true)}>Create First Goal</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {goals.map((g) => (
            <Card key={g.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="indigo">{g.level}</Badge>
                    <Badge tone="violet">{g.category}</Badge>
                    <Badge tone={g.status === "COMPLETED" ? "emerald" : "slate"}>{g.status}</Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 pt-1">{g.title}</h3>
                  {g.parent && (
                    <p className="text-[11px] text-slate-500">
                      Aligned with {g.parent.level}: {g.parent.title}
                    </p>
                  )}
                  {g.description && <p className="text-xs text-slate-500">{g.description}</p>}
                </div>
                <button
                  onClick={() => deleteGoal(g.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    {g.targetDate ? `Target: ${format(new Date(g.targetDate), "MMM d, yyyy")}` : "No target date"}
                  </span>
                  <span className="font-semibold text-indigo-600">{g.progress}%</span>
                </div>
                <ProgressBar value={g.progress} color={g.progress === 100 ? "bg-emerald-500" : "bg-indigo-600"} />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={g.progress}
                  onChange={(e) => updateProgress(g.id, Number(e.target.value))}
                  className="w-full h-1.5 accent-indigo-600"
                />
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Milestones</p>
                {g.milestones.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => toggleMilestone(g.id, m.id)}
                    className="flex items-center gap-2 text-xs text-slate-700 hover:text-slate-900 w-full text-left"
                  >
                    {m.completed ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                    )}
                    <span className={m.completed ? "line-through text-slate-400" : ""}>{m.title}</span>
                  </button>
                ))}
                <div className="flex gap-2 pt-1">
                  <Input
                    placeholder="Add milestone..."
                    value={milestoneInputs[g.id] || ""}
                    onChange={(e) => setMilestoneInputs((p) => ({ ...p, [g.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && addMilestone(g.id)}
                    className="h-8 text-xs"
                  />
                  <Button size="sm" variant="outline" onClick={() => addMilestone(g.id)}>
                    Add
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Goal">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Level</label>
              <Select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                {["YEARLY", "QUARTERLY", "MONTHLY", "WEEKLY"].map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.filter((c) => c !== "ALL").map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Date</label>
              <Input type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
            </div>
          </div>
          {goals.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Parent Goal (optional)</label>
              <Select value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
                <option value="">None (top-level)</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    [{g.level}] {g.title}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Goal</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
