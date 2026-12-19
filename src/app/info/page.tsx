import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BarChart3Icon,
  BriefcaseIcon,
  Building2Icon,
  CalendarDaysIcon,
  CheckIcon,
  ClipboardCheckIcon,
  ClockIcon,
  DownloadIcon,
  FileTextIcon,
  ListChecksIcon,
  LogInIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
  UsersIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { STATUS_COLORS, StatusPill } from "@/components/status";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Weblaze EMS - Employee Management System",
  description:
    "One workspace for attendance, EOD reports, tasks and weekly analytics. Sign in to your Weblaze EMS account.",
};

// ---------------------------------------------------------------------------
// Content (grounded in Architecture.md / DESIGN.md - no invented features)
// ---------------------------------------------------------------------------

const CAPABILITIES = [
  {
    icon: ClockIcon,
    title: "Attendance",
    body: "Check in and check out with a Present, Late or Half-day status, hours worked, and a full history with a team view.",
    points: ["Daily check-in / check-out", "Team attendance view"],
  },
  {
    icon: FileTextIcon,
    title: "EOD Reports",
    body: "Submit the end-of-day report with hours, leads and calls, then review history and compliance in the same place.",
    points: ["One report per working day", "Missed reports flagged by cutoff"],
  },
  {
    icon: BarChart3Icon,
    title: "Weekly Reports",
    body: "Auto-generated rollups for leads, calls, tasks completed, EOD submitted and days present.",
    points: ["Generated every Saturday", "CSV export"],
  },
  {
    icon: ListChecksIcon,
    title: "Tasks",
    body: "Assign and track work across a department with priority and status, from To Do through Done.",
    points: ["Priority and status tracking", "Department scoped"],
  },
  {
    icon: ShieldCheckIcon,
    title: "Admin & Departments",
    body: "Manage people and departments, with role boundaries enforced by the database, not just the interface.",
    points: ["Super admin, admin, employee", "Row Level Security"],
  },
  {
    icon: SmartphoneIcon,
    title: "Mobile API",
    body: "The same attendance, reports and tasks are available to the mobile app through bearer-token JSON endpoints.",
    points: ["Attendance, tasks, reports", "Personal access only"],
  },
] as const;

const ROLES = [
  {
    icon: BriefcaseIcon,
    title: "Employees",
    body: "Check in, submit EOD, track assigned tasks and export your own history.",
  },
  {
    icon: Building2Icon,
    title: "Admins",
    body: "Everything above, plus your department's people, tasks and reports.",
  },
  {
    icon: UsersIcon,
    title: "Super admins",
    body: "All departments, user and department management, and the audit log.",
  },
] as const;

const FAQ = [
  {
    q: "How does attendance work?",
    a: "You check in once per working day and check out at the end of it. The office day runs 10:00 to 18:00 IST, a check-in after 10:15 is marked Late, and checking out under 4 hours in marks the day as Half day. Sundays are a day off.",
  },
  {
    q: "What is the EOD report deadline?",
    a: "EOD reports are due by 11:00 PM IST. A scheduled cutoff marks anything missing as Missed, and compliance is visible to your admin afterwards.",
  },
  {
    q: "How do I get an account?",
    a: "Accounts are created by a Weblaze administrator with a temporary password. You sign in with it and are sent to a password setup screen before reaching the dashboard.",
  },
  {
    q: "I forgot my password. What now?",
    a: "Self-service reset is not enabled on this deployment. Ask your department admin or a super admin to set a temporary password for your account, then sign in and change it on the setup screen.",
  },
  {
    q: "Can I install it on my phone?",
    a: "Yes. Weblaze EMS is an installable web app. Open it in your mobile browser and use Add to home screen. There is also a mobile API for the companion app.",
  },
  {
    q: "Can I export my data?",
    a: "Attendance, EOD and weekly data can be exported as CSV. Export scope follows your role: employees get their own records, admins their department, super admins everything.",
  },
] as const;

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-slate-600 uppercase">
      {children}
    </span>
  );
}

