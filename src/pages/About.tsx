import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  ClipboardCheck,
  Compass,
  FileText,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Badge, Button, Card } from '../components/ui';
import { APP_CAPSTONE, APP_NAME, APP_TAGLINE } from '../shared/constants';

const objectives = [
  {
    icon: ClipboardCheck,
    title: 'Measure capability honestly',
    text: 'Score what a person can demonstrate through a structured assessment, then keep self-declared skills, projects, credentials and administrator verification as separate evidence categories.',
  },
  {
    icon: Compass,
    title: 'Make career direction explainable',
    text: 'Compare evidenced competencies against the requirements of real IT roles, show the gaps, and explain every factor in the alignment score instead of producing an unexplained number.',
  },
  {
    icon: Sparkles,
    title: 'Turn gaps into development',
    text: 'Generate a tiered development plan from the gaps that actually exist, and credit progress only when the completion criteria for an activity are met.',
  },
  {
    icon: FileText,
    title: 'Produce application-ready documents',
    text: 'Build a résumé in three layouts and a portfolio with section-level visibility, generated from records the person entered — never from invented achievements.',
  },
];

const outcomes = [
  'A professional profile that states a direction and supports it with evidence.',
  'A competency profile with domain-level scores and the formula behind each one.',
  'A shortlist of IT roles with alignment indicators and named gaps.',
  'A development plan tied to those gaps, with measurable completion criteria.',
  'A résumé and portfolio that can be defended in an interview.',
];

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />

      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0" aria-hidden>
          <div className="absolute -left-24 top-0 h-80 w-80 rounded-full bg-brand-400/15 blur-3xl" />
          <div className="absolute -right-16 top-16 h-72 w-72 rounded-full bg-teal-400/15 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <Badge tone="brand">About {APP_NAME}</Badge>
          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
            A professional record built from evidence, not adjectives.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            {APP_CAPSTONE} It exists because IT students are usually asked to prove their capability with a
            one-page résumé and a list of technologies they have heard of. {APP_NAME} replaces that with structured
            records, an explainable assessment and documents generated from both.
          </p>
          <p className="mt-3 text-sm font-semibold text-teal-700">{APP_TAGLINE}</p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link to="/register"><Button icon={ArrowRight}>Create an account</Button></Link>
            <Link to="/journey"><Button variant="secondary">See the student journey</Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Background</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">Why the system was built</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-muted">
              <p>
                Academic records show what a student was graded on. They do not show what the student can build, how they
                diagnose an unfamiliar problem, or whether their target role is realistic given their current evidence.
                Employers ask for the second set; institutions usually publish the first.
              </p>
              <p>
                {APP_NAME} keeps both in one place. Grades remain grade records. Competencies are scored separately and
                linked to their evidence. Career alignment shows its reasoning. The résumé and portfolio are outputs of the
                record, so they cannot drift away from it.
              </p>
              <p>
                The project began as a capstone for an IT programme and has been extended into a working platform for two
                populations: students in their final year, and graduates who have already completed the degree.
              </p>
            </div>
          </div>
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-brand-600" />
              <h2 className="font-display text-lg font-semibold text-ink">Who it is for</h2>
            </div>
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-line bg-canvas-soft/50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <GraduationCap className="h-4 w-4 text-brand-600" /> Fourth-Year IT Student
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Completing a four-year IT degree. Uses the academic-to-professional workflow: current academic records,
                  competency diagnostic, internship and project evidence, career exploration, résumé and portfolio.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-canvas-soft/50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <BriefcaseBusiness className="h-4 w-4 text-teal-600" /> IT Graduate
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Has completed an IT degree, employed or not. Uses the graduate professional assessment, records the
                  completed degree and any work or independent evidence, and is never required to enter a current semester.
                </p>
              </div>
              <p className="text-xs leading-relaxed text-ink-subtle">
                Lower year levels cannot self-register. Historic records without a classification remain usable and are
                treated as fourth-year students until an administrator corrects them.
              </p>
            </div>
          </Card>
        </div>
      </section>

      <section className="border-y border-line bg-canvas-soft/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Objectives</p>
          <h2 className="mt-2 max-w-2xl font-display text-2xl font-semibold tracking-tight text-ink">
            Four problems the platform is designed to solve
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {objectives.map((objective) => (
              <div key={objective.title} className="rounded-2xl border border-line bg-surface p-5 shadow-card">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-canvas-soft text-brand-600">
                  <objective.icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-3 font-display text-base font-semibold text-ink">{objective.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{objective.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Expected outcomes</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
              What a user should be able to do afterwards
            </h2>
            <ul className="mt-5 space-y-3">
              {outcomes.map((outcome) => (
                <li key={outcome} className="flex gap-2.5 text-sm leading-relaxed text-ink-muted">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                  {outcome}
                </li>
              ))}
            </ul>
          </div>
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-teal-600" />
              <h2 className="font-display text-lg font-semibold text-ink">What it does not claim</h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-muted">
              <li>It does not replace academic advising, career counselling or an employer's hiring judgement.</li>
              <li>It does not verify a credential unless an administrator has explicitly marked it verified.</li>
              <li>It does not treat an assessment score as a permanent statement about a person.</li>
              <li>It does not describe the alignment algorithm as scientifically validated.</li>
            </ul>
            <div className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-ink-subtle">
              <p className="flex items-center gap-1.5 font-semibold text-ink-soft"><BookOpen className="h-3.5 w-3.5" /> Documentation</p>
              <p className="mt-1">
                The repository README documents the architecture, algorithms, data modes and test commands. Algorithm
                formulas are also shown inside the application next to their results.
              </p>
            </div>
          </Card>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
