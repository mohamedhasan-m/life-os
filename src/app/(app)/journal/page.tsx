"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { BookOpen, Plus, Search, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSpinner,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from "@/components/ui/primitives";

interface Entry {
  id: string;
  type: string;
  title: string;
  content: string;
  mood: string | null;
  tags: string | null;
  date: string;
}

const TYPES = ["ALL", "DAILY", "GRATITUDE", "WEEKLY_REFLECTION", "MONTHLY_REFLECTION", "LESSON", "ACHIEVEMENT", "CHALLENGE"];

export default function JournalPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    type: "DAILY",
    title: "",
    content: "",
    mood: "",
    tags: "",
    date: format(new Date(), "yyyy-MM-dd"),
  });

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (type !== "ALL") params.set("type", type);
    if (search.trim()) params.set("q", search.trim());
    const res = await fetch(`/api/journal?${params.toString()}`);
    if (res.ok) {
      const json = await res.json();
      setEntries(json.entries || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, search]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/journal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setOpen(false);
    setForm({ type: "DAILY", title: "", content: "", mood: "", tags: "", date: format(new Date(), "yyyy-MM-dd") });
    load();
  }

  async function del(id: string) {
    await fetch(`/api/journal?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Journal & Reflections"
        subtitle="Private searchable journal for daily thoughts, gratitude, lessons, and wins."
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Entry</Button>}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input className="pl-9" placeholder="Search entries, tags, or lessons..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select className="sm:w-52" value={type} onChange={(e) => setType(e.target.value)}>
          {TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
        </Select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : entries.length === 0 ? (
        <EmptyState icon={<BookOpen className="h-5 w-5" />} title="No journal entries found" description="Start capturing daily reflections, achievements, and lessons learned." action={<Button onClick={() => setOpen(true)}>Write First Entry</Button>} />
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <Card key={entry.id} className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">{entry.type.replace("_", " ")}</Badge>
                    <span className="text-xs text-slate-400">{format(new Date(entry.date), "EEE, MMM d, yyyy")}</span>
                    {entry.mood && <Badge tone="slate">{entry.mood}</Badge>}
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{entry.title}</h3>
                </div>
                <button onClick={() => del(entry.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
              </div>
              <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">{entry.content}</p>
              {entry.tags && <p className="text-[11px] text-indigo-500">#{entry.tags.split(",").map((s) => s.trim()).join(" #")}</p>}
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Write Journal Entry" maxWidth="max-w-xl">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {TYPES.filter((t) => t !== "ALL").map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
            </Select>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <Input required placeholder="Entry Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <Textarea required rows={6} placeholder="Write freely..." value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Mood (optional)" value={form.mood} onChange={(e) => setForm({ ...form, mood: e.target.value })} />
            <Input placeholder="Tags (comma-separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
