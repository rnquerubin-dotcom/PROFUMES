import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ClipboardCheck,
  Compass,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  Palette,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Users,
} from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Badge, Button, Card } from '../components/ui';
import { APP_NAME } from '../shared/constants';

const studentModules = [
  {
    icon: LayoutDashboard,
    title: 'Dashboard',
    text: 'A classification-aware overview: academic trend and assessment progress for fourth-year students; degree, employment context, professional dimension scores and development focus for graduates.',
  },
  {
    icon: UserRound,
    title: 'Professional profile',
    text: 'Name, contact details, institution, course, classification, graduation year and employment status where relevant, plus summary, objective, interests, strengths, technical and soft skills.',
  },
  {
    icon: BookOpen,
    title: 'Academic records',
    text: 'Subjects, units and grades by academic year and semester. Unit-weighted semester and cumulative averages include only the records the grading scale allows, and flag unverified entries separately.',
  },
  {
    icon: ClipboardCheck,
    title: 'Two assessment instruments',
    text: 'Fourth-year students take a ten-domain IT competency diagnostic. Graduates take a separate fifteen-dimension professional readiness assessment that records where each capability was demonstrated.',
  },
  {
    icon: Compass,
    title: 'Career explorer',
    text: 'Browse IT roles, see required competency domains and levels, and select a preferred direction.',
  },
  {
    icon: Target,
    title: 'Career validation & skill gaps',
    text: 'Compare evidenced competencies, academic performance, projects, credentials and stated interests against a role. The result names the strongest and weakest factors and the specific gaps to close.',
  },
  {
    icon: Sparkles,
    title: 'Development plan',
    text: 'A tiered plan (foundation, core, advanced) generated from real gaps, with activities that carry completion criteria. Progress is recorded against those criteria, not by ticking a box.',
  },
  {
    icon: FolderKanban,
    title: 'Projects',
    text: 'Record the problem, your role, the technologies, the outcome and the competency domains the work demonstrates, with links and files.',
  },
  {
    icon: Award,
    title: 'Credentials',
    text: 'Certificates with issuer, date and evidence link. A certificate stays “pending” until an administrator verifies it; uploaded never means verified.',
  },
  {
    icon: Trophy,
    title: 'Experience & achievements',
    text: 'Internships, part-time roles, seminars, awards and academic distinctions with dates, organisation and the domains they evidence.',
  },
  {
    icon: FileText,
    title: 'Résumé builder',
    text: 'Three layouts (classic, modern, compact), section toggles, and a print-to-PDF export built from your records. Empty sections are omitted rather than filled with placeholders.',
  },
  {
    icon: Palette,
    title: 'Portfolio & sharing',
    text: 'A section-controlled public page with a student-chosen slug and per-section visibility. Private by default; you decide what becomes public where sharing is supported.',
  },
  {
    icon: LifeBuoy,
    title: 'Support',
    text: 'Raise an issue or request and read the administrator response in the same thread.',
  },
];

const adminModules = [
  {
    icon: Users,
    title: 'Student management',
    text: 'Search, filter by classification, course or status, inspect a student record, and suspend or reactivate an account. Every action is logged.',
  },
  {
    icon: ClipboardCheck,
    title: 'Questionnaires',
    text: 'Author, validate and publish versioned assessment instruments. Published versions are frozen so historic results remain reproducible; the fourth-year and graduate instruments are managed separately.',
  },
  {
    icon: ShieldCheck,
    title: 'Credentials & awards review',
    text: 'Verify or reject submitted certificates and review achievements with the evidence the student provided.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Reports & monitoring',
    text: 'Completion, assessment, career and development indicators computed from stored records, not invented analytics.',
  },
  {
    icon: GraduationCap,
    title: 'Academic management',
    text: 'Grading scale, subjects, academic years, semesters and grade verification.',
  },
  {
    icon: BriefcaseBusiness,
    title: 'Career catalogue',
    text: 'Roles and their competency requirements, which drive matching, validation and gap analysis for students.',
  },
];

