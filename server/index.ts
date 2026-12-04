import express, { type NextFunction, type Request, type Response } from 'express';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { authenticate, actorFromUser, createSession, destroySession, hashPassword, logActivity, validateEmail, validatePassword, verifyPassword } from './auth';
import { seedIfEmpty } from './seed';
import { findOne, insertRow, rowById, selectRows, updateRow, deleteRow, decodeRow, hydrateQuestions, saveQuestionOptions, initialiseSchema } from './store';
import { SCHEMA } from './schema';
import type { ResourceName } from '../src/services/resources';
import { isResourceName } from '../src/services/resources';
import { runServerAction } from './actions';
import { HttpError } from './errors';
import { fileStorage } from './storage';
import { validateRegistration } from '../src/shared/registration';

const app = express();
const PORT = Number(process.env.PORT || 8787);
const DEMO_MODE = process.env.DEMO_MODE ? process.env.DEMO_MODE === 'true' : process.env.NODE_ENV !== 'production';
const PUBLIC_PORTFOLIO = true;

app.disable('x-powered-by');
app.use(express.json({ limit: '5mb' }));

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowed = (process.env.CORS_ORIGIN || '').split(',').map((entry) => entry.trim()).filter(Boolean);
  if (origin && (allowed.length === 0 || allowed.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

function bearer(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim();
}

function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const actor = authenticate(bearer(req));
  if (!actor) {
    next(new HttpError('Your session has expired. Please sign in again.', 401));
    return;
  }
  (req as Request & { actor: typeof actor }).actor = actor;
  next();
}

function actorOf(req: Request) {
  return (req as Request & { actor: ReturnType<typeof authenticate> }).actor!;
}

function userIdFromEmail(email: string): Record<string, unknown> | undefined {
  const rows = selectRows('users') as Record<string, unknown>[];
  return rows.find((row) => String(row.email).toLowerCase() === email.toLowerCase());
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'profumes-api', demoMode: DEMO_MODE, publicPortfolio: PUBLIC_PORTFOLIO });
});

app.get('/api/config', (_req, res) => {
  res.json({ demoMode: DEMO_MODE, publicPortfolioSupported: PUBLIC_PORTFOLIO, dataMode: 'server' });
});

