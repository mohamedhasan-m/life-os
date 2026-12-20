# 2027 Complete Life OS

A full-stack, minimalist light-mode **Personal Life Management & Developer Command Centre** built with **Next.js 15, React 19, TypeScript, Tailwind CSS, Prisma ORM, PostgreSQL, Zod, Date-fns, Lucide Icons, and Recharts**.

Every dashboard metric, chart, streak, financial total, and report is calculated dynamically from real PostgreSQL records. Zero mock data is seeded as fake user progress.

## Key Modules
- **Dashboard (`/`)**: Personalized greeting, 2027 year progress, computed Life Score, KPI grid, weekly activity & goal category charts, interactive today's tasks/habits, and upcoming deadlines.
- **Daily Planner (`/planner`)**: Tasks with priorities, categories, due dates, recurring flags, time estimates, subtasks, completion %, and Daily Evening Review.
- **Goals Hierarchy (`/goals`)**: `YEARLY → QUARTERLY → MONTHLY → WEEKLY` hierarchy with 8 categories, milestones, and auto-progress calculation.
- **Habit Tracker (`/habits`)**: Custom habits, daily check-ins, current & longest streaks, completion %, missed days, and interactive 30-day heatmap.
- **Developer Command Centre (`/developer`)**: DSA problem tracker (Easy/Medium/Hard, revision toggle), Technical Skills inventory (16 default zero-progress skills + custom skills), Software Projects & Milestones, and Career Readiness (Job Applications & Interviews).
- **Career & Learning (`/learning`)**: Courses, books, certifications, learning roadmaps, and logged study sessions.
- **Health & Fitness (`/health`)**: Sleep, bedtime/wake-up, workout sessions, steps, water intake, energy, mood, rest days, and Recharts trends.
- **Financial Management (`/finance`)**: Income, expenses, savings, INR default (configurable currency), net cash flow, savings rate, and expense category pie chart.
- **Spiritual Development (`/spiritual`)**: Customizable prayer/worship, scripture reading, memorization, gratitude, intentions, reflections, and milestones.
- **Journal & Reflections (`/journal`)**: Private searchable journal with type filters and tags.
- **Time Management (`/time`)**: Live Pomodoro & Deep Work timer that saves directly to PostgreSQL, distraction logging, and time allocation chart.
- **Analytics & Reports (`/analytics`)**: Daily, weekly, monthly, quarterly, and annual views with printable report mode.
- **Calendar (`/calendar`)**: Unified month grid aggregating custom events, tasks, goals, project deadlines, and interviews.
- **Notifications (`/notifications`)**: Smart deadline sync from tasks & goals, mark all read, configurable reminder preferences.
- **Settings (`/settings`)**: Profile, currency, timezone, daily targets, notification preferences, full JSON backup export/import, and CSV exports (Tasks, Finance, DSA).

## Security
- Passwords hashed with Node `crypto.scrypt` using unique per-user 16-byte random salts and `crypto.timingSafeEqual`.
- Sessions use HMAC-SHA256 signed `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production).
- Every API route enforces `requireUser()` and scopes queries strictly by `userId`.
- All API inputs are validated with Zod schemas.

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL` with your PostgreSQL connection string and generate a strong `SESSION_SECRET`:
   ```bash
   openssl rand -hex 32
   ```

3. **Push Prisma schema to PostgreSQL**:
   ```bash
   npm run db:push
   ```
   (Or use `npm run db:migrate` to create versioned migrations.)

4. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000), click **Create your account**, and start tracking your 2027.

## Production Deployment (Vercel + Neon / Supabase PostgreSQL)
1. Push this repository to GitHub.
2. Provision a PostgreSQL database (Neon, Supabase, Railway, or RDS).
3. Import the repo into Vercel and set environment variables:
   - `DATABASE_URL`
   - `SESSION_SECRET` (64-char random hex)
   - `NEXT_PUBLIC_APP_URL`
4. Run `npx prisma db push` against the production database (or include it in your CI step).
5. Build command is preconfigured as `prisma generate && next build`.