export default function PlatformPage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />

      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <Badge tone="brand">Platform overview</Badge>
          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
            The modules that actually exist, and what each one does.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            {APP_NAME} is one React application with a shared data contract, two assessment instruments, career
            algorithms and two storage modes. Everything described on this page is implemented in the current build; the
            limitations are listed at the bottom rather than hidden.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link to="/register"><Button icon={ArrowRight}>Create an account</Button></Link>
            <Link to="/journey"><Button variant="secondary">Follow the journey</Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Student workspace</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
              Everything a student or graduate uses
            </h2>
          </div>
          <Badge tone="teal">Shared modules respect classification</Badge>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {studentModules.map((module) => (
            <div key={module.title} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas-soft text-brand-600">
                <module.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-3 font-display text-base font-semibold text-ink">{module.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{module.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-canvas-soft/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Assessment design</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
            One scoring engine, two genuinely different instruments
          </h2>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-brand-600" />
                <h3 className="font-display text-lg font-semibold text-ink">Fourth-year competency diagnostic</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Twenty questions across ten IT domains: software development, web, networking, cybersecurity, databases,
                UI/UX, systems administration, cloud, IT support and data analytics.
              </p>
              <ul className="mt-4 space-y-2 text-xs leading-relaxed text-ink-muted">
                <li>• Answers describe capability and how independently it was applied.</li>
                <li>• Every domain receives a percentage, a level (0–4) and an answered-question count.</li>
                <li>• Results feed the competency profile, career matching and development plan.</li>
              </ul>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-2">
                <BriefcaseBusiness className="h-5 w-5 text-teal-600" />
                <h3 className="font-display text-lg font-semibold text-ink">Graduate professional assessment</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Fifteen professional dimensions: technical proficiency, applied IT knowledge, problem-solving, development
                practices, data, infrastructure, security, systems implementation, documentation, communication,
                adaptability, work readiness, project experience, certifications and specialisation.
              </p>
              <ul className="mt-4 space-y-2 text-xs leading-relaxed text-ink-muted">
                <li>• Each answer records provenance: coursework, academic project, independent work or employment.</li>
                <li>• No employment history is required; academic and independent evidence count on every dimension.</li>
                <li>• Technical dimensions map onto nine of the ten core IT domains so career matching still works; data-analytics evidence comes from your projects and credentials.</li>
              </ul>
            </Card>
          </div>
          <div className="mt-4 rounded-2xl border border-dashed border-line-strong bg-surface px-5 py-4">
            <p className="text-xs font-semibold text-ink">Documented formula</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Normalised answer score = selected option score ÷ maximum option score. Dimension percentage =
              Σ(normalised × weight) ÷ Σ(weight) × 100. Overall percentage uses the same weighted formula across all
              scored questions. Levels: 0–24 → 0, 25–44 → 1, 45–64 → 2, 65–84 → 3, 85–100 → 4. Unanswered questions
              score zero. The same engine scores both instruments, and both show their calculation in the result view.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Administration</p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">Institutional monitoring</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {adminModules.map((module) => (
            <div key={module.title} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas-soft text-teal-700">
                <module.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-3 font-display text-base font-semibold text-ink">{module.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{module.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-canvas-soft/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">Current limitations</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              'Static mode stores records in one browser. Accounts and portfolios do not follow a person to another device.',
              'Public portfolio links require server mode, because a static page cannot serve another person’s browser storage.',
              'Email delivery is not configured, so email verification and password-reset email are unavailable.',
              'Assessment scores are indicators of demonstrated evidence, not certified professional credentials.',
              'The career alignment algorithm is a transparent decision aid, not a validated psychometric instrument.',
            ].map((item) => (
              <p key={item} className="rounded-xl border border-line bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
                {item}
              </p>
            ))}
          </div>
          <p className="mt-4 text-xs text-ink-subtle">
            Deployment and data-handling details are documented on the <Link to="/deployment" className="font-semibold text-brand-700 hover:underline">Deployment page</Link>.
          </p>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
