"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Clock,
  ListTodo,
  Sparkles,
} from "lucide-react";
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
  ProgressBar,
  Select,
  Textarea,
} from "@/components/ui/primitives";

interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  category: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "TODO" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  dueDate: string | null;
  estimatedMinutes: number;
  actualMinutes: number;
  isRecurring: boolean;
  subtasks: Subtask[];
}

export default function PlannerPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Personal",
    priority: "MEDIUM",
    dueDate: format(new Date(), "yyyy-MM-dd"),
    estimatedMinutes: "30",
    isRecurring: false,
  });

  const [review, setReview] = useState({
    biggestAchievement: "",
    whatWentWrong: "",
    whatILearned: "",
    tomorrowPriorities: "",
    rating: "7",
  });
  const [reviewSaved, setReviewSaved] = useState(false);
  const [newSubtask, setNewSubtask] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true);
    const [tRes, rRes] = await Promise.all([
      fetch(`/api/tasks?status=${filterStatus}`),
      fetch(`/api/reviews?date=${selectedDate}`),
    ]);
    if (tRes.ok) {
      const json = await tRes.json();
      setTasks(json.tasks || []);
    }
    if (rRes.ok) {
      const json = await rRes.json();
      if (json.review) {
        setReview({
          biggestAchievement: json.review.biggestAchievement || "",
          whatWentWrong: json.review.whatWentWrong || "",
          whatILearned: json.review.whatILearned || "",
          tomorrowPriorities: json.review.tomorrowPriorities || "",
          rating: String(json.review.rating || 7),
        });
      } else {
        setReview({
          biggestAchievement: "",
          whatWentWrong: "",
          whatILearned: "",
          tomorrowPriorities: "",
          rating: "7",
        });
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterStatus, selectedDate]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        estimatedMinutes: Number(form.estimatedMinutes),
      }),
    });
    if (res.ok) {
      setModalOpen(false);
      setForm({
        title: "",
        description: "",
        category: "Personal",
        priority: "MEDIUM",
        dueDate: selectedDate,
        estimatedMinutes: "30",
        isRecurring: false,
      });
      load();
    }
  }

  async function toggleTask(task: Task) {
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: task.status === "COMPLETED" ? "TODO" : "COMPLETED" }),
    });
    load();
  }

  async function deleteTask(id: string) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    load();
  }

  async function addSubtask(taskId: string) {
    const title = (newSubtask[taskId] || "").trim();
    if (!title) return;
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addSubtask: title }),
    });
    setNewSubtask((p) => ({ ...p, [taskId]: "" }));
    load();
  }

  async function toggleSubtask(taskId: string, subtaskId: string) {
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleSubtaskId: subtaskId }),
    });
    load();
  }

  async function saveReview(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: selectedDate, ...review, rating: Number(review.rating) }),
    });
    if (res.ok) {
      setReviewSaved(true);
      setTimeout(() => setReviewSaved(false), 2000);
    }
  }

  const completed = tasks.filter((t) => t.status === "COMPLETED").length;
  const pct = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Planner"
        subtitle="Manage tasks, subtasks, priorities, and your daily evening review."
        action={
          <>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-40"
            />
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> Add Task
            </Button>
          </>
        }
      />

      {/* Completion Summary */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-600">
            Task Completion: {completed} of {tasks.length} completed
          </span>
          <span className="text-xs font-semibold text-indigo-600">{pct}%</span>
        </div>
        <ProgressBar value={pct} />
      </Card>

      <div className="flex flex-wrap gap-2">
        {["ALL", "TODO", "IN_PROGRESS", "COMPLETED"].map((st) => (
          <Button
            key={st}
            size="sm"
            variant={filterStatus === st ? "primary" : "outline"}
            onClick={() => setFilterStatus(st)}
          >
            {st.replace("_", " ")}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          {loading ? (
            <LoadingSpinner />
          ) : tasks.length === 0 ? (
            <EmptyState
              icon={<ListTodo className="h-5 w-5" />}
              title="No tasks yet"
              description="Plan your day by adding prioritized tasks with time estimates and subtasks."
              action={<Button onClick={() => setModalOpen(true)}>Create First Task</Button>}
            />
          ) : (
            tasks.map((task) => (
              <Card key={task.id} className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <button onClick={() => toggleTask(task)} className="mt-0.5 shrink-0">
                    {task.status === "COMPLETED" ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-300 hover:text-indigo-500" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`text-sm font-medium ${
                          task.status === "COMPLETED" ? "line-through text-slate-400" : "text-slate-900"
                        }`}
                      >
                        {task.title}
                      </p>
                      <Badge tone={task.priority === "CRITICAL" || task.priority === "HIGH" ? "rose" : "indigo"}>
                        {task.priority}
                      </Badge>
                      <Badge tone="slate">{task.category}</Badge>
                    </div>
                    {task.description && (
                      <p className="mt-1 text-xs text-slate-500">{task.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {task.estimatedMinutes}m est
                      </span>
                      {task.dueDate && <span>Due {format(new Date(task.dueDate), "MMM d")}</span>}
                      {task.isRecurring && <Badge tone="blue">Recurring</Badge>}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Subtasks */}
                <div className="pl-8 space-y-1.5 border-t border-slate-100 pt-2.5">
                  {task.subtasks.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => toggleSubtask(task.id, st.id)}
                      className="flex items-center gap-2 text-xs text-slate-600 hover:text-slate-900"
                    >
                      {st.completed ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-slate-300" />
                      )}
                      <span className={st.completed ? "line-through text-slate-400" : ""}>{st.title}</span>
                    </button>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <Input
                      placeholder="Add subtask..."
                      value={newSubtask[task.id] || ""}
                      onChange={(e) => setNewSubtask((p) => ({ ...p, [task.id]: e.target.value }))}
                      onKeyDown={(e) => e.key === "Enter" && addSubtask(task.id)}
                      className="h-7 text-xs"
                    />
                    <Button size="sm" variant="outline" onClick={() => addSubtask(task.id)}>
                      Add
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Daily Review Panel */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-500" /> Daily Review
            </CardTitle>
            <Badge tone="indigo">{selectedDate}</Badge>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveReview} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Biggest Achievement</label>
                <Textarea
                  rows={2}
                  value={review.biggestAchievement}
                  onChange={(e) => setReview({ ...review, biggestAchievement: e.target.value })}
                  placeholder="What are you most proud of today?"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">What Went Wrong?</label>
                <Textarea
                  rows={2}
                  value={review.whatWentWrong}
                  onChange={(e) => setReview({ ...review, whatWentWrong: e.target.value })}
                  placeholder="Blockers or distractions..."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">What Did I Learn?</label>
                <Textarea
                  rows={2}
                  value={review.whatILearned}
                  onChange={(e) => setReview({ ...review, whatILearned: e.target.value })}
                  placeholder="Key insight or lesson..."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tomorrow&apos;s Priorities</label>
                <Textarea
                  rows={2}
                  value={review.tomorrowPriorities}
                  onChange={(e) => setReview({ ...review, tomorrowPriorities: e.target.value })}
                  placeholder="Top 3 outcomes for tomorrow..."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Day Rating ({review.rating}/10)
                </label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={review.rating}
                  onChange={(e) => setReview({ ...review, rating: e.target.value })}
                  className="w-full accent-indigo-600"
                />
              </div>
              <Button type="submit" className="w-full justify-center">
                {reviewSaved ? "Saved!" : "Save Daily Review"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Task">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <Textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {["Personal", "Career", "Coding", "Learning", "Health", "Finance", "Spiritual"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Est. Minutes</label>
              <Input
                type="number"
                min={5}
                value={form.estimatedMinutes}
                onChange={(e) => setForm({ ...form, estimatedMinutes: e.target.value })}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={form.isRecurring}
              onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })}
              className="rounded accent-indigo-600"
            />
            Recurring task
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
