import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Camera, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useAuth, errorMessage } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { dataAdapter } from '../../services';
import { Alert, Button, Card, CardHeader, Field, Input, PageHeader, Select, Spinner, Textarea } from '../../components/ui';
import { formatDate, initials } from '../../lib/utils';
import { EMPLOYMENT_OPTIONS, USER_TYPE_LABELS, userTypeOf } from '../../shared/userType';
import type { EmploymentStatus, UserType } from '../../types';

interface ProfileForm {
  firstName: string;
  lastName: string;
  contactEmail: string;
  phone: string;
  address: string;
  institution: string;
  course: string;
  userType: UserType;
  graduationYear: number;
  employmentStatus: EmploymentStatus;
  academicHistory: string;
  professionalSummary: string;
  careerObjective: string;
  careerInterests: string;
  technicalSkills: string;
  technicalInterests: string;
  softSkills: string;
  strengths: string;
  photoUrl: string;
}

const toList = (value: string) =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

export default function StudentProfile() {
  const { data, loading, refresh } = useWorkspace();
  const { user, refreshSession, runtime } = useAuth();
  const { push } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!data?.profile) return;
    const profile = data.profile;
    setForm({
      firstName: profile.firstName,
      lastName: profile.lastName,
      contactEmail: profile.contactEmail,
      phone: profile.phone ?? '',
      address: profile.address ?? '',
      institution: profile.institution,
      course: profile.course,
      userType: userTypeOf(profile),
      graduationYear: profile.graduationYear ?? new Date().getFullYear() - 1,
      employmentStatus: profile.employmentStatus ?? 'seeking',
      academicHistory: profile.academicHistory ?? '',
      professionalSummary: profile.professionalSummary ?? '',
      careerObjective: profile.careerObjective ?? '',
      careerInterests: (profile.careerInterests ?? []).join(', '),
      technicalSkills: (profile.technicalSkills ?? []).join(', '),
      technicalInterests: (profile.technicalInterests ?? []).join(', '),
      softSkills: (profile.softSkills ?? []).join(', '),
      strengths: (profile.strengths ?? []).join(', '),
      photoUrl: profile.photoUrl ?? '',
    });
  }, [data?.profile]);

  if (loading || !data || !form) return <Spinner label="Loading your profile" />;

  const set = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) =>
    setForm((current) => (current ? { ...current, [key]: value } : current));

  const handleSave = async () => {
    setError(null);
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('First and last name are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail)) {
      setError('A valid contact email is required.');
      return;
    }
    setSaving(true);
    try {
      await dataAdapter.runAction('profile.save', {
        patch: {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          contactEmail: form.contactEmail.trim(),
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          institution: form.institution.trim(),
          course: form.course.trim(),
          yearLevel: 4,
          userType: form.userType,
          graduationYear: form.userType === 'graduate' ? Number(form.graduationYear) : null,
          employmentStatus: form.userType === 'graduate' ? form.employmentStatus : null,
          academicHistory: form.academicHistory.trim() || null,
          professionalSummary: form.professionalSummary.trim() || null,
          careerObjective: form.careerObjective.trim() || null,
          careerInterests: toList(form.careerInterests),
          technicalSkills: toList(form.technicalSkills),
          technicalInterests: toList(form.technicalInterests),
          softSkills: toList(form.softSkills),
          strengths: toList(form.strengths),
          photoUrl: form.photoUrl || null,
        },
      });
      await Promise.all([refresh(), refreshSession()]);
      push('Profile updated.', 'success');
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const handlePhoto = async (file: File | undefined) => {
    if (!file || !dataAdapter.uploadFile) return;
    setUploading(true);
    try {
      const result = await dataAdapter.uploadFile(file);
      set('photoUrl', result.url);
      push('Photo uploaded. Save the profile to apply it.', 'success');
    } catch (uploadError) {
      push(errorMessage(uploadError), 'error');
    } finally {
      setUploading(false);
    }
  };

  const displayName = `${form.firstName} ${form.lastName}`.trim() || user?.name || '';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={USER_TYPE_LABELS[form.userType]}
        title={form.userType === 'graduate' ? 'Graduate professional profile' : 'Fourth-year student profile'}
        description={
          form.userType === 'graduate'
            ? 'Your completed degree, evidence and career direction feed your resume, portfolio and professional assessment. You control what the public portfolio shows.'
            : 'This information feeds your resume, portfolio and career validation. You control what the public portfolio shows.'
        }
        actions={<Button icon={Save} loading={saving} onClick={() => void handleSave()}>Save profile</Button>}
      />

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Personal information" description="Editable by you. Institution and course can be corrected by the registrar." />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-4">
              {form.photoUrl ? (
                <img src={form.photoUrl} alt={`${displayName} profile`} className="h-16 w-16 rounded-full object-cover ring-2 ring-white shadow" />
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-canvas-soft font-display text-lg font-semibold text-ink-muted">
                  {initials(displayName)}
                </span>
              )}
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(event) => void handlePhoto(event.target.files?.[0])}
                />
                <Button variant="secondary" size="sm" icon={Camera} loading={uploading} onClick={() => fileRef.current?.click()}>
                  Upload photo
                </Button>
                <p className="mt-1 text-[11px] text-ink-subtle">
                  {runtime?.mode === 'server' ? 'Up to 3 MB. Stored by the server file adapter.' : 'Demo: images up to 1.5 MB stay in browser storage.'}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" required>
                <Input value={form.firstName} onChange={(event) => set('firstName', event.target.value)} />
              </Field>
              <Field label="Last name" required>
                <Input value={form.lastName} onChange={(event) => set('lastName', event.target.value)} />
              </Field>
              <Field label="Contact email" required>
                <Input type="email" value={form.contactEmail} onChange={(event) => set('contactEmail', event.target.value)} />
              </Field>
              <Field label="Phone">
                <Input value={form.phone} onChange={(event) => set('phone', event.target.value)} placeholder="Optional" />
              </Field>
            </div>

            <Field label="Address">
              <Input value={form.address} onChange={(event) => set('address', event.target.value)} placeholder="City, country" />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Institution" required>
                <Input value={form.institution} onChange={(event) => set('institution', event.target.value)} />
              </Field>
              <Field label="Course / program" required>
                <Input value={form.course} onChange={(event) => set('course', event.target.value)} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Classification" required hint="selects your dashboard and assessment">
                <Select value={form.userType} onChange={(event) => set('userType', event.target.value as UserType)}>
                  <option value="fourth_year">{USER_TYPE_LABELS.fourth_year}</option>
                  <option value="graduate">{USER_TYPE_LABELS.graduate}</option>
                </Select>
              </Field>
              {form.userType === 'graduate' ? (
                <Field label="Year degree completed" required>
                  <Input
                    type="number"
                    min={1980}
                    max={new Date().getFullYear()}
                    value={form.graduationYear}
                    onChange={(event) => set('graduationYear', Number(event.target.value))}
                  />
                </Field>
              ) : (
                <Field label="Year level" hint="fourth-year accounts are fixed at Year 4">
                  <Input value="Year 4" disabled readOnly />
                </Field>
              )}
            </div>

            {form.userType === 'graduate' ? (
              <Field label="Employment status" hint="optional context — no work experience is required">
                <Select value={form.employmentStatus} onChange={(event) => set('employmentStatus', event.target.value as EmploymentStatus)}>
                  {EMPLOYMENT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Select>
              </Field>
            ) : null}
          </div>
        </Card>

        <Card>
          <CardHeader title="Record verification" description="Where your profile data comes from." />
          <div className="space-y-3 p-5 text-sm">
            <div className="flex items-start justify-between gap-3 rounded-lg border border-line p-3">
              <div>
                <p className="font-medium text-ink">Personal details & skills</p>
                <p className="text-xs text-ink-subtle">Student-entered</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                <UserRound className="h-3 w-3" /> You
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-lg border border-line p-3">
              <div>
                <p className="font-medium text-ink">Grade records</p>
                <p className="text-xs text-ink-subtle">Registrar-verified records are marked separately on the academic page.</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                <ShieldCheck className="h-3 w-3" /> Registrar
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 rounded-lg border border-line p-3">
              <div>
                <p className="font-medium text-ink">Competencies</p>
                <p className="text-xs text-ink-subtle">Only assessment, project, certification or administrator evidence raises a level.</p>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                <BadgeCheck className="h-3 w-3" /> Evidence
              </span>
            </div>
            <p className="pt-1 text-xs leading-relaxed text-ink-subtle">
              Profile last updated {formatDate(data.profile?.updatedAt)}. Self-declared technical skills are shown to you and
              included in your portfolio, but they never count as verified competency evidence.
            </p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Professional profile" description="Used in your resume and public portfolio." />
        <div className="space-y-4 p-5">
          <Field label="Professional summary" hint={`${form.professionalSummary.length}/600`}>
            <Textarea
              rows={4}
              maxLength={600}
              value={form.professionalSummary}
              onChange={(event) => set('professionalSummary', event.target.value)}
              placeholder="What you build, how you work, and the direction you are heading."
            />
          </Field>
          <Field label="Professional objective" hint="one or two sentences · shown on your resume">
            <Textarea
              rows={2}
              maxLength={320}
              value={form.careerObjective}
              onChange={(event) => set('careerObjective', event.target.value)}
              placeholder="Seeking an internship in software development where I can apply my React and SQL coursework."
            />
          </Field>
          <Field label="Academic history">
            <Textarea
              rows={3}
              value={form.academicHistory}
              onChange={(event) => set('academicHistory', event.target.value)}
              placeholder="Scholarships, honours, relevant coursework or academic milestones."
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Career interests" hint="comma separated">
              <Textarea rows={3} value={form.careerInterests} onChange={(event) => set('careerInterests', event.target.value)} placeholder="Frontend Developer, Data Analyst" />
            </Field>
            <Field label="Technical skills" hint="self-declared, comma separated">
              <Textarea rows={3} value={form.technicalSkills} onChange={(event) => set('technicalSkills', event.target.value)} placeholder="React, SQL, Linux" />
            </Field>
            <Field label="Technical interests" hint="what you want to learn next">
              <Textarea rows={3} value={form.technicalInterests} onChange={(event) => set('technicalInterests', event.target.value)} placeholder="Cloud infrastructure, machine learning" />
            </Field>
            <Field label="Soft skills" hint="comma separated">
              <Textarea rows={3} value={form.softSkills} onChange={(event) => set('softSkills', event.target.value)} placeholder="Communication, mentoring" />
            </Field>
            <Field label="Personal strengths" hint="comma separated">
              <Textarea rows={3} value={form.strengths} onChange={(event) => set('strengths', event.target.value)} placeholder="Detail-oriented, calm under deadlines" />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button icon={Save} loading={saving} onClick={() => void handleSave()}>Save profile</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
