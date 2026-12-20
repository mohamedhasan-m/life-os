import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionCookie, hashPassword } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/utils";

const DEFAULT_SKILLS = [
  { name: "Java", category: "PROGRAMMING" as const },
  { name: "C++", category: "PROGRAMMING" as const },
  { name: "Python", category: "PROGRAMMING" as const },
  { name: "JavaScript", category: "PROGRAMMING" as const },
  { name: "TypeScript", category: "PROGRAMMING" as const },
  { name: "React", category: "FRONTEND" as const },
  { name: "Next.js", category: "FRONTEND" as const },
  { name: "Spring Boot", category: "BACKEND" as const },
  { name: "SQL", category: "DATABASE" as const },
  { name: "PostgreSQL", category: "DATABASE" as const },
  { name: "Docker", category: "DEVOPS" as const },
  { name: "Kubernetes", category: "DEVOPS" as const },
  { name: "AWS", category: "CLOUD" as const },
  { name: "Linux", category: "DEVOPS" as const },
  { name: "System Design", category: "SYSTEM_DESIGN" as const },
  { name: "AI Engineering", category: "AI_ENGINEERING" as const },
];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        role: data.role || "Software Engineer",
        passwordHash: hashPassword(data.password),
        settings: {
          create: {
            currency: "INR",
            timezone: "Asia/Kolkata",
          },
        },
        // Initialize zero-progress skill catalog (no fake user progress)
        skills: {
          create: DEFAULT_SKILLS.map((s) => ({
            name: s.name,
            category: s.category,
            proficiency: 0,
            targetLevel: 80,
            hoursPracticed: 0,
          })),
        },
        notifications: {
          create: {
            title: "Welcome to 2027 Life OS",
            message: "Start by adding your 2027 yearly goals, daily habits, and first tasks.",
            type: "SYSTEM",
          },
        },
      },
      select: { id: true, name: true, email: true, role: true },
    });

    await createSessionCookie(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
