"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { Plus, Sparkles, Trash2, CheckCircle2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  PageHeader,
  Textarea,
} from "@/components/ui/primitives";

interface SpiritualLog {
  id: string;
  date: string;
  prayerCompleted: boolean;
  prayerMinutes: number;
  scriptureReading: string | null;
  scriptureMinutes: number;
  memorization: string | null;
  gratitude: string | null;
  reflection: string | null;
  intentions: string | null;
  milestone: string | null;
}

export default function SpiritualPage() {
  const [logs, setLogs] = useState<SpiritualLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: format(new Date(), "yyyy-MM-dd"),
    prayerCompleted: true,
    prayerMinutes: "20",
    scriptureReading: "",
    scriptureMinutes: "15",
    memorization: "",
    gratitude: "",
    reflection: "",
    intentions: "",
    milestone: "",
  });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/spiritual");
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
    await fetch("/api/spiritual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        prayerMinutes: Number(form.prayerMinutes),
        scriptureMinutes: Number(form.scriptureMinutes),
      }),
    });
    setOpen(false);
    load();
  }

  async function del(id: string) {
    await fetch(`/api/spiritual?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Spiritual Development"
        subtitle="Customizable tracker for prayer/worship, scripture reading, memorization, gratitude, and intentions."
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Log Practice</Button>}
      />

      {loading ? (
        <LoadingSpinner />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="No spiritual entries yet"
          description="Track your daily practices, reading, gratitude, and personal reflections."
          action={<Button onClick={() => setOpen(true)}>Add First Entry</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {logs.map((l) => (
            <Card key={l.id} className="p-5 space-y-2.5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{format(new Date(l.date), "EEE, MMM d, yyyy")}</span>
                  {l.prayerCompleted && (
                    <Badge tone="emerald">
                      <CheckCircle2 className="h-3 w-3 mr-1" /> Prayer ({l.prayerMinutes}m)
                    </Badge>
                  )}
                </div>
                <button onClick={() => del(l.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
              </div>
              {l.scriptureReading && <p className="text-xs text-slate-700"><strong>Reading:</strong> {l.scriptureReading} ({l.scriptureMinutes}m)</p>}
              {l.memorization && <p className="text-xs text-slate-700"><strong>Memorization:</strong> {l.memorization}</p>}
              {l.gratitude && <p className="text-xs text-slate-600"><strong>Gratitude:</strong> {l.gratitude}</p>}
              {l.intentions && <p className="text-xs text-slate-600"><strong>Intentions:</strong> {l.intentions}</p>}
              {l.reflection && <p className="text-xs text-slate-500 italic">{l.reflection}</p>}
              {l.milestone && <Badge tone="violet">Milestone: {l.milestone}</Badge>}
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Log Spiritual Practice">
        <form onSubmit={handleSave} className="space-y-3">
          <Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={form.prayerCompleted} onChange={(e) => setForm({ ...form, prayerCompleted: e.target.checked })} className="accent-indigo-600" />
              Prayer / Worship done
            </label>
            <Input type="number" placeholder="Prayer mins" value={form.prayerMinutes} onChange={(e) => setForm({ ...form, prayerMinutes: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Input className="col-span-2" placeholder="Scripture / Reading" value={form.scriptureReading} onChange={(e) => setForm({ ...form, scriptureReading: e.target.value })} />
            <Input type="number" placeholder="Mins" value={form.scriptureMinutes} onChange={(e) => setForm({ ...form, scriptureMinutes: e.target.value })} />
          </div>
          <Input placeholder="Memorization goal" value={form.memorization} onChange={(e) => setForm({ ...form, memorization: e.target.value })} />
          <Textarea rows={2} placeholder="Gratitude" value={form.gratitude} onChange={(e) => setForm({ ...form, gratitude: e.target.value })} />
          <Textarea rows={2} placeholder="Personal intentions" value={form.intentions} onChange={(e) => setForm({ ...form, intentions: e.target.value })} />
          <Textarea rows={2} placeholder="Reflection" value={form.reflection} onChange={(e) => setForm({ ...form, reflection: e.target.value })} />
          <Input placeholder="Milestone (optional)" value={form.milestone} onChange={(e) => setForm({ ...form, milestone: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
