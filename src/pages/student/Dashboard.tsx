import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  Compass,
  FileText,
  FolderKanban,
  GraduationCap,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useAuth } from '../../contexts/AuthContext';
import { Alert, Badge, Button, Card, CardHeader, EmptyState, ProgressBar, Ring, Spinner, StatCard } from '../../components/ui';
import { ComparisonChart, DomainBarChart, TrendLine } from '../../components/charts';
import { PROFICIENCY_LEVELS, DISCLAIMER } from '../../shared/constants';
import { formatDate, relativeTime } from '../../lib/utils';
import { EMPLOYMENT_LABELS, USER_TYPE_LABELS, userTypeOf } from '../../shared/userType';

export default function StudentDashboard() {
  const { user, runtime } = useAuth();
  const { data, loading, academic, portfolio, development, preferredCareer, latestValidation, latestResult, matches, planActivities } = useWorkspace();

  if (loading || !data) return <Spinner label="Loading your development record" />;

  const profile = data.profile;
  const currentYear = data.years.find((year) => year.isCurrent);
  const currentSemester = data.semesters.find((semester) => semester.isCurrent);
  const evidencedDomains = data.competencies.filter((competency) => competency.computedLevel > 0);
  const completedProjects = data.projects.filter((project) => project.status === 'completed');
  const verifiedCerts = data.certifications.filter((certification) => certification.status === 'verified');
  const pendingGrades = data.grades.filter((grade) => grade.status === 'pending');
  const assessmentComplete = data.attempts.length > 0;
  const highPriorityGaps = data.gaps.filter((gap) => gap.gap > 0).sort((a, b) => (a.priority === 'high' ? -1 : 1)).slice(0, 3);
  const nextActivities = planActivities.filter((activity) => activity.status !== 'completed').slice(0, 3);
  const domainById = new Map(data.domains.map((domain) => [domain.id, domain]));
  const isGraduate = userTypeOf(profile) === 'graduate';
  const professionalScores = (latestResult?.domainScores ?? []).filter((score) => score.questionsTotal > 0);
  const strongestDimension = [...professionalScores].sort((a, b) => b.percentage - a.percentage)[0] ?? null;
  const weakestDimension = [...professionalScores].sort((a, b) => a.percentage - b.percentage)[0] ?? null;

  const recent = [
    ...data.attempts.map((attempt) => ({
      at: attempt.submittedAt ?? attempt.startedAt,
      label: `${attempt.assessmentType === 'post' ? 'Post' : 'Pre'}-assessment completed`,
      detail: `${attempt.overallScore}% · level ${attempt.overallLevel}`,
      icon: ClipboardCheck,
    })),
    ...data.projects.map((project) => ({
      at: project.createdAt,
      label: 'Project recorded',
      detail: project.title,
      icon: FolderKanban,
    })),
    ...data.certifications.map((certification) => ({
      at: certification.createdAt,
      label: `Certification ${certification.status}`,
      detail: certification.name,
      icon: Award,
    })),
  ]
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, 5);

  const TrendIcon = academic.trendDirection === 'up' ? TrendingUp : academic.trendDirection === 'down' ? TrendingDown : Activity;

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-panel px-5 py-6 text-white sm:px-7 sm:py-7">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_10%,rgba(31,174,155,0.25),transparent_45%)]" aria-hidden />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-300">
              {isGraduate
                ? `IT Graduate · ${profile?.graduationYear ? `Class of ${profile.graduationYear}` : USER_TYPE_LABELS.graduate}`
                : `${currentYear?.name ?? 'Academic year'} · ${currentSemester?.label ?? 'Semester'}`}
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">
              Welcome back, {profile?.firstName ?? user?.name?.split(' ')[0] ?? 'student'}.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/70">
              {profile
                ? isGraduate
                  ? `${profile.course} · ${profile.institution}${profile.employmentStatus ? ` · ${EMPLOYMENT_LABELS[profile.employmentStatus]}` : ''}`
                  : `${profile.course} · Year ${profile.yearLevel} · ${profile.institution}`
                : 'Complete your profile to personalise this dashboard.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/app/assessment">
                <Button size="sm" variant="teal" icon={ClipboardCheck}>
                  {isGraduate
                    ? assessmentComplete ? 'Review or retake professional assessment' : 'Start professional assessment'
                    : assessmentComplete ? 'Reassess competencies' : 'Start competency assessment'}
                </Button>
              </Link>
              <Link to="/app/career-validation">
                <Button size="sm" variant="secondary" className="border-white/20 bg-white/10 text-white hover:bg-white/20" icon={Target}>
                  Career validation
                </Button>
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-5 rounded-xl border border-white/10 bg-white/5 px-5 py-4">
            <Ring value={portfolio.percent} size={92} label="Portfolio" onPanel />
            <div className="text-xs text-white/70">
              <p className="font-semibold text-white">{portfolio.completeCount} of {portfolio.totalCount} sections</p>
              <p className="mt-1 max-w-[10rem] leading-relaxed text-ink-subtle">
                {portfolio.percent >= 80 ? 'Almost ready to share.' : 'Add evidence to complete more sections.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {isGraduate ? (
        <Card className="border-brand-200/70">
          <CardHeader
            title="Graduate professional profile"
            description="Built from your graduate assessment and records. Employment is optional; evidence is what counts."
            action={<Badge tone="brand">{USER_TYPE_LABELS.graduate}</Badge>}
          />
          <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Degree completed</p>
              <p className="mt-1 text-sm font-semibold text-ink">{profile?.course ?? '—'}</p>
              <p className="text-xs text-ink-muted">
                {profile?.institution}
                {profile?.graduationYear ? ` · ${profile.graduationYear}` : ''}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Employment status</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {profile?.employmentStatus ? EMPLOYMENT_LABELS[profile.employmentStatus] : 'Not recorded'}
              </p>
              <p className="text-xs text-ink-muted">No work experience is required to use PROFUMES.</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Professional assessment</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {latestResult ? `${latestResult.overallScore}% overall` : 'Not taken yet'}
              </p>
              <p className="text-xs text-ink-muted">
                {professionalScores.length > 0 ? `${professionalScores.length} of 15 dimensions scored` : '15 professional dimensions'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Development focus</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {weakestDimension ? domainById.get(weakestDimension.domainId)?.name ?? 'Under review' : 'Take the assessment'}
              </p>
              <p className="text-xs text-ink-muted">
                {strongestDimension
                  ? `Strongest: ${domainById.get(strongestDimension.domainId)?.name ?? '—'}`
                  : 'Results create your gap analysis.'}
              </p>
            </div>
          </div>
          {!assessmentComplete ? (
            <div className="px-5 pb-5">
              <Alert tone="info" title="Start with the graduate professional assessment">
                Fifteen dimensions cover technical proficiency, applied practice, documentation, communication, project
                evidence, certifications and career direction. Each answer records whether the capability came from
                coursework, an academic project, independent work or employment.
              </Alert>
            </div>
          ) : null}
        </Card>
      ) : !assessmentComplete ? (
        <Alert tone="info" title="Your competency profile is not started">
          The diagnostic takes about 10 minutes. It measures ten IT domains and produces explainable levels you can act on.
          Nothing is shared publicly, and self-declared skills are never treated as verified.
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cumulative average"
          value={academic.cumulativeAverage === null ? '—' : academic.cumulativeAverage.toFixed(2)}
          hint={academic.cumulativeAverage === null ? 'No verified grades yet' : academic.standing}
          icon={BookOpen}
          tone="brand"
        />
        <StatCard
          label={isGraduate ? 'Professional dimensions' : 'Competency domains'}
          value={isGraduate ? `${professionalScores.length} / 15` : `${evidencedDomains.length} / 10`}
          hint={latestResult ? `Latest assessment ${latestResult.overallScore}%` : 'Assessment not taken'}
          icon={ClipboardCheck}
          tone="teal"
        />
        <StatCard
          label="Projects & certifications"
          value={`${completedProjects.length} · ${verifiedCerts.length}`}
          hint={`${data.projects.length} project(s) recorded · ${data.certifications.length} certification(s)`}
          icon={FolderKanban}
          tone="navy"
        />
        <StatCard
          label="Preferred career"
          value={preferredCareer ? preferredCareer.title : 'Not selected'}
          hint={latestValidation ? `${latestValidation.classification} · ${latestValidation.score}%` : 'Validate a career to see alignment'}
          icon={Compass}
          tone="amber"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Academic performance trend"
            description="Unit-weighted semester averages from included records only."
            action={
              <Link to="/app/academics" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                Open records <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="px-4 pb-4 pt-2">
            {academic.semesterSummaries.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No academic records yet"
                description="Add your first semester grades to see semester and cumulative averages."
                action={<Link to="/app/academics"><Button size="sm">Add grades</Button></Link>}
              />
            ) : (
              <>
                <div className="mb-2 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                  <span className="flex items-center gap-1"><TrendIcon className="h-3.5 w-3.5 text-teal-600" /> {academic.trendDirection === 'insufficient' ? 'Trend needs two semester averages' : `Trend ${academic.trendDirection}`}</span>
                  <span>{academic.unitsEarned} unit(s) earned</span>
                  {pendingGrades.length > 0 ? <Badge tone="warning">{pendingGrades.length} pending verification</Badge> : null}
                </div>
                <TrendLine data={academic.trend.map((entry) => ({ label: entry.label, value: entry.average }))} />
              </>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Development progress" description={`${development.completed} of ${development.total} activities demonstrated`} />
          <div className="space-y-4 p-5">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
                <span>Plan completion</span>
                <span>{development.percent}%</span>
              </div>
              <ProgressBar value={development.percent} className="mt-1.5" />
            </div>
            {(['foundation', 'core', 'advanced'] as const).map((tier) => {
              const entry = development.byTier[tier];
              if (!entry) return null;
              return (
                <div key={tier}>
                  <div className="flex items-center justify-between text-xs font-medium capitalize text-ink-muted">
                    <span>{tier}</span>
                    <span>{entry.completed}/{entry.total}</span>
                  </div>
                  <ProgressBar value={(entry.completed / Math.max(1, entry.total)) * 100} tone="teal" className="mt-1 h-1.5" />
                </div>
              );
            })}
            {nextActivities.length > 0 ? (
              <div className="border-t border-line pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Next up</p>
                <ul className="mt-2 space-y-2">
                  {nextActivities.map((activity) => (
                    <li key={activity.id} className="text-xs text-ink-muted">
                      <span className="line-clamp-2 font-medium">{activity.title}</span>
                      <span className="text-ink-subtle">{domainById.get(activity.domainId)?.name} · {activity.tier}</span>
                    </li>
                  ))}
                </ul>
                <Link to="/app/development" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                  Open plan <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <p className="text-xs text-ink-subtle">No development activities yet. Validate a career to generate a plan from real gaps.</p>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Competency profile"
            description={latestResult ? `Latest assessment: ${formatDate(latestResult.createdAt)}` : 'Domain scores from your latest assessment'}
            action={<Link to="/app/assessment" className="text-xs font-semibold text-brand-700 hover:underline">Assessment</Link>}
          />
          <div className="px-3 pb-4 pt-2">
            <DomainBarChart
              data={evidencedDomains.map((competency) => {
                const domain = domainById.get(competency.domainId);
                const score = latestResult?.domainScores.find((entry) => entry.domainId === competency.domainId);
                return {
                  name: domain?.name ?? competency.domainId,
                  percentage: score?.percentage ?? competency.computedLevel * 25,
                  color: domain?.color,
                };
              })}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Career alignment comparison"
            description="Alignment indicators for careers you have evidence for."
            action={<Link to="/app/careers" className="text-xs font-semibold text-brand-700 hover:underline">Explore careers</Link>}
          />
          <div className="px-3 pb-4 pt-2">
            {matches.length === 0 ? (
              <EmptyState
                icon={Compass}
                title="No career comparison yet"
                description="Take the competency assessment, then explore careers to compare alignment."
                action={<Link to="/app/careers"><Button size="sm" variant="secondary">Career explorer</Button></Link>}
              />
            ) : (
              <ComparisonChart data={matches.slice(0, 6).map((match) => ({ name: match.career.title, score: match.score }))} />
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Career validation snapshot"
            description="Guidance, not a verdict. You keep the final choice."
            action={<Link to="/app/career-validation" className="text-xs font-semibold text-brand-700 hover:underline">Open validation</Link>}
          />
          <div className="p-5">
            {!preferredCareer ? (
              <EmptyState
                icon={Target}
                title="No preferred career selected"
                description="Explore IT roles and select the one you want to validate against your current profile."
                action={<Link to="/app/careers"><Button size="sm">Explore careers</Button></Link>}
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-[1fr_1.2fr]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Preferred career</p>
                  <p className="mt-1 font-display text-lg font-semibold text-ink">{preferredCareer.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{preferredCareer.description}</p>
                  {latestValidation ? (
                    <div className="mt-3 flex items-center gap-2">
                      <Badge tone={latestValidation.score >= 80 ? 'success' : latestValidation.score >= 65 ? 'brand' : latestValidation.score >= 45 ? 'warning' : 'danger'}>
                        {latestValidation.classification}
                      </Badge>
                      <span className="text-sm font-semibold text-ink">{latestValidation.score}%</span>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs font-medium text-amber-700">No validation result yet.</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Areas requiring improvement</p>
                  {highPriorityGaps.length === 0 ? (
                    <p className="mt-2 text-sm text-teal-700">No open gaps recorded for this career.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {highPriorityGaps.map((gap) => (
                        <li key={gap.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-xs">
                          <span className="font-medium text-ink-soft">{domainById.get(gap.domainId)?.name}</span>
                          <span className="text-ink-muted">Level {gap.currentLevel} → {gap.requiredLevel}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-[11px] leading-relaxed text-ink-subtle">{DISCLAIMER}</p>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent activity" description="Latest records you added or updated." />
          <div className="p-5">
            {recent.length === 0 ? (
              <p className="text-sm text-ink-subtle">No activity recorded yet.</p>
            ) : (
              <ol className="space-y-3">
                {recent.map((entry, index) => (
                  <li key={`${entry.label}-${index}`} className="flex gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-canvas-soft text-ink-muted">
                      <entry.icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink">{entry.label}</p>
                      <p className="truncate text-xs text-ink-muted">{entry.detail}</p>
                      <p className="text-[11px] text-ink-subtle">{relativeTime(entry.at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700"><Trophy className="h-5 w-5" /></span>
          <div>
            <p className="text-sm font-semibold text-ink">{verifiedCerts.length} verified certification(s)</p>
            <p className="text-xs text-ink-subtle">{data.certifications.filter((entry) => entry.status === 'pending').length} awaiting review</p>
          </div>
        </Card>
        <Link to="/app/resume" className="block">
          <Card className="flex items-center gap-3 p-4 transition hover:border-brand-300">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><FileText className="h-5 w-5" /></span>
            <div>
              <p className="text-sm font-semibold text-ink">Portfolio {portfolio.percent}% complete</p>
              <p className="text-xs text-ink-subtle">Open the resume builder and section visibility</p>
            </div>
          </Card>
        </Link>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><GraduationCap className="h-5 w-5" /></span>
          <div>
            <p className="text-sm font-semibold text-ink">{PROFICIENCY_LEVELS[latestResult?.overallLevel ?? 0].short} overall</p>
            <p className="text-xs text-ink-subtle">Assessment-demonstrated level</p>
          </div>
        </Card>
      </div>

      {runtime?.mode === 'static' ? (
        <p className="rounded-lg border border-dashed border-line-strong bg-surface px-4 py-3 text-xs leading-relaxed text-ink-muted">
          Static demo mode: these figures come from records stored in this browser. Nothing is synchronised to another device,
          and the seeded student is demonstration data.
        </p>
      ) : null}
    </div>
  );
}
