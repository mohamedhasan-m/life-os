"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Plus, Trash2, Wallet } from "lucide-react";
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
  StatCard,
} from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

interface Tx {
  id: string;
  type: "INCOME" | "EXPENSE" | "SAVINGS";
  category: string;
  amount: number;
  currency: string;
  description: string | null;
  date: string;
}

const PIE_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

export default function FinancePage() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [currency, setCurrency] = useState("INR");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    type: "EXPENSE",
    category: "Food",
    amount: "",
    description: "",
    date: format(new Date(), "yyyy-MM-dd"),
  });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/finance");
    if (res.ok) {
      const json = await res.json();
      setTxs(json.transactions || []);
      setCurrency(json.currency || "INR");
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "transaction",
        data: { ...form, amount: Number(form.amount), currency },
      }),
    });
    setOpen(false);
    setForm({ type: "EXPENSE", category: "Food", amount: "", description: "", date: format(new Date(), "yyyy-MM-dd") });
    load();
  }

  async function del(id: string) {
    await fetch(`/api/finance?entity=transaction&id=${id}`, { method: "DELETE" });
    load();
  }

  const income = txs.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0);
  const expenses = txs.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
  const savings = txs.filter((t) => t.type === "SAVINGS").reduce((s, t) => s + t.amount, 0);
  const net = income - expenses;
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;

  const expenseByCat: Record<string, number> = {};
  for (const t of txs.filter((x) => x.type === "EXPENSE")) {
    expenseByCat[t.category] = (expenseByCat[t.category] || 0) + t.amount;
  }
  const pieData = Object.entries(expenseByCat).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Management"
        subtitle={`Track income, expenses, savings rate, and cash flow (${currency}).`}
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Transaction</Button>}
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Total Income" value={formatCurrency(income, currency)} icon={<ArrowDownLeft className="h-4 w-4" />} accent="emerald" />
        <StatCard label="Total Expenses" value={formatCurrency(expenses, currency)} icon={<ArrowUpRight className="h-4 w-4" />} accent="rose" />
        <StatCard label="Net Cash Flow" value={formatCurrency(net, currency)} sublabel={`Savings rate: ${savingsRate}%`} icon={<Wallet className="h-4 w-4" />} accent="indigo" />
        <StatCard label="Logged Savings" value={formatCurrency(savings, currency)} icon={<PiggyBank className="h-4 w-4" />} accent="blue" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Transactions</CardTitle></CardHeader>
          <CardContent>
            {loading ? (
              <LoadingSpinner />
            ) : txs.length === 0 ? (
              <EmptyState icon={<Wallet className="h-5 w-5" />} title="No transactions yet" description="Record income, expenses, and savings to calculate your cash flow." action={<Button onClick={() => setOpen(true)}>Add Transaction</Button>} />
            ) : (
              <div className="divide-y divide-slate-100">
                {txs.map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-slate-900">{t.description || t.category}</p>
                        <Badge tone={t.type === "INCOME" ? "emerald" : t.type === "SAVINGS" ? "blue" : "rose"}>{t.type}</Badge>
                      </div>
                      <p className="text-xs text-slate-500">{t.category} · {format(new Date(t.date), "MMM d, yyyy")}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-semibold ${t.type === "INCOME" ? "text-emerald-600" : t.type === "EXPENSE" ? "text-rose-600" : "text-sky-600"}`}>
                        {t.type === "EXPENSE" ? "-" : "+"}{formatCurrency(t.amount, t.currency)}
                      </span>
                      <button onClick={() => del(t.id)} className="text-slate-400 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Expense Breakdown</CardTitle></CardHeader>
          <CardContent className="h-72">
            {pieData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Add expenses to see category distribution.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => formatCurrency(Number(val), currency)} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Transaction">
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="INCOME">INCOME</option>
              <option value="EXPENSE">EXPENSE</option>
              <option value="SAVINGS">SAVINGS</option>
            </Select>
            <Input required type="number" step="0.01" placeholder={`Amount (${currency})`} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input required placeholder="Category (e.g. Food, Salary)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <Input placeholder="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Transaction</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