function BrandMark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <Image
      src="/logo_light.png"
      alt="Weblaze"
      width={560}
      height={136}
      className={className}
      priority
    />
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function InfoPage() {
  return (
    <div className="relative min-h-screen bg-white">
      {/* Ambient brand wash behind the hero (static CSS, reduced-motion safe) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[640px] overflow-hidden"
      >
        <div className="absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="absolute top-24 right-[-12%] size-[420px] rounded-full bg-sky-100/60 blur-3xl" />
        <div className="absolute top-40 left-[-12%] size-[360px] rounded-full bg-blue-100/50 blur-3xl" />
      </div>

      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark className="h-7 w-auto sm:h-8" />
            <span className="hidden text-sm font-semibold tracking-tight text-slate-900 sm:inline">
              EMS
            </span>
          </Link>
          <nav
            aria-label="Page sections"
            className="hidden items-center gap-1 text-sm font-medium text-slate-600 md:flex"
          >
            <a
              href="#features"
              className="rounded-full px-3.5 py-2 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              Features
            </a>
            <a
              href="#roles"
              className="rounded-full px-3.5 py-2 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              For teams
            </a>
            <a
              href="#faq"
              className="rounded-full px-3.5 py-2 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              FAQ
            </a>
          </nav>
          <Button
            className="h-9 px-4"
            nativeButton={false}
            render={<a href="#sign-in" />}
          >
            <LogInIcon className="size-4" />
            Sign in
          </Button>
        </div>
      </header>

      <main>
        {/* ── Hero + sign-in card ───────────────────────────────────────── */}
        <section className="relative px-4 pt-14 pb-16 sm:px-6 sm:pt-20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
            <div>
              <SectionLabel>Weblaze Employee Management</SectionLabel>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
                Your workday,
                <span className="block text-slate-600">
                  in one place.
                </span>
              </h1>
              <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-slate-600">
                Attendance, EOD reports, tasks and weekly analytics for the
                Weblaze team. Check in when you arrive, report when you wrap
                up, and let the system do the rest.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button
                  className="h-10 px-5"
                  nativeButton={false}
                  render={<a href="#sign-in" />}
                >
                  Sign in to EMS
                  <ArrowRightIcon className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  className="h-10 border-slate-300 bg-white px-5 text-slate-700"
                  nativeButton={false}
                  render={<a href="#features" />}
                >
                  Explore features
                </Button>
              </div>
              <p className="mt-4 text-[13px] text-slate-500">
                Internal tool for authorised Weblaze staff.
              </p>
            </div>

            {/* Sign-in card */}
            <div id="sign-in" className="scroll-mt-24">
              <Card className="relative overflow-hidden border border-slate-200 bg-white py-0 shadow-xl shadow-slate-900/5 ring-0">
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-emerald-400 to-sky-400"
                />
                <CardHeader className="space-y-1 pt-6">
                  <CardTitle className="text-xl font-semibold tracking-tight">
                    Welcome back
                  </CardTitle>
                  <CardDescription>
                    Sign in with the account your administrator created.
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-6">
                  <SignInForm />
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* ── Who it is for ─────────────────────────────────────────────── */}
        <section className="border-y border-slate-200 bg-slate-50/70 px-4 py-6 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 sm:flex-row sm:justify-between">
            <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
              Built for
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              {ROLES.map((role) => (
                <span
                  key={role.title}
                  className="flex items-center gap-2 text-sm font-medium text-slate-700"
                >
                  <role.icon className="size-4 text-slate-400" />
                  {role.title}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── Features ─────────────────────────────────────────────────── */}
        <section
          id="features"
          className="scroll-mt-24 px-4 py-20 sm:px-6 lg:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <SectionLabel>Features</SectionLabel>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Everything the team needs, in one workspace
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Built around the working day: when you arrive, what you did,
                and where the team stands.
              </p>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((cap) => (
                <div
                  key={cap.title}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/5"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors group-hover:border-emerald-200 group-hover:bg-emerald-50 group-hover:text-emerald-700">
                      <cap.icon className="size-5" />
                    </span>
                    <h3 className="text-[15px] font-semibold text-slate-900">
                      {cap.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {cap.body}
                  </p>
                  <ul className="mt-4 space-y-1.5">
                    {cap.points.map((point) => (
                      <li
                        key={point}
                        className="flex items-center gap-2 text-[13px] text-slate-600"
                      >
                        <CheckIcon className="size-3.5 text-emerald-600" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Status vocabulary (real product semantics) ───────────────── */}
        <section className="border-y border-slate-200 bg-slate-50/70 px-4 py-16 sm:px-6">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
            <div>
              <SectionLabel>Status at a glance</SectionLabel>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
                The same words, everywhere
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Attendance, EOD and task status share one vocabulary across the
                app, so a colour always means the same thing. Status is never
                colour alone: every pill carries its label.
              </p>
            </div>
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-2">
              {(
                [
                  ["present", "Attended"],
                  ["late", "Arrived late"],
                  ["half_day", "Under 4 hours"],
                  ["missed", "EOD missed"],
                  ["submitted", "EOD on time"],
                  ["in_progress", "Task running"],
                  ["high", "High priority"],
                  ["done", "Task done"],
                ] as const
              ).map(([status, meaning]) => (
                <div key={status} className="flex items-center justify-between gap-2">
                  <StatusPill status={status} />
                  <span className="text-right text-xs text-slate-500">
                    {meaning}
                  </span>
                </div>
              ))}
              <p className="col-span-full mt-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
                Attendance is live today:{" "}
                <span
                  className="font-medium"
                  style={{ color: STATUS_COLORS.positive }}
                >
                  Present
                </span>
                , plus Late and Half day. Anything else is a task, EOD or
                priority state.
              </p>
            </div>
          </div>
        </section>

        {/* ── Roles ────────────────────────────────────────────────────── */}
        <section id="roles" className="scroll-mt-24 px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <SectionLabel>For teams</SectionLabel>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                One source of truth, three views
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                The same data, shaped for who is looking at it. Access is
                enforced with Row Level Security at the database.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {ROLES.map((role) => (
                <div
                  key={role.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                    <role.icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">
                    {role.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {role.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── The working day (real operating hours) ───────────────────── */}
        <section className="px-4 pb-4 sm:px-6">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-slate-900 px-6 py-14 text-white sm:px-10">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-slate-300 uppercase">
                  The working day
                </span>
                <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                  Clear hours, clear expectations
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
                  Every rule is visible in the app, so nobody guesses why a day
                  was marked Late or a report Missed.
                </p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    icon: ClockIcon,
                    label: "Office hours",
                    value: "10:00 - 18:00 IST",
                  },
                  {
                    icon: CalendarDaysIcon,
                    label: "Working days",
                    value: "Monday to Saturday",
                  },
                  {
                    icon: ClipboardCheckIcon,
                    label: "Late after",
                    value: "10:15 IST check-in",
                  },
                  {
                    icon: FileTextIcon,
                    label: "EOD deadline",
                    value: "11:00 PM IST",
                  },
                ].map((item) => (
                  <li
                    key={item.label}
                    className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"
                  >
                    <item.icon className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold">
                        {item.value}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── Security ─────────────────────────────────────────────────── */}
        <section className="px-4 py-20 sm:px-6">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <SectionLabel>Privacy and access</SectionLabel>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Your records stay with the people responsible for them
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Access is enforced at the database, not just hidden in the
                interface.
              </p>
              <div className="mt-6 grid gap-3">
                {[
                  {
                    icon: ShieldCheckIcon,
                    title: "Row Level Security",
                    body: "Every query is scoped to the signed-in role. Employees see their own rows, admins their department.",
                  },
                  {
                    icon: DownloadIcon,
                    title: "Exports follow your role",
                    body: "CSV exports of attendance, EOD and weekly data are scoped by role, not handed out globally.",
                  },
                  {
                    icon: UsersIcon,
                    title: "Least privilege by default",
                    body: "Super admin, admin and employee each get the minimum they need. The audit log is super admin only.",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                      <item.icon className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600">
                        {item.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  icon: ClockIcon,
                  title: "Check in / out",
                  body: "One record per working day, with hours worked.",
                },
                {
                  icon: FileTextIcon,
                  title: "EOD report",
                  body: "Summary, hours, leads and calls before 11 PM.",
                },
                {
                  icon: ListChecksIcon,
                  title: "Tasks",
                  body: "Assigned, prioritised, and tracked to Done.",
                },
                {
                  icon: BarChart3Icon,
                  title: "Weekly rollup",
                  body: "Leads, calls, EOD submitted, days present.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5"
                >
                  <item.icon className="size-5 text-slate-700" />
                  <p className="mt-3 text-sm font-semibold text-slate-900">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FAQ ──────────────────────────────────────────────────────── */}
        <section
          id="faq"
          className="scroll-mt-24 border-t border-slate-200 bg-slate-50/70 px-4 py-20 sm:px-6"
        >
          <div className="mx-auto max-w-3xl">
            <div className="text-center">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Frequently asked questions
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Short answers before you sign in.
              </p>
            </div>
            <div className="mt-10 space-y-3">
              {FAQ.map((item, i) => (
                <details
                  key={item.q}
                  className="group rounded-2xl border border-slate-200 bg-white px-5 py-4 open:shadow-sm"
                  open={i === 0}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-transform duration-200 group-open:rotate-45">
                      <span className="text-base leading-none">+</span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── Closing CTA ──────────────────────────────────────────────── */}
        <section className="px-4 py-20 sm:px-6">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 overflow-hidden rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
            <BrandMark className="h-8 w-auto" />
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Ready when you are
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              Sign in to check in, submit your EOD and pick up your tasks.
            </p>
            <Button
              size="lg"
              className="h-10 px-5"
              nativeButton={false}
              render={<a href="#sign-in" />}
            >
              <LogInIcon className="size-4" />
              Sign in
            </Button>
            <a
              href="#sign-in"
              className="inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-slate-800"
            >
              Back to the sign-in form
              <ArrowUpRightIcon className="size-3.5" />
            </a>
          </div>
        </section>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="border-t border-slate-200 bg-white px-4 py-12 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <BrandMark className="h-7 w-auto" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600">
              Employee management for Weblaze: attendance, EOD reports, tasks
              and weekly analytics.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <a href="#features" className="hover:text-slate-900">
                  Features
                </a>
              </li>
              <li>
                <a href="#roles" className="hover:text-slate-900">
                  For teams
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-slate-900">
                  FAQ
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <a href="#sign-in" className="hover:text-slate-900">
                  Sign in
                </a>
              </li>
              <li>
                <Link href="/login" className="hover:text-slate-900">
                  Full sign-in page
                </Link>
              </li>
              <li>
                <Link href="/setup" className="hover:text-slate-900">
                  Password setup
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-6xl border-t border-slate-200 pt-6 text-xs text-slate-500">
          Copyright {new Date().getFullYear()} Weblaze. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