// ----------------------------------------------------------------- auth
app.post('/api/auth/signin', (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw new HttpError('Email and password are required.', 422);
    }
    const user = userIdFromEmail(email.trim());
    if (!user || !verifyPassword(password, String(user.password_hash ?? ''))) {
      throw new HttpError('Email or password is incorrect.', 401);
    }
    if (user.status === 'suspended') throw new HttpError('This account is suspended. Contact your administrator.', 403);
    const session = createSession(String(user.id));
    const actor = actorFromUser(user);
    logActivity(actor, 'Signed in', 'sessions', session.token.slice(0, 8), 'Password sign-in.');
    res.json({ token: session.token, expiresAt: session.expiresAt, user: actor });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/signup', (req, res, next) => {
  try {
    const payload = req.body ?? {};
    const { email, password, firstName, lastName, institution, course, userType, graduationYear, employmentStatus } = payload;
    if (!validateEmail(email)) throw new HttpError('Enter a valid email address.', 422);
    // Validate the whole payload so classification fields cannot be dropped by destructuring.
    const registrationError = validateRegistration({
      ...payload,
      password: String(password ?? ''),
    });
    if (registrationError) throw new HttpError(registrationError, 422);
    if (userIdFromEmail(email)) throw new HttpError('An account with this email already exists.', 409);
    const userId = `usr_${randomBytes(8).toString('hex')}`;
    const profileId = `stu_${randomBytes(8).toString('hex')}`;
    insertRow('users', {
      id: userId,
      email: email.trim().toLowerCase(),
      password_hash: hashPassword(password),
      role: 'student',
      name: `${firstName.trim()} ${lastName.trim()}`,
      status: 'active',
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    });
    insertRow('studentProfiles', {
      id: profileId,
      userId,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      contactEmail: email.trim().toLowerCase(),
      institution: institution.trim(),
      course: course.trim(),
      yearLevel: 4,
      userType,
      graduationYear: userType === 'graduate' ? Number(graduationYear) : null,
      employmentStatus: userType === 'graduate' ? employmentStatus : null,
      careerInterests: [],
      technicalSkills: [],
      softSkills: [],
      updatedAt: new Date().toISOString(),
    });
    insertRow('portfolioSettings', {
      id: `ps_${randomBytes(8).toString('hex')}`,
      studentId: profileId,
      headline: `${course.trim()} student`,
      theme: 'classic',
      sectionVisibility: {
        profile: true,
        summary: true,
        education: true,
        competencies: true,
        projects: true,
        certifications: true,
        career: true,
        softSkills: true,
      },
      isPublic: false,
      slug: `${firstName}-${lastName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      updatedAt: new Date().toISOString(),
    });
    const session = createSession(userId);
    const user = rowById('users', userId) as Record<string, unknown>;
    const actor = actorFromUser(user);
    logActivity(actor, 'Registered student account', 'users', userId, 'Self-service registration.');
    res.status(201).json({ token: session.token, user: actor });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/signout', requireAuth, (req, res, next) => {
  try {
    destroySession(bearer(req));
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.get('/api/auth/session', requireAuth, (req, res) => {
  res.json({ user: actorOf(req) });
});

app.post('/api/demo/signin', (req, res, next) => {
  try {
    if (!DEMO_MODE) throw new HttpError('Demo sign-in is disabled on this deployment.', 403);
    const role = req.body?.role === 'admin' ? 'admin' : 'student';
    const email = role === 'admin' ? 'admin@profumes.demo' : 'alex.reyes@student.profumes.demo';
    const user = userIdFromEmail(email);
    if (!user) throw new HttpError('Demo accounts are not seeded on this deployment.', 404);
    const session = createSession(String(user.id));
    const actor = actorFromUser(user);
    logActivity(actor, 'Signed in with demo access', 'sessions', session.token.slice(0, 8), 'Demo mode sign-in.');
    res.json({ token: session.token, user: actor });
  } catch (error) {
    next(error);
  }
});

// ----------------------------------------------------------------- resources
const ADMIN_ONLY_READ: ResourceName[] = ['sessions', 'activityLogs'];

function scopedWhere(resource: ResourceName, actor: { role: string; id: string; studentId: string | null }, requested: Record<string, unknown>) {
  const def = SCHEMA[resource];
  const where: Record<string, unknown> = { ...requested };
  if (actor.role === 'admin') return where;
  if (ADMIN_ONLY_READ.includes(resource)) throw new HttpError('Administrator access is required.', 403);
  if (resource === 'users') return { ...where, id: actor.id };
  if (def.sharedRead) return where;
  if (def.ownerKind === 'studentId') return { ...where, studentId: actor.studentId };
  if (def.ownerKind === 'userId') return { ...where, userId: actor.id };
  return where;
}

function studentMaySee(
  resource: ResourceName,
  actor: { role: string; id: string; studentId: string | null },
  row: Record<string, unknown>,
): boolean {
  if (actor.role === 'admin') return true;
  if (resource === 'users') return row.id === actor.id;
  const def = SCHEMA[resource];
  if (def.sharedRead) return true;
  if (def.ownerKind === 'studentId') return row.studentId === actor.studentId;
  if (def.ownerKind === 'userId') return row.userId === actor.id;
  if (def.ownerKind === 'attemptId') {
    const attempt = findOne('assessmentAttempts', { id: row.attemptId });
    return Boolean(attempt && attempt.studentId === actor.studentId);
  }
  if (def.ownerKind === 'requestId') {
    const request = findOne('supportRequests', { id: row.requestId });
    return Boolean(request && request.studentId === actor.studentId);
  }
  return false;
}

function parseJsonParam(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== 'string' || !value) return undefined;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

app.get('/api/resources/:resource', requireAuth, (req, res, next) => {
  try {
    const resource = req.params.resource;
    if (!isResourceName(resource)) throw new HttpError('Unknown resource.', 404);
    const actor = actorOf(req)!;
    const where = scopedWhere(resource, actor, parseJsonParam(req.query.where) ?? {});
    const search = parseJsonParam(req.query.search) as { fields: string[]; term: string } | undefined;
    const rows = selectRows(resource, {
      where,
      search,
      orderBy: typeof req.query.orderBy === 'string' ? req.query.orderBy : undefined,
      direction: req.query.direction === 'desc' ? 'desc' : 'asc',
      limit: req.query.limit ? Number(req.query.limit) : undefined,
    }).filter((row) => studentMaySee(resource, actor, row));

    if (resource === 'questions') {
      res.json(hydrateQuestions(rows).map((row) => decodeRow('questions', row)));
      return;
    }
    res.json(rows.map((row) => decodeRow(resource, row)));
  } catch (error) {
    next(error);
  }
});

app.get('/api/resources/:resource/:id', requireAuth, (req, res, next) => {
  try {
    const resource = req.params.resource;
    if (!isResourceName(resource)) throw new HttpError('Unknown resource.', 404);
    const actor = actorOf(req)!;
    const row = rowById(resource, req.params.id);
    if (!row) throw new HttpError('Record not found.', 404);
    if (!studentMaySee(resource, actor, row)) throw new HttpError('You do not have access to this record.', 403);
    if (resource === 'questions') {
      const hydrated = hydrateQuestions([row])[0];
      res.json(decodeRow('questions', hydrated));
      return;
    }
    res.json(decodeRow(resource, row));
  } catch (error) {
    next(error);
  }
});

function sanitizeStudentPayload(
  resource: ResourceName,
  payload: Record<string, unknown>,
  actor: { role: string; id: string; studentId: string | null },
): Record<string, unknown> {
  const def = SCHEMA[resource];
  const clean: Record<string, unknown> = {};
  for (const column of Object.keys(def.columns)) {
    if (column === 'id' || def.hidden?.includes(column)) continue;
    if (actor.role === 'student' && def.adminColumns?.includes(column)) continue;
    if (column in payload) clean[column] = payload[column];
  }
  if (actor.role === 'student') {
    if (def.owner && def.owner !== 'attemptId' && def.owner !== 'requestId') {
      clean[def.owner] = def.ownerKind === 'userId' ? actor.id : actor.studentId;
    }
    if (resource === 'certifications' || resource === 'grades') {
      clean.status = 'pending';
      clean.verifiedBy = null;
      clean.verifiedAt = null;
      if (resource === 'grades') clean.enteredBy = actor.id;
      if (resource === 'certifications') {
        clean.reviewedBy = null;
        clean.reviewedAt = null;
        clean.reviewNotes = null;
      }
    }
    if (resource === 'portfolioSettings') clean.isPublic = false;
  }
  return clean;
}

function mayWrite(resource: ResourceName, actor: { role: string }): boolean {
  if (actor.role === 'admin') return true;
  const def = SCHEMA[resource];
  return Boolean(def.studentWrite || def.studentPendingWrite);
}

function ownsRow(
  resource: ResourceName,
  actor: { role: string; id: string; studentId: string | null },
  row: Record<string, unknown>,
): boolean {
  if (actor.role === 'admin') return true;
  const def = SCHEMA[resource];
  if (def.ownerKind === 'studentId') return row.studentId === actor.studentId;
  if (def.ownerKind === 'userId') return row.userId === actor.id;
  if (def.ownerKind === 'requestId') {
    const request = findOne('supportRequests', { id: row.requestId });
    return Boolean(request && request.studentId === actor.studentId);
  }
  return false;
}

app.post('/api/resources/:resource', requireAuth, (req, res, next) => {
  try {
    const resource = req.params.resource;
    if (!isResourceName(resource)) throw new HttpError('Unknown resource.', 404);
    const actor = actorOf(req)!;
    if (!mayWrite(resource, actor)) throw new HttpError(`Students may not modify ${resource}.`, 403);
    const def = SCHEMA[resource];
    const body = (req.body ?? {}) as Record<string, unknown>;
    const payload = sanitizeStudentPayload(resource, body, actor);
    const id = String(payload.id || `${resource.slice(0, 3)}_${randomBytes(8).toString('hex')}`);
    const record: Record<string, unknown> = { id, ...payload };
    if (resource === 'questions') {
      const created = insertRow(resource, record);
      saveQuestionOptions(id, body.options);
      res.status(201).json(decodeRow(resource, hydrateQuestions([created])[0]));
      return;
    }
    if (def.columns.createdAt && !record.createdAt) record.createdAt = new Date().toISOString();
    const created = insertRow(resource, record);
    logActivity(actor, `Created ${resource}`, resource, id, 'Created through the API.');
    res.status(201).json(decodeRow(resource, created));
  } catch (error) {
    next(error);
  }
});

app.patch('/api/resources/:resource/:id', requireAuth, (req, res, next) => {
  try {
    const resource = req.params.resource;
    if (!isResourceName(resource)) throw new HttpError('Unknown resource.', 404);
    const actor = actorOf(req)!;
    if (!mayWrite(resource, actor)) throw new HttpError(`Students may not modify ${resource}.`, 403);
    const existing = rowById(resource, req.params.id);
    if (!existing) throw new HttpError('Record not found.', 404);
    if (!ownsRow(resource, actor, existing)) throw new HttpError('You do not have access to this record.', 403);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const payload = sanitizeStudentPayload(resource, body, actor);
    if (resource === 'questions') {
      const updated = updateRow(resource, req.params.id, payload);
      if (body.options !== undefined) saveQuestionOptions(req.params.id, body.options);
      res.json(decodeRow(resource, hydrateQuestions([updated])[0]));
      return;
    }
    const updated = updateRow(resource, req.params.id, payload);
    logActivity(actor, `Updated ${resource}`, resource, req.params.id, 'Updated through the API.');
    res.json(decodeRow(resource, updated));
  } catch (error) {
    next(error);
  }
});

app.delete('/api/resources/:resource/:id', requireAuth, (req, res, next) => {
  try {
    const resource = req.params.resource;
    if (!isResourceName(resource)) throw new HttpError('Unknown resource.', 404);
    const actor = actorOf(req)!;
    if (!mayWrite(resource, actor)) throw new HttpError(`Students may not modify ${resource}.`, 403);
    const existing = rowById(resource, req.params.id);
    if (!existing) throw new HttpError('Record not found.', 404);
    if (!ownsRow(resource, actor, existing)) throw new HttpError('You do not have access to this record.', 403);
    deleteRow(resource, req.params.id);
    logActivity(actor, `Deleted ${resource}`, resource, req.params.id, 'Deleted through the API.');
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

// ----------------------------------------------------------------- actions
app.post('/api/actions/:name', requireAuth, async (req, res, next) => {
  try {
    const result = await runServerAction(req.params.name, req.body ?? {}, actorOf(req)!);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// ----------------------------------------------------------------- uploads
app.post('/api/uploads', requireAuth, (req, res, next) => {
  try {
    const { filename, contentType, base64 } = req.body ?? {};
    if (typeof base64 !== 'string') throw new HttpError('File data is required.', 422);
    if (typeof contentType !== 'string') throw new HttpError('File type is required.', 422);
    const saved = fileStorage.save({ filename: String(filename ?? 'evidence'), contentType, base64 });
    logActivity(actorOf(req)!, 'Uploaded evidence file', 'certifications', null, `${saved.bytes} bytes stored.`);
    res.status(201).json(saved);
  } catch (error) {
    next(error);
  }
});

// ----------------------------------------------------------------- public portfolio
app.get('/api/public/portfolio/:slug', (req, res, next) => {
  try {
    if (!PUBLIC_PORTFOLIO) throw new HttpError('Public portfolios are disabled.', 404);
    const settings = findOne('portfolioSettings', { slug: req.params.slug });
    if (!settings || !settings.isPublic) throw new HttpError('Portfolio not found or not shared.', 404);
    const profile = findOne('studentProfiles', { id: settings.studentId });
    if (!profile) throw new HttpError('Portfolio not found.', 404);
    const domains = selectRows('competencyDomains').map((row) => decodeRow('competencyDomains', row));
    const competencies = selectRows('studentCompetencies', { where: { studentId: profile.id } })
      .map((row) => decodeRow('studentCompetencies', row))
      .filter((row) => Number(row.computedLevel) > 0)
      .map((row) => ({
        domain: domains.find((domain) => domain.id === row.domainId)?.name ?? row.domainId,
        level: Number(row.computedLevel),
        color: domains.find((domain) => domain.id === row.domainId)?.color ?? '#0c91f0',
      }));
    const projects = selectRows('projects', { where: { studentId: profile.id } })
      .map((row) => decodeRow('projects', row))
      .filter((row) => row.status === 'completed')
      .map((row) => ({
        title: row.title,
        description: row.description,
        technologies: row.technologies,
        contribution: row.contribution,
        githubUrl: row.githubUrl,
        liveUrl: row.liveUrl,
        completionDate: row.completionDate,
      }));
    const certifications = selectRows('certifications', { where: { studentId: profile.id } })
      .map((row) => decodeRow('certifications', row))
      .filter((row) => row.status === 'verified')
      .map((row) => ({ name: row.name, issuer: row.issuer, issueDate: row.issueDate }));
    const achievements = selectRows('achievements', { where: { studentId: profile.id } }).map((row) =>
      decodeRow('achievements', row),
    );
    const preference = selectRows('careerPreferences', { where: { studentId: profile.id, isCurrent: 1 } })[0];
    const career = preference ? decodeRow('careerRoles', rowById('careerRoles', String(preference.careerId)) ?? {}) : null;
    const validationRows = selectRows('careerValidationResults', {
      where: { studentId: profile.id },
      orderBy: 'createdAt',
      direction: 'desc',
      limit: 1,
    });
    const validation = validationRows[0] ? decodeRow('careerValidationResults', validationRows[0]) : null;

    res.json({
      settings: decodeRow('portfolioSettings', settings),
      profile: {
        firstName: profile.firstName,
        lastName: profile.lastName,
        institution: profile.institution,
        course: profile.course,
        yearLevel: profile.yearLevel,
        professionalSummary: profile.professionalSummary,
        technicalSkills: profile.technicalSkills,
        softSkills: profile.softSkills,
        photoUrl: profile.photoUrl,
      },
      competencies,
      projects,
      certifications,
      achievements,
      career: career ? { title: career.title, description: career.description } : null,
      validation: validation ? { score: validation.score, classification: validation.classification } : null,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

app.use('/uploads', express.static(resolve(process.cwd(), process.env.UPLOAD_DIR || 'server/uploads'), { dotfiles: 'deny' }));

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  console.error('[profumes-api]', error);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

initialiseSchema();
const seeded = seedIfEmpty();
if (seeded.seeded) console.log('[profumes-api] Seeded demonstration data.');

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[profumes-api] Listening on http://0.0.0.0:${PORT}`);
  console.log(`[profumes-api] Demo mode: ${DEMO_MODE ? 'enabled' : 'disabled'}`);
});
