"use client";

import React, { useEffect, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Input,
  LoadingSpinner,
  Modal,
  PageHeader,
  Select,
} from "@/components/ui/primitives";

interface CalendarItem {
  id: string;
  title: string;
  date: string;
  type: string;
  color: string;
  source: string;
  deletable: boolean;
}

export default function CalendarPage() {
  const [items, setItems] = useState<CalendarItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    type: "PERSONAL",
    startAt: format(new Date(), "yyyy-MM-dd'T'09:00"),
    color: "#6366f1",
  });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/calendar");
    if (res.ok) {
      const json = await res.json();
      setItems(json.items || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/calendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setOpen(false);
    setForm({ title: "", type: "PERSONAL", startAt: format(new Date(), "yyyy-MM-dd'T'09:00"), color: "#6366f1" });
    load();
  }

  async function del(id: string) {
    await fetch(`/api/calendar?id=${id}`, { method: "DELETE" });
    load();
  }

  const start = startOfWeek(startOfMonth(currentMonth));
  const end = endOfWeek(endOfMonth(currentMonth));
  const days = eachDayOfInterval({ start, end });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Centralized Calendar"
        subtitle="Unified view of tasks, goals, project deadlines, interviews, and personal events."
        action={
          <>
            <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-semibold text-slate-800 px-2 min-w-[130px] text-center">
              {format(currentMonth, "MMMM yyyy")}
            </span>
            <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Event</Button>
          </>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50 text-center text-[11px] font-semibold text-slate-500">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-2">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {days.map((day) => {
              const dayItems = items.filter((i) => isSameDay(new Date(i.date), day));
              const inMonth = isSameMonth(day, currentMonth);
              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[96px] p-1.5 ${inMonth ? "bg-white" : "bg-slate-50/50 text-slate-400"}`}
                >
                  <div className="text-[11px] font-medium mb-1">{format(day, "d")}</div>
                  <div className="space-y-1">
                    {dayItems.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        className="truncate rounded px-1.5 py-0.5 text-[10px] font-medium text-white"
                        style={{ backgroundColor: item.color }}
                        title={item.title}
                      >
                        {item.title}
                      </div>
                    ))}
                    {dayItems.length > 3 && (
                      <div className="text-[10px] text-slate-400 px-1">+{dayItems.length - 3} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-900">Upcoming Schedule</h2>
        {items.slice(0, 10).map((item) => (
          <Card key={item.id} className="p-3.5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CalendarDays className="h-4 w-4 shrink-0" style={{ color: item.color }} />
              <div>
                <p className="text-sm font-medium text-slate-900">{item.title}</p>
                <p className="text-xs text-slate-500">{format(new Date(item.date), "EEE, MMM d, yyyy")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="slate">{item.type}</Badge>
              {item.deletable && (
                <button onClick={() => del(item.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
              )}
            </div>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Calendar Event">
        <form onSubmit={handleAdd} className="space-y-3">
          <Input required placeholder="Event Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {["PERSONAL", "STUDY", "PROJECT_DEADLINE", "INTERVIEW", "IMPORTANT"].map((t) => <option key={t}>{t}</option>)}
            </Select>
            <Input type="datetime-local" required value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Event</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
