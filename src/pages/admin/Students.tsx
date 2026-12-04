import { useMemo, useState } from 'react';
import { Ban, BookOpen, ChevronRight, ClipboardCheck, Compass, GraduationCap, Play, Search, ShieldCheck, Users } from 'lucide-react';
import { useAdminData, academicFor, latestValidationFor, portfolioFor, preferredCareerFor, studentUsers } from '../../hooks/useAdminData';
import { useToast } from '../../contexts/ToastContext';
import { errorMessage } from '../../contexts/AuthContext';
import { dataAdapter } from '../../services';
import { PROFICIENCY_LEVELS } from '../../shared/constants';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  SearchInput,
  Select,
  Spinner,
  Tabs,
} from '../../components/ui';
import { formatDate } from '../../lib/utils';
import { USER_TYPE_LABELS, userTypeOf } from '../../shared/userType';
import type { StudentProfile, User } from '../../types';

type DetailTab = 'overview' | 'academics' | 'assessment' | 'career' | 'development';

export default function AdminStudents() {
  const { data, loading, error, reload } = useAdminData();
  const { push } = useToast();
  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('all');
  const [userType, setUserType] = useState('all');
  const [status, setStatus] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>('overview');
  const [statusTarget, setStatusTarget] = useState<{ user: User; next: 'active' | 'suspended' } | null>(null);
  const [busy, setBusy] = useState(false);

  const courses = useMemo(() => [...new Set((data?.profiles ?? []).map((profile) => profile.course))].sort(), [data]);

  const rows = useMemo(() => {
    if (!data) return [];
    return studentUsers(data)
      .map((user) => {
        const profile = data.profiles.find((entry) => entry.userId === user.id);
        if (!profile) return null;
        return {
          user,
          profile,
          academic: academicFor(data, profile.id),
          portfolio: portfolioFor(data, profile),
          career: preferredCareerFor(data, profile.id),
          validation: latestValidationFor(data, profile.id),
          assessmentCount: data.attempts.filter((attempt) => attempt.studentId === profile.id).length,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .filter((entry) => {
        if (course !== 'all' && entry.profile.course !== course) return false;
        if (userType !== 'all' && userTypeOf(entry.profile) !== userType) return false;
        if (status !== 'all' && entry.user.status !== status) return false;
        if (search) {
          const haystack = `${entry.profile.firstName} ${entry.profile.lastName} ${entry.user.email} ${entry.profile.course}`.toLowerCase();
          if (!haystack.includes(search.toLowerCase())) return false;
        }
        return true;
      });
  }, [data, search, course, userType, status]);

  if (loading || !data) return <Spinner label="Loading student accounts" />;
  if (error) return <EmptyState icon={Users} title="Could not load students" description={error} />;

  const selected = selectedId
    ? data.profiles.find((profile) => profile.id === selectedId) ?? null
    : null;
  const selectedUser = selected ? data.users.find((user) => user.id === selected.userId) ?? null : null;

  const changeStatus = async () => {
    if (!statusTarget) return;
    setBusy(true);
    try {
      await dataAdapter.runAction('account.status', { userId: statusTarget.user.id, status: statusTarget.next });
      await reload();
      push(statusTarget.next === 'active' ? 'Account reactivated.' : 'Account suspended and sessions revoked.', 'success');
      setStatusTarget(null);
    } catch (statusError) {
      push(errorMessage(statusError), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student management"
        title="Students"
        description="Search and inspect student records, monitor development, and suspend accounts where authorised."
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name or email" className="lg:col-span-2" />
          <Select value={course} onChange={(event) => setCourse(event.target.value)}>
            <option value="all">All courses</option>
            {courses.map((entry) => <option key={entry} value={entry}>{entry}</option>)}
          </Select>
          <Select value={userType} onChange={(event) => setUserType(event.target.value)}>
            <option value="all">All classifications</option>
            <option value="fourth_year">{USER_TYPE_LABELS.fourth_year}</option>
            <option value="graduate">{USER_TYPE_LABELS.graduate}</option>
          </Select>
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>
        </div>
        <p className="mt-3 text-xs text-ink-subtle">{rows.length} student record(s) in this view · {data.profiles.length} total profiles.</p>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          {rows.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={Search} title="No students match these filters" description="Clear the search or adjust course, classification and status." />
            </div>
          ) : (
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
                <tr>
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Program</th>
                  <th className="px-4 py-3 font-semibold">Average</th>
                  <th className="px-4 py-3 font-semibold">Assessment</th>
                  <th className="px-4 py-3 font-semibold">Preferred career</th>
                  <th className="px-4 py-3 font-semibold">Portfolio</th>
                  <th className="px-4 py-3 font-semibold">Account</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map(({ user, profile, academic, portfolio, career, assessmentCount }) => (
                  <tr key={profile.id} className="hover:bg-canvas-soft/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-strong text-[11px] font-semibold text-white">
                          {profile.firstName[0]}{profile.lastName[0]}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-ink">{profile.firstName} {profile.lastName}</p>
                          <p className="text-[11px] text-ink-subtle">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      {profile.course}
                      <span className="mt-0.5 block text-[11px] text-ink-subtle">
                        {userTypeOf(profile) === 'graduate'
                          ? `Graduate${profile.graduationYear ? ` · ${profile.graduationYear}` : ''}`
                          : 'Year 4'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {academic.cumulativeAverage === null ? <span className="text-ink-subtle">No verified average</span> : <span className="font-semibold text-ink">{academic.cumulativeAverage}</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">{assessmentCount} attempt(s)</td>
                    <td className="px-4 py-3 text-xs text-ink-muted">{career?.title ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="w-24">
                        <ProgressBar value={portfolio.percent} className="h-1.5" />
                        <span className="text-[10px] text-ink-subtle">{portfolio.percent}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={user.status === 'active' ? 'success' : 'danger'}>{user.status}</Badge>
                      {user.email.endsWith('.demo') ? <Badge tone="warning" className="ml-1">demo</Badge> : null}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => { setSelectedId(profile.id); setTab('overview'); }}>Inspect</Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={user.status === 'active' ? Ban : Play}
                          className={user.status === 'active' ? 'text-rose-600 hover:bg-rose-50' : 'text-teal-700 hover:bg-teal-50'}
                          onClick={() => setStatusTarget({ user, next: user.status === 'active' ? 'suspended' : 'active' })}
                          aria-label={user.status === 'active' ? 'Suspend account' : 'Reactivate account'}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected ? `${selected.firstName} ${selected.lastName}` : 'Student'}
        description={
          selected
            ? `${USER_TYPE_LABELS[userTypeOf(selected)]} · ${selected.course}${userTypeOf(selected) === 'graduate' && selected.graduationYear ? ` · ${selected.graduationYear}` : ''} · ${selected.institution}`
            : undefined
        }
        size="xl"
      >
        {selected && selectedUser ? (
          <div className="space-y-4">
            <Tabs
              active={tab}
              onChange={setTab}
              tabs={[
                { key: 'overview', label: 'Overview' },
                { key: 'academics', label: 'Academics' },
                { key: 'assessment', label: 'Assessment' },
                { key: 'career', label: 'Career' },
                { key: 'development', label: 'Development' },
              ]}
            />

            {tab === 'overview' ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3 rounded-lg border border-line p-3 text-xs">
                  <p className="font-semibold text-ink">Account</p>
                  <p className="flex justify-between text-ink-muted"><span>Email</span><span className="text-ink">{selectedUser.email}</span></p>
                  <p className="flex justify-between text-ink-muted"><span>Status</span><Badge tone={selectedUser.status === 'active' ? 'success' : 'danger'}>{selectedUser.status}</Badge></p>
                  <p className="flex justify-between text-ink-muted"><span>Created</span><span className="text-ink">{formatDate(selectedUser.createdAt)}</span></p>
                  <p className="flex justify-between text-ink-muted"><span>Last sign-in</span><span className="text-ink">{formatDate(selectedUser.lastLoginAt)}</span></p>
                  <p className="flex justify-between text-ink-muted"><span>Classification</span><span className="text-ink">{USER_TYPE_LABELS[userTypeOf(selected)]}</span></p>
                  <p className="flex justify-between text-ink-muted"><span>Account type</span><span className="text-ink">{selectedUser.email.endsWith('.demo') ? 'Seeded demo account' : 'Registered account'}</span></p>
                </div>
                <div className="space-y-3 rounded-lg border border-line p-3 text-xs">
                  <p className="font-semibold text-ink">Profile</p>
                  <p className="text-ink-muted">{selected.professionalSummary || 'No professional summary recorded.'}</p>
                  <p className="text-ink-muted"><span className="font-medium text-ink-soft">Career interests:</span> {selected.careerInterests.join(', ') || '—'}</p>
                  <p className="text-ink-muted"><span className="font-medium text-ink-soft">Technical skills:</span> {selected.technicalSkills.join(', ') || '—'}</p>
                  <p className="text-ink-muted"><span className="font-medium text-ink-soft">Soft skills:</span> {selected.softSkills.join(', ') || '—'}</p>
                </div>
              </div>
            ) : null}

            {tab === 'academics' ? (
              <div className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-3">
                  {[
                    { label: 'Cumulative average', value: academicFor(data, selected.id).cumulativeAverage ?? '—' },
                    { label: 'Units earned', value: academicFor(data, selected.id).unitsEarned },
                    { label: 'Pending records', value: data.grades.filter((grade) => grade.studentId === selected.id && grade.status === 'pending').length },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-lg bg-canvas-soft px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-ink-subtle">{stat.label}</p>
                      <p className="mt-0.5 text-lg font-semibold text-ink">{stat.value}</p>
                    </div>
                  ))}
                </div>
                <div className="overflow-hidden rounded-lg border border-line">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-canvas-soft/70 uppercase tracking-wide text-ink-subtle">
                      <tr><th className="px-3 py-2">Subject</th><th className="px-3 py-2">Period</th><th className="px-3 py-2">Grade</th><th className="px-3 py-2">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {data.grades.filter((grade) => grade.studentId === selected.id).map((grade) => {
                        const subject = data.subjects.find((entry) => entry.id === grade.subjectId);
                        const semester = data.semesters.find((entry) => entry.id === grade.semesterId);
                        return (
                          <tr key={grade.id}>
                            <td className="px-3 py-2 text-ink-soft">{subject?.code} — {subject?.title}</td>
                            <td className="px-3 py-2 text-ink-muted">{semester?.label}</td>
                            <td className="px-3 py-2 font-semibold text-ink">{grade.gradeValue ?? '—'}</td>
                            <td className="px-3 py-2"><Badge tone={grade.status === 'verified' ? 'success' : grade.status === 'pending' ? 'warning' : 'danger'}>{grade.status}</Badge></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {tab === 'assessment' ? (
              <div className="space-y-3">
                {data.attempts.filter((attempt) => attempt.studentId === selected.id).length === 0 ? (
                  <p className="text-xs text-ink-subtle">This student has not taken an assessment.</p>
                ) : (
                  data.attempts.filter((attempt) => attempt.studentId === selected.id).map((attempt) => {
                    const result = data.results.find((entry) => entry.attemptId === attempt.id);
                    return (
                      <div key={attempt.id} className="rounded-lg border border-line p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-ink">{attempt.assessmentType}-assessment · version {attempt.questionnaireVersion}</span>
                          <Badge tone={attempt.overallScore >= 65 ? 'success' : 'warning'}>{attempt.overallScore}% · {PROFICIENCY_LEVELS[attempt.overallLevel].short}</Badge>
                        </div>
                        {result ? (
                          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                            {result.domainScores.map((score) => {
                              const domain = data.domains.find((entry) => entry.id === score.domainId);
                              return (
                                <div key={score.domainId} className="flex items-center justify-between text-[11px] text-ink-muted">
                                  <span>{domain?.name}</span>
                                  <span className="font-medium text-ink-soft">{score.percentage}% · L{score.level}</span>
                                </div>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                )}
                <div className="rounded-lg bg-canvas-soft p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-subtle">Evidence categories</p>
                  <div className="mt-1 grid grid-cols-2 gap-1 text-[11px] text-ink-muted sm:grid-cols-4">
                    <span>Self-declared: {data.competencies.filter((entry) => entry.studentId === selected.id && entry.selfLevel > 0).length}</span>
                    <span>Assessment: {data.competencies.filter((entry) => entry.studentId === selected.id && entry.assessmentLevel > 0).length}</span>
                    <span>Project: {data.competencies.filter((entry) => entry.studentId === selected.id && entry.projectLevel > 0).length}</span>
                    <span>Verified: {data.competencies.filter((entry) => entry.studentId === selected.id && entry.verifiedLevel > 0).length}</span>
                  </div>
                </div>
              </div>
            ) : null}

            {tab === 'career' ? (
              <div className="space-y-3 text-xs">
                <p className="text-ink-muted">Preferred career: <strong>{preferredCareerFor(data, selected.id)?.title ?? 'Not selected'}</strong></p>
                {data.validations.filter((entry) => entry.studentId === selected.id).length === 0 ? (
                  <p className="text-ink-subtle">No validation results recorded.</p>
                ) : (
                  data.validations.filter((entry) => entry.studentId === selected.id).map((validation) => (
                    <div key={validation.id} className="rounded-lg border border-line p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-ink">{data.careers.find((career) => career.id === validation.careerId)?.title}</span>
                        <Badge tone={validation.score >= 65 ? 'success' : validation.score >= 45 ? 'warning' : 'danger'}>{validation.classification} · {validation.score}%</Badge>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-subtle">{formatDate(validation.createdAt)} · {validation.algorithmVersion}</p>
                      <ul className="mt-2 space-y-1">
                        {validation.factors.map((factor) => (
                          <li key={factor.key} className="flex items-center justify-between text-[11px] text-ink-muted">
                            <span>{factor.label} ({Math.round(factor.weight * 100)}%)</span>
                            <span>{factor.score}% · {factor.status}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            ) : null}

            {tab === 'development' ? (
              <div className="space-y-2">
                {data.activities.filter((activity) => activity.studentId === selected.id).length === 0 ? (
                  <p className="text-xs text-ink-subtle">No development activities assigned.</p>
                ) : (
                  data.activities.filter((activity) => activity.studentId === selected.id).map((activity) => (
                    <div key={activity.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-xs">
                      <div>
                        <p className="font-medium text-ink">{activity.title}</p>
                        <p className="text-[11px] text-ink-subtle">{data.domains.find((domain) => domain.id === activity.domainId)?.name} · {activity.tier}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-ink-subtle">{activity.progressPct}%</span>
                        <Badge tone={activity.status === 'completed' ? 'success' : activity.status === 'in_progress' ? 'brand' : 'neutral'}>{activity.status}</Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <p className="text-[11px] text-ink-subtle">
                Portfolio completion {portfolioFor(data, selected).percent}% · {data.attempts.filter((attempt) => attempt.studentId === selected.id).length} assessment attempt(s)
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" icon={selectedUser.status === 'active' ? Ban : Play} onClick={() => setStatusTarget({ user: selectedUser, next: selectedUser.status === 'active' ? 'suspended' : 'active' })}>
                  {selectedUser.status === 'active' ? 'Suspend' : 'Reactivate'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>Close</Button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.next === 'suspended' ? 'Suspend this account?' : 'Reactivate this account?'}
        message={
          statusTarget?.next === 'suspended'
            ? `The student will be signed out immediately and cannot sign in. Records are kept intact, including assessment history and evidence.`
            : 'The student will be able to sign in and continue updating their records.'
        }
        confirmLabel={statusTarget?.next === 'suspended' ? 'Suspend account' : 'Reactivate account'}
        danger={statusTarget?.next === 'suspended'}
        loading={busy}
        onConfirm={() => void changeStatus()}
        onCancel={() => setStatusTarget(null)}
      />

      <Alert tone="info">
        Suspension revokes active sessions and blocks sign-in. It never deletes a student's academic or competency record, and it
        does not remove verification history.
      </Alert>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: GraduationCap, label: 'Profiles', value: data.profiles.length },
          { icon: ClipboardCheck, label: 'Assessment attempts', value: data.attempts.length },
          { icon: ShieldCheck, label: 'Verified certifications', value: data.certifications.filter((certification) => certification.status === 'verified').length },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-canvas-soft text-ink-muted"><item.icon className="h-4 w-4" /></span>
            <div><p className="text-lg font-semibold text-ink">{item.value}</p><p className="text-[11px] text-ink-subtle">{item.label}</p></div>
          </Card>
        ))}
      </div>
    </div>
  );
}
