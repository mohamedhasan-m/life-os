"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { BookOpen, GraduationCap, Plus, Trash2 } from "lucide-react";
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
  StatCard,
} from "@/components/ui/primitives";

interface Course {
  id: string;
  title: string;
  provider: string | null;
  type: string;
  status: string;
  progress: number;
  topicsCompleted: number;
  totalTopics: number;
}

interface Session {
  id: string;
  topic: string;
  resource: string | null;
  minutes: number;
  date: string;
  isCoding: boolean;
  skill: { name: string } | null;
}

export default function LearningPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"course" | "session" | null>(null);

  const [courseForm, setCourseForm] = useState({
    title: "",
    provider: "",
    type: "COURSE",
    totalTopics: "10",
    topicsCompleted: "0",
  });

  const [sessionForm, setSessionForm] = useState({
    topic: "",
    resource: "",
    minutes: "60",
    isCoding: false,
  });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/learning");
    if (res.ok) {
      const json = await res.json();
      setCourses(json.courses || []);
      setSessions(json.sessions || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function addCourse(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/learning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "course",
        data: {
          ...courseForm,
          totalTopics: Number(courseForm.totalTopics),
          topicsCompleted: Number(courseForm.topicsCompleted),
        },
      }),
    });
    setModal(null);
    setCourseForm({ title: "", provider: "", type: "COURSE", totalTopics: "10", topicsCompleted: "0" });
    load();
  }

  async function addSession(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/learning", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "session",
        data: { ...sessionForm, minutes: Number(sessionForm.minutes) },
      }),
    });
    setModal(null);
    setSessionForm({ topic: "", resource: "", minutes: "60", isCoding: false });
    load();
  }

  async function deleteItem(entity: string, id: string) {
    await fetch(`/api/learning?entity=${entity}&id=${id}`, { method: "DELETE" });
    load();
  }

  const totalHours = (sessions.reduce((s, x) => s + x.minutes, 0) / 60).toFixed(1);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Career & Learning Tracker"
        subtitle="Manage courses, books, certifications, and logged study sessions."
        action={
          <>
            <Button variant="outline" onClick={() => setModal("session")}>
              <Plus className="h-4 w-4" /> Log Study
            </Button>
            <Button onClick={() => setModal("course")}>
              <Plus className="h-4 w-4" /> Add Course / Book
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <StatCard label="Total Study Hours" value={`${totalHours}h`} sublabel={`${sessions.length} sessions`} icon={<GraduationCap className="h-4 w-4" />} accent="indigo" />
        <StatCard label="Courses & Books" value={courses.length} sublabel={`${courses.filter((c) => c.status === "COMPLETED").length} completed`} icon={<BookOpen className="h-4 w-4" />} accent="violet" />
        <StatCard label="Coding Sessions" value={sessions.filter((s) => s.isCoding).length} sublabel="Hands-on practice" icon={<GraduationCap className="h-4 w-4" />} accent="blue" />
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Learning Roadmap</h2>
            {courses.length === 0 ? (
              <EmptyState icon={<BookOpen className="h-5 w-5" />} title="No courses or books" description="Add courses, certifications, or technical books to track completion." />
            ) : (
              courses.map((c) => (
                <Card key={c.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge tone="indigo">{c.type}</Badge>
                        <Badge tone={c.status === "COMPLETED" ? "emerald" : "slate"}>{c.status}</Badge>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{c.title}</p>
                      {c.provider && <p className="text-xs text-slate-500">{c.provider}</p>}
                    </div>
                    <button onClick={() => deleteItem("course", c.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">{c.topicsCompleted}/{c.totalTopics} topics</span>
                    <span className="font-semibold text-indigo-600">{c.progress}%</span>
                  </div>
                  <ProgressBar value={c.progress} />
                </Card>
              ))
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent Study Sessions</h2>
            {sessions.length === 0 ? (
              <EmptyState icon={<GraduationCap className="h-5 w-5" />} title="No study sessions" description="Log study hours to measure learning consistency." />
            ) : (
              sessions.slice(0, 15).map((s) => (
                <Card key={s.id} className="p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{s.topic}</p>
                    <p className="text-xs text-slate-500">
                      {format(new Date(s.date), "MMM d")} · {s.minutes} mins {s.resource ? `· ${s.resource}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.isCoding && <Badge tone="blue">Coding</Badge>}
                    <button onClick={() => deleteItem("session", s.id)} className="text-slate-400 hover:text-rose-600">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      <Modal open={modal === "course"} onClose={() => setModal(null)} title="Add Course, Book, or Certification">
        <form onSubmit={addCourse} className="space-y-3">
          <Input required placeholder="Title" value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Provider / Author" value={courseForm.provider} onChange={(e) => setCourseForm({ ...courseForm, provider: e.target.value })} />
            <Select value={courseForm.type} onChange={(e) => setCourseForm({ ...courseForm, type: e.target.value })}>
              <option value="COURSE">COURSE</option>
              <option value="BOOK">BOOK</option>
              <option value="CERTIFICATION">CERTIFICATION</option>
              <option value="ROADMAP">ROADMAP</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input type="number" min={1} placeholder="Total Topics" value={courseForm.totalTopics} onChange={(e) => setCourseForm({ ...courseForm, totalTopics: e.target.value })} />
            <Input type="number" min={0} placeholder="Completed" value={courseForm.topicsCompleted} onChange={(e) => setCourseForm({ ...courseForm, topicsCompleted: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "session"} onClose={() => setModal(null)} title="Log Study Session">
        <form onSubmit={addSession} className="space-y-3">
          <Input required placeholder="Topic Studied" value={sessionForm.topic} onChange={(e) => setSessionForm({ ...sessionForm, topic: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="Resource (optional)" value={sessionForm.resource} onChange={(e) => setSessionForm({ ...sessionForm, resource: e.target.value })} />
            <Input type="number" min={5} required placeholder="Minutes" value={sessionForm.minutes} onChange={(e) => setSessionForm({ ...sessionForm, minutes: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={sessionForm.isCoding} onChange={(e) => setSessionForm({ ...sessionForm, isCoding: e.target.checked })} className="accent-indigo-600" />
            Count as coding practice
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
            <Button type="submit">Log Session</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
