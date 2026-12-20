"use client";

import React, { useEffect, useState } from "react";
import { Download, Upload, Save } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  LoadingSpinner,
  PageHeader,
  Select,
} from "@/components/ui/primitives";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [importMsg, setImportMsg] = useState("");
  const [form, setForm] = useState({
    name: "",
    role: "",
    currency: "INR",
    timezone: "Asia/Kolkata",
    dailyCodingGoalMins: "120",
    dailyStudyGoalMins: "90",
    dailySleepGoalHours: "7.5",
    monthlySavingsGoal: "15000",
    spiritualTradition: "Custom",
    taskRemindersEnabled: true,
    goalRemindersEnabled: true,
    habitRemindersEnabled: true,
  });

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then(({ user, settings }) => {
        setForm({
          name: user?.name || "",
          role: user?.role || "",
          currency: settings?.currency || "INR",
          timezone: settings?.timezone || "Asia/Kolkata",
          dailyCodingGoalMins: String(settings?.dailyCodingGoalMins ?? 120),
          dailyStudyGoalMins: String(settings?.dailyStudyGoalMins ?? 90),
          dailySleepGoalHours: String(settings?.dailySleepGoalHours ?? 7.5),
          monthlySavingsGoal: String(settings?.monthlySavingsGoal ?? 15000),
          spiritualTradition: settings?.spiritualTradition || "Custom",
          taskRemindersEnabled: Boolean(settings?.taskRemindersEnabled ?? true),
          goalRemindersEnabled: Boolean(settings?.goalRemindersEnabled ?? true),
          habitRemindersEnabled: Boolean(settings?.habitRemindersEnabled ?? true),
        });
        setLoading(false);
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        dailyCodingGoalMins: Number(form.dailyCodingGoalMins),
        dailyStudyGoalMins: Number(form.dailyStudyGoalMins),
        dailySleepGoalHours: Number(form.dailySleepGoalHours),
        monthlySavingsGoal: Number(form.monthlySavingsGoal),
      }),
    });
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      const data = await res.json();
      setImportMsg(res.ok ? `Imported ${data.imported} records successfully.` : data.error || "Import failed.");
    } catch {
      setImportMsg("Invalid JSON backup file.");
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Settings & Data"
        subtitle="Manage your profile, currency, timezone, reminders, and JSON/CSV backups."
      />

      <Card>
        <CardHeader><CardTitle>Profile & Preferences</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Full Name</label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Role / Focus</label>
                <Input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Currency</label>
                <Select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Timezone</label>
                <Input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Daily Coding Target (mins)</label>
                <Input type="number" value={form.dailyCodingGoalMins} onChange={(e) => setForm({ ...form, dailyCodingGoalMins: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Daily Study Target (mins)</label>
                <Input type="number" value={form.dailyStudyGoalMins} onChange={(e) => setForm({ ...form, dailyStudyGoalMins: e.target.value })} />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700">Notification Preferences</p>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={form.taskRemindersEnabled} onChange={(e) => setForm({ ...form, taskRemindersEnabled: e.target.checked })} className="accent-indigo-600" />
                Task deadline reminders
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={form.goalRemindersEnabled} onChange={(e) => setForm({ ...form, goalRemindersEnabled: e.target.checked })} className="accent-indigo-600" />
                Goal deadline reminders
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={form.habitRemindersEnabled} onChange={(e) => setForm({ ...form, habitRemindersEnabled: e.target.checked })} className="accent-indigo-600" />
                Habit check-in reminders
              </label>
            </div>

            <Button type="submit">
              <Save className="h-4 w-4" /> {saved ? "Settings Saved!" : "Save Preferences"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Export & Import Data</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <a href="/api/export?format=json">
              <Button variant="primary" size="sm"><Download className="h-3.5 w-3.5" /> Full JSON Backup</Button>
            </a>
            <a href="/api/export?format=csv&module=tasks">
              <Button variant="outline" size="sm"><Download className="h-3.5 w-3.5" /> Tasks CSV</Button>
            </a>
            <a href="/api/export?format=csv&module=finance">
              <Button variant="outline" size="sm"><Download className="h-3.5 w-3.5" /> Finance CSV</Button>
            </a>
            <a href="/api/export?format=csv&module=dsa">
              <Button variant="outline" size="sm"><Download className="h-3.5 w-3.5" /> DSA CSV</Button>
            </a>
          </div>
          <div className="pt-2 border-t border-slate-100">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-indigo-600 hover:underline">
              <Upload className="h-4 w-4" />
              Import JSON Backup
              <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
            </label>
            {importMsg && <p className="mt-2 text-xs text-slate-600">{importMsg}</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
