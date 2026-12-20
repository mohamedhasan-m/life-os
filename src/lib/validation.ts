import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  category: z.string().trim().min(1).max(60).default("Personal"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  status: z.enum(["TODO", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).default("TODO"),
  dueDate: z.string().optional().nullable(),
  scheduledStart: z.string().optional().nullable(),
  scheduledEnd: z.string().optional().nullable(),
  estimatedMinutes: z.coerce.number().int().min(0).max(1440).default(30),
  actualMinutes: z.coerce.number().int().min(0).max(1440).default(0),
  isRecurring: z.boolean().default(false),
  recurrenceRule: z.string().max(100).optional().nullable(),
  goalId: z.string().optional().nullable(),
});

export const dailyReviewSchema = z.object({
  date: z.string(),
  biggestAchievement: z.string().max(2000).optional().nullable(),
  whatWentWrong: z.string().max(2000).optional().nullable(),
  whatILearned: z.string().max(2000).optional().nullable(),
  tomorrowPriorities: z.string().max(2000).optional().nullable(),
  rating: z.coerce.number().int().min(1).max(10).default(5),
});

export const goalSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  category: z.enum([
    "PERSONAL",
    "CAREER",
    "EDUCATION",
    "TECHNICAL",
    "FINANCIAL",
    "HEALTH",
    "SPIRITUAL",
    "RELATIONSHIPS",
  ]).default("PERSONAL"),
  level: z.enum(["YEARLY", "QUARTERLY", "MONTHLY", "WEEKLY"]).default("YEARLY"),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "AT_RISK", "COMPLETED", "ARCHIVED"]).default("NOT_STARTED"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  progress: z.coerce.number().int().min(0).max(100).default(0),
  targetDate: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  notes: z.string().max(4000).optional().nullable(),
});

export const habitSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(1000).optional().nullable(),
  category: z.string().trim().min(1).max(60).default("General"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
  frequency: z.enum(["DAILY", "WEEKDAYS", "WEEKENDS", "WEEKLY", "CUSTOM"]).default("DAILY"),
  customDays: z.string().max(80).optional().nullable(),
  targetPerWeek: z.coerce.number().int().min(1).max(7).default(7),
  isActive: z.boolean().default(true),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.enum([
    "PROGRAMMING",
    "FRONTEND",
    "BACKEND",
    "DATABASE",
    "API",
    "SYSTEM_DESIGN",
    "DEVOPS",
    "CLOUD",
    "AI_ENGINEERING",
    "OTHER",
  ]).default("PROGRAMMING"),
  proficiency: z.coerce.number().int().min(0).max(100).default(0),
  targetLevel: z.coerce.number().int().min(0).max(100).default(80),
  hoursPracticed: z.coerce.number().min(0).max(10000).default(0),
  conceptsLearned: z.string().max(2000).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const courseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  provider: z.string().max(120).optional().nullable(),
  type: z.enum(["COURSE", "BOOK", "CERTIFICATION", "ROADMAP"]).default("COURSE"),
  status: z.enum(["PLANNED", "IN_PROGRESS", "COMPLETED", "PAUSED"]).default("PLANNED"),
  progress: z.coerce.number().int().min(0).max(100).default(0),
  topicsCompleted: z.coerce.number().int().min(0).default(0),
  totalTopics: z.coerce.number().int().min(0).default(0),
  url: z.string().max(500).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
  targetDate: z.string().optional().nullable(),
});

export const learningSessionSchema = z.object({
  skillId: z.string().optional().nullable(),
  topic: z.string().trim().min(1).max(200),
  resource: z.string().max(300).optional().nullable(),
  minutes: z.coerce.number().int().min(1).max(1440),
  date: z.string().optional(),
  notes: z.string().max(2000).optional().nullable(),
  isCoding: z.boolean().default(false),
});

export const dsaProblemSchema = z.object({
  title: z.string().trim().min(1).max(200),
  platform: z.string().trim().min(1).max(60).default("LeetCode"),
  topic: z.string().trim().min(1).max(80),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("EASY"),
  link: z.string().max(500).optional().nullable(),
  solved: z.boolean().default(true),
  needsRevision: z.boolean().default(false),
  revisionCount: z.coerce.number().int().min(0).default(0),
  attempts: z.coerce.number().int().min(1).default(1),
  timeTakenMins: z.coerce.number().int().min(0).max(600).default(0),
  solvedDate: z.string().optional(),
  notes: z.string().max(2000).optional().nullable(),
});

export const projectSchema = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().max(2000).optional().nullable(),
  techStack: z.string().max(500).optional().nullable(),
  githubUrl: z.string().max(500).optional().nullable(),
  liveUrl: z.string().max(500).optional().nullable(),
  status: z.enum(["IDEA", "PLANNING", "IN_PROGRESS", "TESTING", "DEPLOYED", "COMPLETED", "ARCHIVED"]).default("PLANNING"),
  progress: z.coerce.number().int().min(0).max(100).default(0),
  hoursLogged: z.coerce.number().min(0).max(10000).default(0),
  targetDate: z.string().optional().nullable(),
});

