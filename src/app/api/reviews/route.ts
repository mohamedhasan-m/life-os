import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { dailyReviewSchema } from "@/lib/validation";
import { handleApiError, startOfDayUTC } from "@/lib/utils";

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");

    if (dateParam) {
      const review = await prisma.dailyReview.findUnique({
        where: { userId_date: { userId: user.id, date: startOfDayUTC(dateParam) } },
      });
      return NextResponse.json({ review });
    }

    const reviews = await prisma.dailyReview.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
      take: 30,
    });
    return NextResponse.json({ reviews });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    const data = dailyReviewSchema.parse(body);
    const date = startOfDayUTC(data.date);

    const review = await prisma.dailyReview.upsert({
      where: { userId_date: { userId: user.id, date } },
      update: {
        biggestAchievement: data.biggestAchievement || null,
        whatWentWrong: data.whatWentWrong || null,
        whatILearned: data.whatILearned || null,
        tomorrowPriorities: data.tomorrowPriorities || null,
        rating: data.rating,
      },
      create: {
        userId: user.id,
        date,
        biggestAchievement: data.biggestAchievement || null,
        whatWentWrong: data.whatWentWrong || null,
        whatILearned: data.whatILearned || null,
        tomorrowPriorities: data.tomorrowPriorities || null,
        rating: data.rating,
      },
    });
    return NextResponse.json({ review });
  } catch (err) {
    return handleApiError(err);
  }
}
