import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { budgetSchema, financeTransactionSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const [transactions, budgets, settings] = await Promise.all([
      prisma.financeTransaction.findMany({
        where: { userId: user.id },
        orderBy: { date: "desc" },
        take: 300,
      }),
      prisma.budget.findMany({
        where: { userId: user.id },
        orderBy: [{ year: "desc" }, { month: "desc" }, { category: "asc" }],
      }),
      prisma.userSettings.findUnique({ where: { userId: user.id } }),
    ]);
    return NextResponse.json({
      transactions,
      budgets,
      currency: settings?.currency || "INR",
      monthlySavingsGoal: settings?.monthlySavingsGoal ?? 15000,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();

    if (body.entity === "budget") {
      const data = budgetSchema.parse(body.data);
      const budget = await prisma.budget.upsert({
        where: {
          userId_category_month_year: {
            userId: user.id,
            category: data.category,
            month: data.month,
            year: data.year,
          },
        },
        update: { monthlyLimit: data.monthlyLimit, currency: data.currency },
        create: { userId: user.id, ...data },
      });
      return NextResponse.json({ budget }, { status: 201 });
    }

    const data = financeTransactionSchema.parse(body.data ?? body);
    const transaction = await prisma.financeTransaction.create({
      data: {
        userId: user.id,
        type: data.type,
        category: data.category,
        amount: data.amount,
        currency: data.currency,
        description: data.description || null,
        date: data.date ? new Date(data.date) : new Date(),
      },
    });
    return NextResponse.json({ transaction }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const entity = searchParams.get("entity") || "transaction";
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    if (entity === "budget") {
      await prisma.budget.deleteMany({ where: { id, userId: user.id } });
    } else {
      await prisma.financeTransaction.deleteMany({ where: { id, userId: user.id } });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
