import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { focusSessionSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const sessions = await prisma.focusSession.findMany({
      where: { userId: user.id },
      orderBy: { startedAt: "desc" },
      take: 200,
    });
    return NextResponse.json({ sessions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = focusSessionSchema.parse(body);

    const session = await prisma.focusSession.create({
      data: {
        userId: user.id,
        title: data.title,
        category: data.category,
        durationMins: data.durationMins,
        distractions: data.distractions,
        screenMins: data.screenMins,
        mode: data.mode,
        startedAt: data.startedAt ? new Date(data.startedAt) : new Date(),
        notes: data.notes || null,
      },
    });
    return NextResponse.json({ session }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await prisma.focusSession.deleteMany({ where: { id, userId: user.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
