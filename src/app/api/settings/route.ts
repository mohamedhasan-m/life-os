import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser, clearSessionCookie } from "@/lib/auth";
import { settingsSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

export async function GET() {
  try {
    const user = await requireUser();
    const settings = await prisma.userSettings.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
    return NextResponse.json({ user, settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = settingsSchema.parse(body);

    const { name, bio, role, ...settingsData } = data;

    if (name !== undefined || bio !== undefined || role !== undefined) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          ...(name !== undefined ? { name } : {}),
          ...(bio !== undefined ? { bio } : {}),
          ...(role !== undefined ? { role } : {}),
        },
      });
    }

    const settings = await prisma.userSettings.upsert({
      where: { userId: user.id },
      update: settingsData,
      create: { userId: user.id, ...settingsData },
    });

    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE() {
  try {
    const user = await requireUser();
    await prisma.user.delete({ where: { id: user.id } });
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
