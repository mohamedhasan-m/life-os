"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { Bell, CheckCheck, RefreshCw, Trash2 } from "lucide-react";
import { Badge, Button, Card, EmptyState, LoadingSpinner, PageHeader } from "@/components/ui/primitives";

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const json = await res.json();
      setItems(json.notifications || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function syncReminders() {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sync" }),
    });
    load();
  }

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    load();
  }

  async function del(id: string) {
    await fetch(`/api/notifications?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reminders & Notifications"
        subtitle="Sync reminders from upcoming task and goal deadlines."
        action={
          <>
            <Button variant="outline" onClick={syncReminders}><RefreshCw className="h-4 w-4" /> Sync Deadlines</Button>
            <Button onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>
          </>
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState icon={<Bell className="h-5 w-5" />} title="All caught up" description="No reminders right now. Click Sync Deadlines to check due tasks and goals." />
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <Card key={n.id} className={`p-4 flex items-start justify-between gap-3 ${n.isRead ? "opacity-70" : "border-indigo-200 bg-indigo-50/20"}`}>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <Badge tone={n.isRead ? "slate" : "indigo"}>{n.type.replace("_", " ")}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                <p className="mt-1 text-[10px] text-slate-400">{format(new Date(n.createdAt), "MMM d, h:mm a")}</p>
              </div>
              <button onClick={() => del(n.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
