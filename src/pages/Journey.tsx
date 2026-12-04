import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BriefcaseBusiness,
  ClipboardCheck,
  Compass,
  FileText,
  FolderKanban,
  GraduationCap,
  Sparkles,
  Target,
  UserRound,
} from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { Badge, Button, Card } from '../components/ui';

const steps = [
  { icon: UserRound, title: 'Create an account', text: 'Email and password registration. Choose your classification — fourth-year IT student or IT graduate — and the fields that follow change accordingly.' },
  { icon: GraduationCap, title: 'Complete the classification-specific profile', text: 'Students record institution, programme and objective. Graduates record the completed degree, graduation year, employment status and professional summary. No current-semester fields are required of graduates.' },
  { icon: ClipboardCheck, title: 'Take the right assessment', text: 'Fourth-year students take the ten-domain competency diagnostic. Graduates take the fifteen-dimension professional readiness assessment.' },
  { icon: Target, title: 'Read the results', text: 'Overall and per-domain scores, the level behind each score, and the formula used. Nothing is hidden behind a single unexplained number.' },
  { icon: Compass, title: 'Identify strengths and gaps', text: 'Strong domains are separated from weak ones. Career validation adds the specific requirements you do not yet meet.' },
  { icon: Sparkles, title: 'Choose a direction', text: 'Explore IT roles, compare alignment, and select the role you want to validate against your evidence.' },
  { icon: BriefcaseBusiness, title: 'Build the development plan', text: 'A tiered plan generated from the gaps that exist, with completion criteria so progress means something.' },
  { icon: FolderKanban, title: 'Add evidence', text: 'Projects, internships, work experience, certifications and achievements — each recorded with what it demonstrates.' },
  { icon: FileText, title: 'Generate the résumé', text: 'Choose a layout, toggle sections, and export through print to PDF. Empty sections are omitted.' },
  { icon: Award, title: 'Publish the portfolio', text: 'Choose a slug and which sections are public. Share only what you are prepared to defend.' },
];

const tracks = [
  {
    icon: GraduationCap,
    label: 'Fourth-Year IT Student',
    tone: 'brand' as const,
    focus: 'Academic-to-professional transition',
    points: [
      'Current academic records and unit-weighted averages',
      'Ten-domain competency diagnostic with internship and project evidence',
      'Career exploration for entry-level IT roles',
      'Résumé and portfolio aimed at internships and first roles',
      'Development plan that closes gaps before graduation',
    ],
  },
  {
    icon: BriefcaseBusiness,
    label: 'IT Graduate',
    tone: 'teal' as const,
    focus: 'Professional readiness and specialisation',
    points: [
      'Completed degree, graduation year and employment context',
      'Fifteen-dimension professional assessment with evidence provenance',
      'Employment is optional; academic and independent evidence still count',
      'Career specialisation and readiness indicators',
      'Gap analysis for the role you are actually targeting',
    ],
  },
];

export default function JourneyPage() {
  return (
    <div className="min-h-screen">
      <PublicHeader />

      <section className="border-b border-line">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <Badge tone="brand">Student journey</Badge>
          <h1 className="mt-4 max-w-3xl text-balance font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
            Ten stages, from account creation to a portfolio you can defend.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            The journey is the same platform for both populations, but not the same experience. Classification decides
            which profile fields, dashboard and assessment you receive, and what “ready” means for you.
          </p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link to="/register"><Button icon={ArrowRight}>Start the journey</Button></Link>
            <Link to="/platform"><Button variant="secondary">See the modules</Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <ol className="relative grid gap-4 sm:grid-cols-2">
          {steps.map((step, index) => (
            <li key={step.title} className="relative rounded-2xl border border-line bg-surface p-5 shadow-card">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-canvas-soft text-brand-600">
                  <step.icon className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-display text-[11px] font-bold uppercase tracking-[0.16em] text-brand-600">
                    Stage {String(index + 1).padStart(2, '0')}
                  </p>
                  <h2 className="mt-1 font-display text-base font-semibold text-ink">{step.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{step.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-line bg-canvas-soft/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-600">Two tracks</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
            The same platform, shaped by where you are
          </h2>
          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            {tracks.map((track) => (
              <Card key={track.label} className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <track.icon className="h-5 w-5 text-brand-600" />
                    <h3 className="font-display text-lg font-semibold text-ink">{track.label}</h3>
                  </div>
                  <Badge tone={track.tone}>{track.focus}</Badge>
                </div>
                <ul className="mt-4 space-y-2.5">
                  {track.points.map((point) => (
                    <li key={point} className="flex gap-2 text-sm leading-relaxed text-ink-muted">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" aria-hidden />
                      {point}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">The assessment difference</h2>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
              <tr>
                <th className="px-4 py-3 font-semibold">Aspect</th>
                <th className="px-4 py-3 font-semibold">Fourth-year diagnostic</th>
                <th className="px-4 py-3 font-semibold">Graduate assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[
                ['Focus', 'Academic capability and readiness to enter the profession', 'Applied professional readiness and specialisation'],
                ['Dimensions', '10 IT competency domains', '15 professional dimensions'],
                ['Evidence recorded', 'Capability and level of independence', 'Where the capability was demonstrated (coursework, academic project, independent work, employment)'],
                ['Employment required', 'No', 'No — never penalised for having none'],
                ['Feeds', 'Competency profile, career matching, development plan', 'Professional readiness, core-domain evidence, career specialisation'],
                ['Scoring', 'Same documented weighted engine', 'Same documented weighted engine'],
              ].map(([aspect, student, graduate]) => (
                <tr key={aspect}>
                  <td className="px-4 py-3 text-xs font-semibold text-ink">{aspect}</td>
                  <td className="px-4 py-3 text-xs leading-relaxed text-ink-muted">{student}</td>
                  <td className="px-4 py-3 text-xs leading-relaxed text-ink-muted">{graduate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-ink-subtle">
          Both instruments are versioned. Published versions are frozen, so a result taken today can still be reproduced
          after the questionnaire is revised.
        </p>
      </section>

      <PublicFooter />
    </div>
  );
}
