import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "INR" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(0)}`;
  }
}

export function startOfDayUTC(dateInput?: string | Date): Date {
  const d = dateInput ? new Date(dateInput) : new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function endOfDayUTC(dateInput?: string | Date): Date {
  const d = dateInput ? new Date(dateInput) : new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));
}

export function get2027Progress(now = new Date()) {
  const yearStart = new Date(Date.UTC(2027, 0, 1, 0, 0, 0));
  const yearEnd = new Date(Date.UTC(2027, 11, 31, 23, 59, 59));
  const totalDays = 365;
  if (now < yearStart) {
    const daysUntil = Math.ceil((yearStart.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return { elapsed: 0, remaining: totalDays, percent: 0, daysUntilStart: daysUntil, isStarted: false };
  }
  if (now > yearEnd) {
    return { elapsed: totalDays, remaining: 0, percent: 100, daysUntilStart: 0, isStarted: true };
  }
  const elapsed = Math.floor((now.getTime() - yearStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const remaining = Math.max(0, totalDays - elapsed);
  const percent = Math.min(100, Math.round((elapsed / totalDays) * 1000) / 10);
  return { elapsed, remaining, percent, daysUntilStart: 0, isStarted: true };
}

export function handleApiError(err: unknown) {
  if (err instanceof Error && err.message === "UNAUTHORIZED") {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: "Validation failed", details: err.flatten().fieldErrors },
      { status: 400 }
    );
  }
  if (typeof err === "object" && err !== null && "code" in err) {
    const code = (err as { code?: string }).code;
    if (code === "P2002") {
      return NextResponse.json({ error: "A record with this unique value already exists" }, { status: 409 });
    }
    if (code === "P2025") {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }
  }
  console.error("[API_ERROR]", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

export function calculateStreak(dates: Date[]): { current: number; longest: number } {
  if (dates.length === 0) return { current: 0, longest: 0 };
  const uniqueDays = Array.from(
    new Set(dates.map((d) => startOfDayUTC(d).getTime()))
  ).sort((a, b) => b - a);

  const dayMs = 86400000;
  let longest = 1;
  let running = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    if (uniqueDays[i - 1] - uniqueDays[i] === dayMs) {
      running++;
      if (running > longest) longest = running;
    } else {
      running = 1;
    }
  }

  const todayMs = startOfDayUTC(new Date()).getTime();
  let current = 0;
  if (uniqueDays[0] === todayMs || uniqueDays[0] === todayMs - dayMs) {
    current = 1;
    for (let i = 1; i < uniqueDays.length; i++) {
      if (uniqueDays[i - 1] - uniqueDays[i] === dayMs) {
        current++;
      } else {
        break;
      }
    }
  }
  return { current, longest };
}

export function toCSV(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  return [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ].join("\n");
}