export const jobApplicationSchema = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  location: z.string().max(120).optional().nullable(),
  salaryRange: z.string().max(80).optional().nullable(),
  resumeVersion: z.string().max(80).optional().nullable(),
  jobUrl: z.string().max(500).optional().nullable(),
  status: z.enum(["SAVED", "APPLIED", "ASSESSMENT", "INTERVIEWING", "OFFER", "REJECTED", "WITHDRAWN"]).default("SAVED"),
  appliedDate: z.string().optional().nullable(),
  networking: z.string().max(500).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const interviewSchema = z.object({
  applicationId: z.string().optional().nullable(),
  company: z.string().trim().min(1).max(120),
  round: z.string().trim().min(1).max(120),
  scheduledAt: z.string(),
  isMock: z.boolean().default(false),
  outcome: z.enum(["PENDING", "PASSED", "FAILED", "RESCHEDULED"]).default("PENDING"),
  feedback: z.string().max(2000).optional().nullable(),
});

export const healthLogSchema = z.object({
  date: z.string(),
  sleepHours: z.coerce.number().min(0).max(24).optional().nullable(),
  bedtime: z.string().max(20).optional().nullable(),
  wakeUpTime: z.string().max(20).optional().nullable(),
  workoutType: z.string().max(100).optional().nullable(),
  workoutMinutes: z.coerce.number().int().min(0).max(600).default(0),
  steps: z.coerce.number().int().min(0).max(100000).default(0),
  waterLiters: z.coerce.number().min(0).max(20).default(0),
  energyLevel: z.coerce.number().int().min(1).max(10).optional().nullable(),
  mood: z.string().max(40).optional().nullable(),
  mealNotes: z.string().max(1000).optional().nullable(),
  isRestDay: z.boolean().default(false),
  notes: z.string().max(1000).optional().nullable(),
});

export const financeTransactionSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE", "SAVINGS"]),
  category: z.string().trim().min(1).max(80),
  amount: z.coerce.number().positive(),
  currency: z.string().trim().min(3).max(5).default("INR"),
  description: z.string().max(300).optional().nullable(),
  date: z.string().optional(),
});

export const budgetSchema = z.object({
  category: z.string().trim().min(1).max(80),
  monthlyLimit: z.coerce.number().positive(),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2024).max(2035),
  currency: z.string().trim().min(3).max(5).default("INR"),
});

export const spiritualLogSchema = z.object({
  date: z.string(),
  prayerCompleted: z.boolean().default(false),
  prayerMinutes: z.coerce.number().int().min(0).max(600).default(0),
  scriptureReading: z.string().max(300).optional().nullable(),
  scriptureMinutes: z.coerce.number().int().min(0).max(600).default(0),
  memorization: z.string().max(500).optional().nullable(),
  gratitude: z.string().max(1000).optional().nullable(),
  reflection: z.string().max(2000).optional().nullable(),
  intentions: z.string().max(1000).optional().nullable(),
  milestone: z.string().max(300).optional().nullable(),
});

export const journalEntrySchema = z.object({
  type: z.enum([
    "DAILY",
    "GRATITUDE",
    "WEEKLY_REFLECTION",
    "MONTHLY_REFLECTION",
    "LESSON",
    "ACHIEVEMENT",
    "CHALLENGE",
  ]).default("DAILY"),
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(20000),
  mood: z.string().max(40).optional().nullable(),
  tags: z.string().max(200).optional().nullable(),
  date: z.string().optional(),
});

export const focusSessionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  category: z.enum(["CODING", "STUDYING", "WORK", "HEALTH", "PERSONAL", "ENTERTAINMENT", "SPIRITUAL"]).default("CODING"),
  durationMins: z.coerce.number().int().min(1).max(1440),
  distractions: z.coerce.number().int().min(0).max(200).default(0),
  screenMins: z.coerce.number().int().min(0).max(1440).default(0),
  mode: z.enum(["POMODORO", "DEEP_WORK", "LOG"]).default("POMODORO"),
  startedAt: z.string().optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export const calendarEventSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(1000).optional().nullable(),
  type: z.enum([
    "TASK",
    "GOAL",
    "HABIT",
    "STUDY",
    "PROJECT_DEADLINE",
    "INTERVIEW",
    "PERSONAL",
    "IMPORTANT",
  ]).default("PERSONAL"),
  startAt: z.string(),
  endAt: z.string().optional().nullable(),
  allDay: z.boolean().default(false),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6366f1"),
});

export const settingsSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  bio: z.string().max(500).optional().nullable(),
  role: z.string().max(80).optional(),
  theme: z.enum(["light", "soft-slate"]).optional(),
  accentColor: z.string().max(30).optional(),
  currency: z.string().trim().min(3).max(5).optional(),
  timezone: z.string().max(60).optional(),
  dailyCodingGoalMins: z.coerce.number().int().min(15).max(720).optional(),
  dailyStudyGoalMins: z.coerce.number().int().min(15).max(720).optional(),
  dailySleepGoalHours: z.coerce.number().min(4).max(12).optional(),
  dailyWaterGoalLiters: z.coerce.number().min(1).max(8).optional(),
  monthlySavingsGoal: z.coerce.number().min(0).optional(),
  taskRemindersEnabled: z.boolean().optional(),
  goalRemindersEnabled: z.boolean().optional(),
  habitRemindersEnabled: z.boolean().optional(),
  studyRemindersEnabled: z.boolean().optional(),
  weeklyReviewReminder: z.boolean().optional(),
  monthlyReviewReminder: z.boolean().optional(),
  spiritualTradition: z.string().max(80).optional(),
});
