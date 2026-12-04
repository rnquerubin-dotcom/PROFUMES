import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Database,
  FileText,
  FolderKanban,
  GraduationCap,
  MonitorCog,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Badge, Button } from '../components/ui';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { APP_CAPSTONE, APP_NAME, APP_TAGLINE, DISCLAIMER } from '../shared/constants';

const pillars = [
  {
    icon: BookOpen,
    title: 'Academic profile',
    text: 'Unit-weighted semester and cumulative averages from your real grade records, with unverified entries kept separate.',
  },
  {
    icon: ClipboardCheck,
    title: 'Competency assessment',
    text: 'A ten-domain IT diagnostic that reports demonstrated levels per domain and explains the calculation behind every score.',
  },
  {
    icon: FolderKanban,
    title: 'Evidence, not claims',
    text: 'Projects, credentials and administrator verification are recorded as distinct evidence categories — self-declared skills never become verified levels.',
  },
  {
    icon: Compass,
    title: 'Career direction',
    text: 'Compare your evidenced competencies against IT career requirements, with gaps and next steps spelled out.',
  },
  {
    icon: Sparkles,
    title: 'Development plan',
    text: 'A tiered plan built from your actual gaps. Progress is credited when completion criteria are met, not when a box is ticked.',
  },
  {
    icon: FileText,
    title: 'Resume & portfolio',
    text: 'Three résumé layouts and a section-controlled portfolio, generated only from records you entered. Private by default.',
  },
];

const journey = [
  { title: 'Establish identity', text: 'Profile, programme, objective and strengths.' },
  { title: 'Record academics', text: 'Grades, units, semesters and achievements.' },
  { title: 'Demonstrate competency', text: 'Diagnostic assessment across IT domains.' },
  { title: 'Build evidence', text: 'Projects, credentials, internships and awards.' },
  { title: 'Choose direction', text: 'Explore IT careers and validate alignment.' },
  { title: 'Develop and present', text: 'Close gaps, generate a résumé, publish a portfolio.' },
];

