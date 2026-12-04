import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BriefcaseBusiness, Eye, EyeOff, GraduationCap, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth, errorMessage } from '../contexts/AuthContext';
import { Alert, Button, Card, Field, Input, Select } from '../components/ui';
import { validateRegistration } from '../shared/registration';
import { EMPLOYMENT_OPTIONS, USER_TYPE_LABELS } from '../shared/userType';
import type { EmploymentStatus, UserType } from '../types';
import { cn } from '../lib/utils';

const courses = [
  'BS Information Technology',
  'BS Computer Science',
  'BS Information Systems',
  'BS Computer Engineering',
  'Associate in Computer Technology',
  'Other IT-related program',
];

export default function RegisterPage() {
  const { register, runtime } = useAuth();
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    institution: '',
    course: courses[0],
    userType: 'fourth_year' as UserType,
    graduationYear: currentYear - 1,
    employmentStatus: 'seeking' as EmploymentStatus,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const validationError = validateRegistration({
      email: form.email.trim(),
      password: form.password,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      institution: form.institution.trim(),
      course: form.course,
      userType: form.userType,
      graduationYear: form.graduationYear,
      employmentStatus: form.employmentStatus,
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    setSubmitting(true);
    try {
      await register({
        email: form.email.trim(),
        password: form.password,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        institution: form.institution.trim(),
        course: form.course,
        yearLevel: 4,
        userType: form.userType,
        graduationYear: form.userType === 'graduate' ? Number(form.graduationYear) : null,
        employmentStatus: form.userType === 'graduate' ? form.employmentStatus : null,
      });
      navigate('/app', { replace: true });
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  const isGraduate = form.userType === 'graduate';

  return (
    <div className="min-h-screen bg-canvas-soft/60 px-4 py-10 sm:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-strong text-teal-300">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold text-ink">PROFUMES</span>
          </Link>
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>
        </div>

        <div className="mt-6">
          <h1 className="font-display text-3xl font-semibold text-ink">Create your PROFUMES account</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            For fourth-year IT students and IT graduates. Your classification selects the profile fields, dashboard and
            assessment you receive. Administrator accounts are provisioned separately by the institution.
          </p>
        </div>

        <Card className="mt-6 p-6 sm:p-8">
          {error ? <div className="mb-5"><Alert tone="danger">{error}</Alert></div> : null}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <fieldset>
              <legend className="text-sm font-semibold text-ink">I am a…</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {(['fourth_year', 'graduate'] as UserType[]).map((type) => {
                  const selected = form.userType === type;
                  const Icon = type === 'graduate' ? BriefcaseBusiness : UserRound;
                  return (
                    <button
                      key={type}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => set('userType', type)}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition',
                        selected ? 'border-brand-500 bg-brand-50/70 shadow-soft' : 'border-line bg-surface hover:border-brand-200',
                      )}
                    >
                      <span className={cn('mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg', selected ? 'bg-brand-600 text-white' : 'bg-canvas-soft text-ink-muted')}>
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-ink">{USER_TYPE_LABELS[type]}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                          {type === 'fourth_year'
                            ? 'Currently completing a four-year IT degree.'
                            : 'Already completed an IT degree, employed or not.'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" required>
                <Input required value={form.firstName} onChange={(event) => set('firstName', event.target.value)} autoComplete="given-name" />
              </Field>
              <Field label="Last name" required>
                <Input required value={form.lastName} onChange={(event) => set('lastName', event.target.value)} autoComplete="family-name" />
              </Field>
            </div>

            <Field label="Email address" required hint="used to sign in">
              <Input type="email" required value={form.email} onChange={(event) => set('email', event.target.value)} autoComplete="email" placeholder="you@institution.edu" />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Institution" required>
                <Input required value={form.institution} onChange={(event) => set('institution', event.target.value)} placeholder="Northbridge Institute of Technology" />
              </Field>
              <Field label="Course / program" required>
                <Select value={form.course} onChange={(event) => set('course', event.target.value)}>
                  {courses.map((course) => <option key={course} value={course}>{course}</option>)}
                </Select>
              </Field>
            </div>

            {isGraduate ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Year degree completed" required hint="used for your graduate profile">
                  <Input
                    type="number"
                    required
                    min={1980}
                    max={currentYear}
                    value={form.graduationYear}
                    onChange={(event) => set('graduationYear', Number(event.target.value))}
                  />
                </Field>
                <Field label="Employment status" required hint="no work experience is required">
                  <Select value={form.employmentStatus} onChange={(event) => set('employmentStatus', event.target.value as EmploymentStatus)}>
                    {EMPLOYMENT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </Select>
                </Field>
              </div>
            ) : (
              <Alert tone="info">
                Fourth-year accounts are recorded as Year 4. No current-semester fields are required to register; you can add
                academic records later.
              </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Password" required hint="8+ characters, letter and number">
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(event) => set('password', event.target.value)}
                    autoComplete="new-password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-subtle hover:text-ink"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>
              <Field label="Confirm password" required>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={form.confirmPassword}
                  onChange={(event) => set('confirmPassword', event.target.value)}
                  autoComplete="new-password"
                />
              </Field>
            </div>

            <Alert tone="info">
              {runtime?.mode === 'static'
                ? 'Static demo mode: this account and its records live only in this browser. There is no email verification, and local storage is not a secure account system.'
                : 'Server mode: your account is stored with a salted scrypt password hash. Email delivery is not configured on this deployment, so verification email and password-reset email are unavailable.'}
            </Alert>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-ink-subtle">
                <ShieldCheck className="h-3.5 w-3.5" /> Passwords are never stored in plain text.
              </p>
              <Button type="submit" loading={submitting}>Create account</Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