export default function LandingPage() {
  const { user, runtime } = useAuth();

  return (
    <div className="min-h-screen">
      <PublicHeader />

      <section className="relative overflow-hidden">
        <div className="absolute inset-0" aria-hidden>
          <div className="absolute -left-32 top-0 h-[28rem] w-[28rem] rounded-full bg-brand-400/20 blur-3xl" />
          <div className="absolute -right-24 top-24 h-[24rem] w-[24rem] rounded-full bg-teal-400/20 blur-3xl" />
        </div>
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface/70 px-3 py-1 text-[11px] font-semibold text-ink-muted shadow-soft">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
              Capstone platform for IT students
            </span>
            <h1 className="mt-6 text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
              One professional record,
              <span className="block text-brand-600">from enrolment to employment.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted">
              {APP_NAME} brings your academic history, demonstrated IT competencies, credentials, projects and career direction into a single
              explainable profile — then turns it into a résumé and portfolio you can defend.
            </p>
            <p className="mt-3 text-sm font-semibold text-teal-700">{APP_TAGLINE}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register">
                <Button size="lg" icon={ArrowRight}>Start your profile</Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="secondary" icon={MonitorCog}>Try the demo</Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-ink-subtle">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> No paid services required</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Explainable scoring</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-teal-600" /> Private by default</span>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-brand-500/15 via-transparent to-teal-500/15 blur-2xl" aria-hidden />
            <div className="relative space-y-3">
              <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-strong font-display text-sm font-semibold text-white">
                      AR
                    </span>
                    <div>
                      <p className="font-display text-sm font-semibold text-ink">Alex Reyes</p>
                      <p className="text-[11px] text-ink-subtle">BS Information Technology · Year 4</p>
                    </div>
                  </div>
                  <Badge tone="success">Profile 86%</Badge>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    { label: 'Cumulative', value: '2.1', note: 'verified only' },
                    { label: 'Domains', value: '7 / 10', note: 'evidenced' },
                    { label: 'Credentials', value: '3', note: 'verified' },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-xl bg-canvas-soft/80 p-2.5">
                      <p className="text-[9px] font-semibold uppercase tracking-wide text-ink-subtle">{stat.label}</p>
                      <p className="mt-0.5 font-display text-base font-semibold text-ink">{stat.value}</p>
                      <p className="text-[9px] text-ink-subtle">{stat.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="ml-6 rounded-2xl border border-line bg-surface p-4 shadow-card">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">Career alignment</p>
                <div className="mt-2 space-y-2">
                  {[
                    { role: 'Web Developer', score: 82, tone: 'bg-teal-500' },
                    { role: 'Systems Analyst', score: 68, tone: 'bg-brand-500' },
                    { role: 'Data Analyst', score: 54, tone: 'bg-brand-300' },
                  ].map((row) => (
                    <div key={row.role}>
                      <div className="flex items-center justify-between text-[11px] text-ink-muted">
                        <span>{row.role}</span>
                        <span className="font-semibold text-ink">{row.score}%</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-canvas-soft">
                        <div className={`h-full rounded-full ${row.tone}`} style={{ width: `${row.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 text-[9px] leading-relaxed text-ink-subtle">Illustrative demo data, not a real student record.</p>
              </div>

              <div className="ml-12 flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <FileText className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink">Résumé & portfolio ready</p>
                  <p className="text-[11px] text-ink-subtle">Classic, modern or compact · PDF export</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="platform" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">The platform</p>
          <h2 className="mt-2 text-balance font-display text-3xl font-semibold tracking-tight text-ink">
            One environment for the whole student journey.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            {APP_CAPSTONE}
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="group rounded-2xl border border-line bg-surface p-5 shadow-card transition-shadow hover:shadow-lift">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-canvas-soft text-brand-600 shadow-soft transition-colors group-hover:bg-brand-50">
                <pillar.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold text-ink">{pillar.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{pillar.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="journey" className="border-y border-line bg-canvas-soft/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Student journey</p>
              <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink">Six stages, each with working tools.</h2>
            </div>
            <Badge tone="neutral">No fabricated records</Badge>
          </div>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {journey.map((stage, index) => (
              <li key={stage.title} className="relative rounded-2xl border border-line bg-surface p-5 shadow-card">
                <span className="font-display text-xs font-bold text-brand-500">0{index + 1}</span>
                <h3 className="mt-2 font-display text-base font-semibold text-ink">{stage.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{stage.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { icon: GraduationCap, title: 'For students', text: 'Build identity, record academics, prove competency, target a career, and produce application-ready documents.' },
            { icon: Target, title: 'For advisers', text: 'Monitor completion, review submitted credentials, and see where development plans stall — using real system data.' },
            { icon: Database, title: 'For the institution', text: 'A shared schema, role-based access, activity logs and reports built on records, not fabricated analytics.' },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl border border-line bg-surface p-6 shadow-card">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas-soft text-teal-700 shadow-soft">
                <card.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold text-ink">{card.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{card.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="modes" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
          <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Deployment</p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">Two supported modes, honestly labelled.</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                This demo is running in <strong className="text-ink">{runtime?.mode === 'server' ? 'server mode' : 'static mode'}</strong>.
              </p>
              <div className="mt-5 space-y-3">
                <div className="rounded-2xl border border-line bg-canvas-soft/60 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink"><MonitorCog className="h-4 w-4" /> Static mode — GitHub Pages</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    Runs entirely in the browser and stores records in local storage. No server, database or API key required. Data is not shared
                    between browsers or devices, and demo authentication is not secure.
                  </p>
                </div>
                <div className="rounded-2xl border border-line bg-canvas-soft/60 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink"><Database className="h-4 w-4" /> Server mode — Express + SQLite</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    Server-side sessions, hashed passwords, role enforcement and shared persistence. The same interface and algorithms, with records
                    that follow the student across devices.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex flex-col justify-between gap-6 rounded-2xl bg-canvas-soft/70 p-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-subtle">What it will not do</p>
                <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
                  {[
                    'Invent grades, certificates, projects or experience.',
                    'Label self-reported credentials as verified.',
                    'Call the career alignment algorithm scientifically validated.',
                    'Hide its calculation steps behind a black box.',
                  ].map((item) => (
                    <li key={item} className="flex gap-2">
                      <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[11px] leading-relaxed text-ink-subtle">{DISCLAIMER}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to="/register"><Button size="sm" icon={ArrowRight}>Create your profile</Button></Link>
                  <Link to="/login"><Button size="sm" variant="secondary">Sign in</Button></Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
