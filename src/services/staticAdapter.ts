import type {
  Achievement,
  AssessmentAttempt,
  AssessmentResponse,
  AssessmentResult,
  CareerMatch,
  Certification,
  CompetencyEvidence,
  DevelopmentActivity,
  DevelopmentPlan,
  DevelopmentProgress,
  Grade,
  PortfolioSettings,
  Project,
  QuestionnaireSnapshot,
  QuestionnaireVersion,
  SkillGap,
  StudentCompetency,
  StudentProfile,
  SupportRequest,
  SystemSetting,
  User,
  ValidationWeights,
} from '../types';
import { uid, nowISO } from '../lib/utils';
import { ALGORITHM_VERSIONS, DEFAULT_VALIDATION_WEIGHTS, LEVEL_THRESHOLDS } from '../shared/constants';
import { computeAcademicPerformance, type AcademicPolicy } from '../algorithms/academic';
import { evaluateCompetencies, scoreAssessment } from '../algorithms/competency';
import { matchCareer } from '../algorithms/careerMatch';
import { validateCareer } from '../algorithms/careerValidation';
import { evaluateActivityCompletion } from '../algorithms/development';
import { buildActivityTemplates } from '../data/activityTemplates';
import { createSeedDatabase, DEMO_ACCOUNTS } from '../data/seed';
import {
  emptyDatabase,
  isResourceName,
  type ResourceItem,
  type ResourceName,
  type ResourceTypes,
  type SkillFolioDatabase,
} from './resources';
import {
  DataError,
  type ActionName,
  type ActionPayloads,
  type AuthUser,
  type DataAdapter,
  type RuntimeInfo,
  type QueryOptions,
  type SignUpInput,
} from './types';

/**
 * Static Mode adapter.
 *
 * Runs entirely in the browser and persists demo records to localStorage.
 * Passwords are stored as salted SHA-256 digests for demonstration only. This is
 * NOT production authentication: there is no server, no central revocation and
 * no protection against a user editing their own local storage.
 */

import { validateRegistration } from '../shared/registration';
import { migrateStaticDatabase } from './staticMigrations';
import { mapGraduateScoresToCore, withCoreMappedScores } from '../data/graduateAssessment';

const STORAGE_KEY = 'profumes.static.v1';
const SESSION_DAYS = 7;

interface PersistedState {
  version: 1;
  database: SkillFolioDatabase;
  credentials: Record<string, string>;
  sessionToken: string | null;
  createdAt: string;
}

const OWNER_FIELD: Partial<Record<ResourceName, string>> = {
  studentProfiles: 'userId',
  grades: 'studentId',
  assessmentAttempts: 'studentId',
  assessmentResponses: 'attemptId',
  assessmentResults: 'studentId',
  studentCompetencies: 'studentId',
  competencyEvidence: 'studentId',
  projects: 'studentId',
  certifications: 'studentId',
  achievements: 'studentId',
  careerPreferences: 'studentId',
  careerMatches: 'studentId',
  careerValidationResults: 'studentId',
  skillGaps: 'studentId',
  developmentPlans: 'studentId',
  developmentActivities: 'studentId',
  developmentProgress: 'studentId',
  postAssessmentResults: 'studentId',
  supportRequests: 'studentId',
  portfolioSettings: 'studentId',
};

/** Global catalogues every signed-in user may read in full. */
const SHARED_READ: ResourceName[] = [
  'academicYears',
  'semesters',
  'subjects',
  'gradingScales',
  'questionnaires',
  'questionnaireVersions',
  'questions',
  'answerOptions',
  'competencyDomains',
  'competencySkills',
  'careerRoles',
  'careerRequirements',
  'systemSettings',
];

/** Resources a student may write to (their own records only). */
const STUDENT_WRITE: ResourceName[] = [
  'studentProfiles',
  'projects',
  'certifications',
  'achievements',
  'supportRequests',
  'portfolioSettings',
  'grades',
];

function hashPassword(password: string, salt: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${salt}:${password}`);
  return crypto.subtle.digest('SHA-256', bytes).then((digest) =>
    Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join(''),
  );
}

function randomSalt(): string {
  return uid('s').replace('s_', '');
}

function validatePassword(password: string): void {
  if (password.length < 8) throw new DataError('Password must be at least 8 characters.', 422);
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new DataError('Password must contain at least one letter and one number.', 422);
  }
}

function emailLooksValid(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function matchesWhere(row: Record<string, unknown>, where?: QueryOptions['where']): boolean {
  if (!where) return true;
  return Object.entries(where).every(([key, value]) => value === undefined || row[key] === value);
}

function sortRows<T extends Record<string, unknown>>(rows: T[], orderBy?: string, direction: 'asc' | 'desc' = 'asc'): T[] {
  if (!orderBy) return rows;
  return [...rows].sort((left, right) => {
    const a = left[orderBy];
    const b = right[orderBy];
    if (a === b) return 0;
    if (a === null || a === undefined) return 1;
    if (b === null || b === undefined) return -1;
    const result = a > b ? 1 : -1;
    return direction === 'asc' ? result : -result;
  });
}

export class StaticAdapter implements DataAdapter {
  mode = 'static' as const;
  runtime = async (): Promise<RuntimeInfo> => ({
    mode: 'static',
    demoMode: true,
    publicPortfolioSupported: false,
    storageLabel: 'Browser local storage (demo)',
  });
  private state: PersistedState | null = null;
  private ready: Promise<void> | null = null;

  private async ensureReady(): Promise<void> {
    if (this.state) return;
    if (!this.ready) {
      this.ready = this.initialise();
    }
    await this.ready;
  }

  private async initialise(): Promise<void> {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed?.database) {
          this.state = parsed;
          if (migrateStaticDatabase(parsed.database)) this.persist();
          return;
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }

    const seed = createSeedDatabase();
    const credentials: Record<string, string> = {};
    for (const [userId, password] of Object.entries(seed.demoPasswords)) {
      const salt = randomSalt();
      credentials[userId] = `${salt}$${await hashPassword(password, salt)}`;
    }
    this.state = {
      version: 1,
      database: seed.tables,
      credentials,
      sessionToken: null,
      createdAt: nowISO(),
    };
    this.persist();
  }

  private persist(): void {
    if (!this.state) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      throw new DataError(
        'Local demo storage is full. Remove a few large attachments or reset demo data from Settings.',
        507,
      );
    }
  }

  getDatabase(): SkillFolioDatabase {
    if (!this.state) throw new DataError('Data store is not ready.', 500);
    return this.state.database;
  }

  // ---------------------------------------------------------------- session
  private currentUser(): AuthUser | null {
    if (!this.state?.sessionToken) return null;
    const session = this.state.database.sessions.find((entry) => entry.token === this.state?.sessionToken);
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() < Date.now()) return null;
    const user = this.state.database.users.find((entry) => entry.id === session.userId);
    if (!user || user.status !== 'active') return null;
    const profile = this.state.database.studentProfiles.find((entry) => entry.userId === user.id);
    return this.toAuthUser(user, profile);
  }

  private toAuthUser(user: User, profile?: StudentProfile): AuthUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      studentId: user.role === 'student' ? profile?.id ?? null : null,
      demo: user.email.endsWith('.demo'),
    };
  }

  private requireUser(): AuthUser {
    const user = this.currentUser();
    if (!user) throw new DataError('Your session has expired. Please sign in again.', 401);
    return user;
  }

  private requireStudent(): AuthUser & { studentId: string } {
    const user = this.requireUser();
    if (user.role !== 'student' || !user.studentId) throw new DataError('Student access is required.', 403);
    return user as AuthUser & { studentId: string };
  }

  private requireAdmin(): AuthUser {
    const user = this.requireUser();
    if (user.role !== 'admin') throw new DataError('Administrator access is required.', 403);
    return user;
  }

  private async createSession(userId: string): Promise<AuthUser> {
    await this.ensureReady();
    const state = this.state!;
    const token = uid('tok');
    state.database.sessions = state.database.sessions.filter((session) => session.userId !== userId);
    state.database.sessions.push({
      id: uid('ses'),
      userId,
      token,
      createdAt: nowISO(),
      expiresAt: new Date(Date.now() + SESSION_DAYS * 86400000).toISOString(),
    });
    state.sessionToken = token;
    const user = state.database.users.find((entry) => entry.id === userId)!;
    user.lastLoginAt = nowISO();
    const profile = state.database.studentProfiles.find((entry) => entry.userId === userId);
    this.persist();
    return this.toAuthUser(user, profile);
  }

  auth = {
    signIn: async (email: string, password: string): Promise<AuthUser> => {
      await this.ensureReady();
      const state = this.state!;
      const user = state.database.users.find((entry) => entry.email.toLowerCase() === email.trim().toLowerCase());
      if (!user) throw new DataError('Email or password is incorrect.', 401);
      if (user.status === 'suspended') throw new DataError('This account is suspended. Contact your administrator.', 403);
      const stored = state.credentials[user.id];
      if (!stored) throw new DataError('Email or password is incorrect.', 401);
      const [salt, digest] = stored.split('$');
      const candidate = await hashPassword(password, salt);
      if (candidate !== digest) throw new DataError('Email or password is incorrect.', 401);
      return this.createSession(user.id);
    },

    signUp: async (input: SignUpInput): Promise<AuthUser> => {
      await this.ensureReady();
      return this.runAction<AuthUser>('student.register', input as unknown as Record<string, unknown>);
    },

    demoSignIn: async (role: 'student' | 'admin'): Promise<AuthUser> => {
      await this.ensureReady();
      return this.runAction<AuthUser>('demo.signin', { role });
    },

    signOut: async (): Promise<void> => {
      await this.ensureReady();
      const state = this.state!;
      if (state.sessionToken) {
        state.database.sessions = state.database.sessions.filter((session) => session.token !== state.sessionToken);
      }
      state.sessionToken = null;
      this.persist();
    },

    getSession: async (): Promise<AuthUser | null> => {
      await this.ensureReady();
      return this.currentUser();
    },

    isDemoEnabled: (): boolean => true,
  };

  // ---------------------------------------------------------------- CRUD
  private canRead(resource: ResourceName, user: AuthUser): boolean {
    if (user.role === 'admin') return true;
    if (resource === 'sessions' || resource === 'activityLogs') return false;
    if (resource === 'users') return true;
    return true;
  }

  private scopeRows<K extends ResourceName>(resource: K, rows: ResourceItem<K>[], user: AuthUser): ResourceItem<K>[] {
    if (user.role === 'admin') return rows;
    if (resource === 'sessions') return [];
    if (resource === 'users') return rows.filter((row) => (row as unknown as User).id === user.id);
    if (resource === 'activityLogs') return rows.filter((row) => (row as unknown as { actorId: string }).actorId === user.id);
    if (resource === 'supportResponses') {
      const ownRequests = new Set(
        this.getDatabase()
          .supportRequests.filter((request) => request.studentId === user.studentId)
          .map((request) => request.id),
      );
      return rows.filter((row) => ownRequests.has((row as { requestId: string }).requestId));
    }
    const ownerField = OWNER_FIELD[resource];
    if (!ownerField) return rows;
    return rows.filter((row) => {
      const record = row as unknown as Record<string, unknown>;
      if (ownerField === 'userId') return record.userId === user.id;
      if (ownerField === 'attemptId') {
        const attemptIds = new Set(
          this.getDatabase().assessmentAttempts
            .filter((attempt) => attempt.studentId === user.studentId)
            .map((attempt) => attempt.id),
        );
        return attemptIds.has(record.attemptId as string);
      }
      return record[ownerField] === user.studentId;
    });
  }

  private assertWrite(resource: ResourceName, user: AuthUser): void {
    if (user.role === 'admin') return;
    if (resource === 'users') throw new DataError('Students cannot modify accounts directly.', 403);
    if (!STUDENT_WRITE.includes(resource)) {
      throw new DataError(`Students may not modify ${resource}.`, 403);
    }
  }

  async list<K extends ResourceName>(resource: K, options?: QueryOptions): Promise<ResourceItem<K>[]> {
    await this.ensureReady();
    if (!isResourceName(resource)) throw new DataError('Unknown resource.', 404);
    const user = this.requireUser();
    if (!this.canRead(resource, user)) return [];
    let rows = [...(this.getDatabase()[resource] as ResourceItem<K>[])];
    rows = this.scopeRows(resource, rows, user);
    if (options?.where) rows = rows.filter((row) => matchesWhere(row as unknown as Record<string, unknown>, options.where));
    if (options?.search?.term) {
      const term = options.search.term.toLowerCase();
      rows = rows.filter((row) =>
        options.search!.fields.some((field) =>
          String((row as unknown as Record<string, unknown>)[field] ?? '').toLowerCase().includes(term),
        ),
      );
    }
    rows = sortRows(rows as unknown as Record<string, unknown>[], options?.orderBy, options?.direction) as unknown as ResourceItem<K>[];
    if (options?.limit) rows = rows.slice(0, options.limit);
    return structuredClone(rows);
  }

  async get<K extends ResourceName>(resource: K, id: string): Promise<ResourceItem<K> | null> {
    const rows = await this.list(resource, { where: { id } });
    return rows[0] ?? null;
  }

  private sanitizeStudentWrite(resource: ResourceName, data: Record<string, unknown>, user: AuthUser): Record<string, unknown> {
    const output = { ...data };
    if (user.role === 'admin') return output;
    delete output.id;
    const ownerField = OWNER_FIELD[resource];
    if (ownerField) output[ownerField] = ownerField === 'userId' ? user.id : user.studentId;
    if (resource === 'certifications') {
      output.status = 'pending';
      output.reviewedBy = null;
      output.reviewedAt = null;
      output.reviewNotes = null;
    }
    if (resource === 'grades') {
      output.status = 'pending';
      output.enteredBy = user.id;
      output.verifiedBy = null;
      output.verifiedAt = null;
    }
    if (resource === 'portfolioSettings') {
      output.isPublic = false;
    }
    if (resource === 'projects') {
      output.screenshots = output.screenshots ?? [];
    }
    return output;
  }

  async create<K extends ResourceName>(resource: K, data: Partial<ResourceItem<K>>): Promise<ResourceItem<K>> {
    await this.ensureReady();
    const user = this.requireUser();
    this.assertWrite(resource, user);
    const record = this.sanitizeStudentWrite(resource, data as Record<string, unknown>, user);
    record.id = record.id ?? uid(resource.slice(0, 3).replace(/[^a-z]/g, ''));
    if (!record.createdAt) record.createdAt = nowISO();
    const collection = this.getDatabase()[resource] as unknown as Record<string, unknown>[];
    if (collection.some((row) => row.id === record.id)) {
      throw new DataError('A record with this identifier already exists.', 409);
    }
    collection.push(record);
    this.persist();
    return structuredClone(record) as unknown as ResourceItem<K>;
  }

  async update<K extends ResourceName>(resource: K, id: string, patch: Partial<ResourceItem<K>>): Promise<ResourceItem<K>> {
    await this.ensureReady();
    const user = this.requireUser();
    this.assertWrite(resource, user);
    const collection = this.getDatabase()[resource] as unknown as Record<string, unknown>[];
    const index = collection.findIndex((row) => row.id === id);
    if (index < 0) throw new DataError('Record not found.', 404);
    const visible = this.scopeRows(resource, [collection[index] as unknown as ResourceItem<K>], user);
    if (visible.length === 0) throw new DataError('You do not have access to this record.', 403);
    let cleanPatch = this.sanitizeStudentWrite(resource, patch as Record<string, unknown>, user);
    delete cleanPatch.id;
    if (user.role === 'student' && resource === 'grades') {
      const existing = collection[index] as unknown as Grade;
      if (existing.status !== 'pending') throw new DataError('Verified grades cannot be edited by students.', 403);
    }
    if (user.role === 'student' && resource === 'certifications') {
      const existing = collection[index] as unknown as Certification;
      if (existing.status === 'verified') cleanPatch = { ...cleanPatch, status: 'pending', reviewedBy: null, reviewedAt: null };
    }
    collection[index] = { ...collection[index], ...cleanPatch };
    this.persist();
    return structuredClone(collection[index]) as unknown as ResourceItem<K>;
  }

  async remove(resource: ResourceName, id: string): Promise<void> {
    await this.ensureReady();
    const user = this.requireUser();
    this.assertWrite(resource, user);
    const collection = this.getDatabase()[resource] as unknown as Record<string, unknown>[];
    const index = collection.findIndex((row) => row.id === id);
    if (index < 0) throw new DataError('Record not found.', 404);
    const visible = this.scopeRows(resource, [collection[index] as unknown as ResourceItem<ResourceName>], user);
    if (visible.length === 0) throw new DataError('You do not have access to this record.', 403);
    collection.splice(index, 1);
    this.persist();
  }

  getPublicPortfolio = async (_slug: string): Promise<Record<string, unknown> | null> => null;

  /** Small evidence files only: static storage keeps them inline in browser storage. */
  uploadFile = async (file: File): Promise<{ url: string; bytes: number }> => {
    await this.ensureReady();
    this.requireUser();
    if (file.size > 1.5 * 1024 * 1024) {
      throw new DataError(
        'Static mode accepts attachments up to 1.5 MB. A hosted server stores larger evidence files outside the database.',
        413,
      );
    }
    if (!/^(image\/(png|jpeg|webp)|application\/pdf)$/.test(file.type)) {
      throw new DataError('Only PDF, PNG, JPEG or WebP evidence files are accepted.', 415);
    }
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new DataError('The file could not be read.', 500));
      reader.readAsDataURL(file);
    });
    return { url, bytes: file.size };
  };

  // ---------------------------------------------------------------- helpers
  private log(action: string, entity: string, entityId: string | null, details: string): void {
    const user = this.requireUser();
    const database = this.getDatabase();
    database.activityLogs.push({
      id: uid('log'),
      actorId: user.id,
      actorRole: user.role,
      action,
      entity,
      entityId,
      details,
      createdAt: nowISO(),
    });
  }

  private activeAcademicPolicy(): Partial<AcademicPolicy> | null {
    const scale = this.getDatabase().gradingScales.find((entry) => entry.isActive);
    if (!scale) return null;
    return {
      passingGrade: scale.passingGrade,
      minGrade: 0,
      maxGrade: 100,
      includeUnverified: scale.includeUnverified,
      includeIncomplete: scale.includeIncomplete,
      weightedByUnits: true,
      bands: scale.bands,
    };
  }

  private academicFor(studentId: string) {
    const database = this.getDatabase();
    const studentGrades = database.grades.filter((entry) => entry.studentId === studentId);
    return computeAcademicPerformance(
      studentGrades.map((entry) => {
        const subject = database.subjects.find((item) => item.id === entry.subjectId);
        const semester = database.semesters.find((item) => item.id === entry.semesterId);
        const year = database.academicYears.find((item) => item.id === entry.academicYearId);
        return {
          gradeId: entry.id,
          gradeValue: entry.gradeValue,
          status: entry.status,
          units: subject?.units ?? 0,
          semesterId: entry.semesterId,
          semesterLabel: semester?.label ?? 'Semester',
          academicYearName: year?.name ?? 'Academic Year',
          subjectCode: subject?.code ?? 'Subject',
          subjectTitle: subject?.title ?? 'Subject',
        };
      }),
      this.activeAcademicPolicy(),
    );
  }

  private weights(): ValidationWeights {
    const setting = this.getDatabase().systemSettings.find((entry) => entry.key === 'validation.weights');
    return { ...DEFAULT_VALIDATION_WEIGHTS, ...((setting?.value as Partial<ValidationWeights>) ?? {}) };
  }

  private recomputeCompetencies(studentId: string): StudentCompetency[] {
    const database = this.getDatabase();
    const latestResult = [...database.assessmentResults]
      .filter((entry) => entry.studentId === studentId)
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0];
    const existing = database.studentCompetencies.filter((entry) => entry.studentId === studentId);
    const completedProjects = database.projects.filter(
      (entry) => entry.studentId === studentId && entry.status === 'completed',
    );
    const certifications = database.certifications.filter((entry) => entry.studentId === studentId);
    const adminEvidence = database.competencyEvidence.filter(
      (entry) => entry.studentId === studentId && entry.source === 'admin',
    );

    const { competencies } = evaluateCompetencies({
      domains: database.competencyDomains,
      assessmentDomainScores: withCoreMappedScores(latestResult?.domainScores ?? [], database.competencyDomains),
      selfLevels: existing.map((entry) => ({ domainId: entry.domainId, level: entry.selfLevel })),
      projectDomainIds: completedProjects.flatMap((project) => project.domainIds ?? []),
      certificationDomainIds: certifications.flatMap((certification) =>
        (certification.domainIds ?? []).map((domainId) => ({
          domainId,
          verified: certification.status === 'verified',
        })),
      ),
      verifiedLevels: existing.map((entry) => ({ domainId: entry.domainId, level: entry.verifiedLevel })),
      adminEvidenceDomainIds: adminEvidence.map((entry) => entry.domainId),
    });

    database.competencyDomains.forEach((domain, index) => {
      const derived = competencies.find((entry) => entry.domainId === domain.id);
      if (!derived) return;
      const current = existing.find((entry) => entry.domainId === domain.id);
      if (current) {
        current.selfLevel = derived.selfLevel;
        current.assessmentLevel = derived.assessmentLevel;
        current.projectLevel = derived.projectLevel;
        current.certificationLevel = derived.certificationLevel;
        current.verifiedLevel = derived.verifiedLevel;
        current.computedLevel = derived.computedLevel;
        current.updatedAt = nowISO();
      } else {
        database.studentCompetencies.push({
          id: `sc_${studentId}_${domain.id.replace('dom_', '')}_${index}`,
          studentId,
          domainId: domain.id,
          selfLevel: derived.selfLevel,
          assessmentLevel: derived.assessmentLevel,
          projectLevel: derived.projectLevel,
          certificationLevel: derived.certificationLevel,
          verifiedLevel: derived.verifiedLevel,
          computedLevel: derived.computedLevel,
          updatedAt: nowISO(),
        });
      }
    });

    this.persist();
    return database.studentCompetencies.filter((entry) => entry.studentId === studentId);
  }

  private recomputeMatches(studentId: string): void {
    const database = this.getDatabase();
    database.careerRoles.filter((role) => role.isActive).forEach((career, index) => {
      const result = matchCareer(
        career,
        database.careerRequirements,
        database.studentCompetencies.filter((entry) => entry.studentId === studentId),
        database.competencyDomains,
      );
      const existing = database.careerMatches.find((match) => match.studentId === studentId && match.careerId === career.id);
      if (existing) {
        existing.score = result.score;
        existing.classification = result.classification;
        existing.createdAt = nowISO();
        existing.algorithmVersion = result.algorithmVersion;
      } else {
        database.careerMatches.push({
          id: `cm_${studentId}_${index}`,
          studentId,
          careerId: career.id,
          score: result.score,
          classification: result.classification,
          createdAt: nowISO(),
          algorithmVersion: result.algorithmVersion,
        });
      }
    });
  }

  private buildValidation(studentId: string, careerId: string) {
    const database = this.getDatabase();
    const career = database.careerRoles.find((role) => role.id === careerId);
    if (!career) throw new DataError('Career role not found.', 404);
    const profile = database.studentProfiles.find((entry) => entry.id === studentId);
    const academic = this.academicFor(studentId);
    const validation = validateCareer({
      studentId,
      career,
      requirements: database.careerRequirements,
      competencies: database.studentCompetencies.filter((entry) => entry.studentId === studentId),
      domains: database.competencyDomains,
      academic,
      projects: database.projects.filter((entry) => entry.studentId === studentId),
      certifications: database.certifications.filter((entry) => entry.studentId === studentId),
      careerInterests: profile?.careerInterests ?? [],
      weights: this.weights(),
    });
    return { career, validation, profile };
  }

  async runAction<T = unknown>(name: ActionName, payload: Record<string, unknown>): Promise<T> {
    await this.ensureReady();
    const database = this.getDatabase();

    switch (name) {
      case 'demo.signin': {
        const role = (payload.role as 'student' | 'admin') ?? 'student';
        const email = role === 'admin' ? DEMO_ACCOUNTS.admin.email : DEMO_ACCOUNTS.student.email;
        const user = database.users.find((entry) => entry.email === email);
        if (!user) throw new DataError('Demo accounts are not available in this data store.', 404);
        const session = await this.createSession(user.id);
        return session as T;
      }

      case 'student.register': {
        const input = payload as unknown as SignUpInput;
        const registrationError = validateRegistration(input);
        if (registrationError) throw new DataError(registrationError, 422);
        if (database.users.some((entry) => entry.email.toLowerCase() === input.email.trim().toLowerCase())) {
          throw new DataError('An account with this email already exists.', 409);
        }
        const userId = uid('usr');
        const profileId = uid('stu');
        const user: User = {
          id: userId,
          email: input.email.trim().toLowerCase(),
          role: 'student',
          name: `${input.firstName.trim()} ${input.lastName.trim()}`,
          status: 'active',
          createdAt: nowISO(),
          lastLoginAt: null,
        };
        const profile: StudentProfile = {
          id: profileId,
          userId,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          contactEmail: input.email.trim().toLowerCase(),
          institution: input.institution.trim(),
          course: input.course.trim(),
          yearLevel: 4,
          userType: input.userType,
          graduationYear: input.userType === 'graduate' ? Number(input.graduationYear) : null,
          employmentStatus: input.userType === 'graduate' ? input.employmentStatus ?? null : null,
          professionalSummary: null,
          academicHistory: null,
          careerInterests: [],
          technicalSkills: [],
          softSkills: [],
          updatedAt: nowISO(),
        };
        database.users.push(user);
        database.studentProfiles.push(profile);
        database.portfolioSettings.push({
          id: uid('ps'),
          studentId: profileId,
          headline: `${profile.course} student`,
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
          slug: `${input.firstName}-${input.lastName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          updatedAt: nowISO(),
        });
        const salt = randomSalt();
        this.state!.credentials[userId] = `${salt}$${await hashPassword(input.password, salt)}`;
        const session = await this.createSession(userId);
        database.activityLogs.push({
          id: uid('log'),
          actorId: userId,
          actorRole: 'student',
          action: 'Registered student account',
          entity: 'users',
          entityId: userId,
          details: 'Static-mode demo account created in browser storage.',
          createdAt: nowISO(),
        });
        this.persist();
        return session as T;
      }

      case 'assessment.submit': {
        const user = this.requireStudent();
        const questionnaireId = payload.questionnaireId as string;
        const questionnaire = database.questionnaires.find((entry) => entry.id === questionnaireId);
        if (!questionnaire) throw new DataError('Questionnaire not found.', 404);
        const version = payload.versionId
          ? database.questionnaireVersions.find((entry) => entry.id === payload.versionId)
          : [...database.questionnaireVersions]
              .filter((entry) => entry.questionnaireId === questionnaireId && entry.status === 'published')
              .sort((a, b) => b.version - a.version)[0];
        if (!version || version.status !== 'published') throw new DataError('No published version of this questionnaire is available.', 409);
        const snapshot = version.content as QuestionnaireSnapshot;
        const answers = (payload.answers as Record<string, string[]>) ?? {};
        const unanswered = snapshot.questions.filter(
          (question) => question.enabled && (!answers[question.id] || answers[question.id].length === 0),
        );
        if (unanswered.length > 0) {
          throw new DataError(`Please answer all questions before submitting. ${unanswered.length} question(s) are unanswered.`, 422);
        }
        const attemptId = uid('att');
        const scored = scoreAssessment({
          questions: snapshot.questions,
          answers,
          domains: database.competencyDomains,
          attemptId,
          assessmentType: (payload.assessmentType as 'pre' | 'post') ?? 'pre',
        });
        const attempt: AssessmentAttempt = {
          id: attemptId,
          studentId: user.studentId,
          questionnaireId,
          versionId: version.id,
          questionnaireVersion: version.version,
          status: 'completed',
          startedAt: nowISO(),
          submittedAt: nowISO(),
          overallScore: scored.overallScore,
          overallLevel: scored.overallLevel,
          assessmentType: (payload.assessmentType as 'pre' | 'post') ?? 'pre',
        };
        const result: AssessmentResult = {
          id: uid('res'),
          attemptId,
          studentId: user.studentId,
          versionId: version.id,
          overallScore: scored.overallScore,
          overallLevel: scored.overallLevel,
          domainScores: scored.domainScores,
          breakdown: scored.breakdown,
          createdAt: nowISO(),
        };
        database.assessmentAttempts.push(attempt);
        database.assessmentResponses.push(...scored.responses);
        database.assessmentResults.push(result);
        const isGraduateInstrument =
          questionnaire.audience === 'graduate' || questionnaireId === 'qn_grad_professional';
        const evidenceRows = isGraduateInstrument
          ? mapGraduateScoresToCore(scored.domainScores, database.competencyDomains).map((entry) => ({
              domainId: entry.domainId,
              label: `Graduate assessment: ${entry.percentage}% (level ${entry.level}; ${entry.dimensions.join(', ')})`,
            }))
          : scored.domainScores
              .filter((score) => score.questionsAnswered > 0)
              .map((score) => ({
                domainId: score.domainId,
                label: `${attempt.assessmentType === 'post' ? 'Post' : 'Pre'}-assessment: ${score.percentage}% (level ${score.level})`,
              }));
        evidenceRows.forEach((row) => {
          database.competencyEvidence.push({
            id: uid('cev'),
            studentId: user.studentId,
            domainId: row.domainId,
            source: 'assessment',
            refId: attemptId,
            label: row.label,
            verified: true,
            createdAt: nowISO(),
          } as CompetencyEvidence);
        });
        this.recomputeCompetencies(user.studentId);
        this.log('Submitted assessment', 'assessmentAttempts', attemptId, `Scored ${scored.overallScore}% on questionnaire version ${version.version}.`);
        this.persist();
        return { attemptId, resultId: result.id, overallScore: scored.overallScore } as T;
      }

      case 'career.select': {
        const user = this.requireStudent();
        const careerId = payload.careerId as string;
        if (!database.careerRoles.some((career) => career.id === careerId)) throw new DataError('Career role not found.', 404);
        database.careerPreferences.forEach((preference) => {
          if (preference.studentId === user.studentId) preference.isCurrent = false;
        });
        const existing = database.careerPreferences.find(
          (preference) => preference.studentId === user.studentId && preference.careerId === careerId,
        );
        if (existing) {
          existing.isCurrent = true;
          existing.selectedAt = nowISO();
        } else {
          database.careerPreferences.push({
            id: uid('cp'),
            studentId: user.studentId,
            careerId,
            selectedAt: nowISO(),
            isCurrent: true,
          });
        }
        this.log('Selected preferred career', 'careerPreferences', careerId, 'Preferred career updated by student.');
        this.persist();
        return { careerId } as T;
      }

      case 'career.validate': {
        const user = this.requireStudent();
        const careerId = payload.careerId as string;
        const { validation } = this.buildValidation(user.studentId, careerId);
        const record = {
          id: uid('cval'),
          studentId: user.studentId,
          careerId,
          score: validation.score,
          classification: validation.classification,
          breakdown: validation.breakdown,
          factors: validation.factors,
          createdAt: nowISO(),
          algorithmVersion: validation.algorithmVersion,
        };
        database.careerValidationResults.push(record);
        this.recomputeMatches(user.studentId);
        database.skillGaps = database.skillGaps.filter(
          (gap) => !(gap.studentId === user.studentId && gap.careerId === careerId),
        );
        validation.gaps.gaps.forEach((gap) => {
          const row: SkillGap = {
            id: uid('sg'),
            studentId: user.studentId,
            careerId,
            domainId: gap.domainId,
            currentLevel: gap.currentLevel,
            requiredLevel: gap.requiredLevel,
            gap: gap.gap,
            priority: gap.priority,
            createdAt: nowISO(),
          };
          database.skillGaps.push(row);
        });
        this.log('Validated career choice', 'careerValidationResults', record.id, `${record.classification} (${record.score}%).`);
        this.persist();
        return { validationId: record.id, score: record.score, classification: record.classification } as T;
      }

      case 'development.generate': {
        const user = this.requireStudent();
        const careerId = payload.careerId as string;
        const gaps = database.skillGaps.filter((gap) => gap.studentId === user.studentId && gap.careerId === careerId);
        let domainIds = [...new Set(gaps.filter((gap) => gap.gap > 0).map((gap) => gap.domainId))];
        if (domainIds.length === 0) {
          domainIds = [...database.studentCompetencies]
            .filter((competency) => competency.studentId === user.studentId)
            .sort((a, b) => a.computedLevel - b.computedLevel)
            .slice(0, 2)
            .map((competency) => competency.domainId);
        }
        if (domainIds.length === 0) throw new DataError('Complete a competency assessment before generating a plan.', 409);
        database.developmentPlans.forEach((plan) => {
          if (plan.studentId === user.studentId) plan.status = 'archived';
        });
        const planId = uid('plan');
        const plan: DevelopmentPlan = {
          id: planId,
          studentId: user.studentId,
          careerId,
          title: `Development plan — ${database.careerRoles.find((career) => career.id === careerId)?.title ?? 'Career'}`,
          status: 'active',
          createdAt: nowISO(),
        };
        const activities = buildActivityTemplates(database.competencyDomains, planId, user.studentId, {
          domainIds,
          perDomain: 2,
          timestamp: nowISO(),
        }).slice(0, 6);
        database.developmentPlans.push(plan);
        database.developmentActivities.push(...activities);
        activities.forEach((activity) => {
          database.developmentProgress.push({
            id: uid('dp'),
            activityId: activity.id,
            studentId: user.studentId,
            status: 'pending',
            progressPct: 0,
            evidenceUrl: null,
            reflection: null,
            knowledgeCheckScore: null,
            updatedAt: nowISO(),
          });
        });
        this.log('Generated development plan', 'developmentPlans', planId, `${activities.length} activities created.`);
        this.persist();
        return { planId, activityCount: activities.length } as T;
      }

      case 'development.update': {
        const user = this.requireStudent();
        const activityId = payload.activityId as string;
        const activity = database.developmentActivities.find(
          (entry) => entry.id === activityId && entry.studentId === user.studentId,
        );
        if (!activity) throw new DataError('Activity not found.', 404);
        const competency = database.studentCompetencies.find(
          (entry) => entry.studentId === user.studentId && entry.domainId === activity.domainId,
        );
        const baselineLevel = competency?.computedLevel ?? 0;
        const evaluation = evaluateActivityCompletion({
          activity,
          knowledgeCheckAnswers: payload.knowledgeCheckAnswers as number[] | undefined,
          evidenceUrl: (payload.evidenceUrl as string) ?? null,
          reflection: (payload.reflection as string) ?? null,
          baselineLevel,
          postAssessmentLevel: (payload.postAssessmentLevel as import('../types').CompetencyLevel | null | undefined) ?? null,
        });
        activity.status = evaluation.status;
        activity.progressPct = evaluation.progressPct;
        activity.knowledgeCheckScore = evaluation.knowledgeCheckScore;
        activity.evidenceUrl = (payload.evidenceUrl as string) ?? activity.evidenceUrl;
        activity.reflection = (payload.reflection as string) ?? activity.reflection;
        activity.startedAt = activity.startedAt ?? nowISO();
        if (evaluation.status === 'completed' && !activity.completedAt) activity.completedAt = nowISO();
        const progress: DevelopmentProgress = {
          id: uid('dp'),
          activityId,
          studentId: user.studentId,
          status: evaluation.status,
          progressPct: evaluation.progressPct,
          evidenceUrl: activity.evidenceUrl ?? null,
          reflection: activity.reflection ?? null,
          knowledgeCheckScore: evaluation.knowledgeCheckScore,
          updatedAt: nowISO(),
        };
        database.developmentProgress.push(progress);
        if (evaluation.improvementDemonstrated) {
          database.postAssessmentResults.push({
            id: uid('par'),
            studentId: user.studentId,
            activityId,
            domainId: activity.domainId,
            baselineLevel: baselineLevel as 0 | 1 | 2 | 3 | 4,
            newLevel: evaluation.creditedLevel,
            evidence: `Activity evidence: ${activity.title}`,
            createdAt: nowISO(),
          });
          database.competencyEvidence.push({
            id: uid('cev'),
            studentId: user.studentId,
            domainId: activity.domainId,
            source: 'assessment',
            refId: activityId,
            label: `Development activity evidence: ${activity.title}`,
            verified: false,
            createdAt: nowISO(),
          });
          this.recomputeCompetencies(user.studentId);
        }
        this.log('Updated development activity', 'developmentActivities', activityId, evaluation.status);
        this.persist();
        return {
          activityId,
          status: evaluation.status,
          improvementDemonstrated: evaluation.improvementDemonstrated,
          knowledgeCheckScore: evaluation.knowledgeCheckScore,
          notes: evaluation.notes,
        } as T;
      }

      case 'competency.verify': {
        this.requireAdmin();
        const studentId = payload.studentId as string;
        const domainId = payload.domainId as string;
        const level = Math.max(0, Math.min(4, Number(payload.level))) as 0 | 1 | 2 | 3 | 4;
        const student = database.studentProfiles.find((entry) => entry.id === studentId);
        if (!student) throw new DataError('Student not found.', 404);
        let competency = database.studentCompetencies.find(
          (entry) => entry.studentId === studentId && entry.domainId === domainId,
        );
        if (!competency) {
          competency = {
            id: uid('sc'),
            studentId,
            domainId,
            selfLevel: 0,
            assessmentLevel: 0,
            projectLevel: 0,
            certificationLevel: 0,
            verifiedLevel: level,
            computedLevel: level,
            updatedAt: nowISO(),
          };
          database.studentCompetencies.push(competency);
        }
        competency.verifiedLevel = level;
        competency.updatedAt = nowISO();
        database.competencyEvidence.push({
          id: uid('cev'),
          studentId,
          domainId,
          source: 'admin',
          refId: null,
          label: String(payload.note ?? 'Administrator verification'),
          verified: true,
          createdAt: nowISO(),
        });
        this.recomputeCompetencies(studentId);
        this.log('Verified competency evidence', 'studentCompetencies', competency.id, `Level ${level} recorded for ${domainId}.`);
        this.persist();
        return { competencyId: competency.id, level } as T;
      }

      case 'certification.review': {
        const admin = this.requireAdmin();
        const certificationId = payload.certificationId as string;
        const certification = database.certifications.find((entry) => entry.id === certificationId);
        if (!certification) throw new DataError('Certification not found.', 404);
        const decision = payload.decision as 'verified' | 'rejected';
        certification.status = decision;
        certification.reviewedBy = admin.id;
        certification.reviewedAt = nowISO();
        certification.reviewNotes = String(payload.notes ?? '');
        if (decision === 'verified') {
          (certification.domainIds ?? []).forEach((domainId) => {
            database.competencyEvidence.push({
              id: uid('cev'),
              studentId: certification.studentId,
              domainId,
              source: 'certification',
              refId: certification.id,
              label: `Verified certification: ${certification.name}`,
              verified: true,
              createdAt: nowISO(),
            });
          });
        }
        this.recomputeCompetencies(certification.studentId);
        this.log(`Certification ${decision}`, 'certifications', certificationId, certification.name);
        this.persist();
        return { certificationId, status: decision } as T;
      }

      case 'grade.review': {
        const admin = this.requireAdmin();
        const gradeId = payload.gradeId as string;
        const row = database.grades.find((entry) => entry.id === gradeId);
        if (!row) throw new DataError('Grade record not found.', 404);
        const decision = payload.decision as 'verified' | 'rejected';
        row.status = decision;
        row.verifiedBy = admin.id;
        row.verifiedAt = nowISO();
        row.notes = String(payload.notes ?? row.notes ?? '');
        this.log(`Grade ${decision}`, 'grades', gradeId, row.notes ?? '');
        this.persist();
        return { gradeId, status: decision } as T;
      }

      case 'account.status': {
        const admin = this.requireAdmin();
        const userId = payload.userId as string;
        if (userId === admin.id) throw new DataError('You cannot change the status of your own account.', 422);
        const user = database.users.find((entry) => entry.id === userId);
        if (!user) throw new DataError('Account not found.', 404);
        user.status = payload.status as 'active' | 'suspended';
        if (user.status === 'suspended') {
          database.sessions = database.sessions.filter((session) => session.userId !== userId);
        }
        this.log('Updated account status', 'users', userId, `Status set to ${user.status}.`);
        this.persist();
        return { userId, status: user.status } as T;
      }

      case 'questionnaire.transition': {
        this.requireAdmin();
        const questionnaire = database.questionnaires.find((entry) => entry.id === payload.questionnaireId);
        if (!questionnaire) throw new DataError('Questionnaire not found.', 404);
        const status = payload.status as typeof questionnaire.status;
        if (questionnaire.status === 'published' && status !== 'archived') {
          throw new DataError('A published questionnaire must be archived before returning to review.', 409);
        }
        questionnaire.status = status;
        questionnaire.updatedAt = nowISO();
        this.log('Moved questionnaire', 'questionnaires', questionnaire.id, `Status: ${status}. ${payload.notes ?? ''}`.trim());
        this.persist();
        return { questionnaireId: questionnaire.id, status } as T;
      }

      case 'questionnaire.publish': {
        this.requireAdmin();
        const questionnaire = database.questionnaires.find((entry) => entry.id === payload.questionnaireId);
        if (!questionnaire) throw new DataError('Questionnaire not found.', 404);
        if (questionnaire.status !== 'approved') {
          throw new DataError('Only an approved questionnaire can be published.', 409);
        }
        const questions = database.questions.filter((entry) => entry.questionnaireId === questionnaire.id);
        if (questions.length === 0) throw new DataError('Add at least one question before publishing.', 422);
        const nextVersion = questionnaire.currentVersion + 1;
        database.questionnaireVersions.forEach((version) => {
          if (version.questionnaireId === questionnaire.id && version.status === 'published') {
            version.status = 'archived';
            version.archivedAt = nowISO();
          }
        });
        const version: QuestionnaireVersion = {
          id: uid('qnv'),
          questionnaireId: questionnaire.id,
          version: nextVersion,
          status: 'published',
          changeNote: String(payload.changeNote ?? 'Published from the questionnaire builder.'),
          content: {
            questionnaireId: questionnaire.id,
            title: questionnaire.title,
            description: questionnaire.description,
            version: nextVersion,
            frozenAt: nowISO(),
            questions: structuredClone(questions),
          },
          validatedBy: this.requireAdmin().id,
          validationNotes: 'Published after approval.',
          createdAt: nowISO(),
          publishedAt: nowISO(),
          archivedAt: null,
        };
        database.questionnaireVersions.push(version);
        questionnaire.currentVersion = nextVersion;
        questionnaire.status = 'published';
        questionnaire.updatedAt = nowISO();
        this.log('Published questionnaire', 'questionnaireVersions', version.id, `Version ${nextVersion}.`);
        this.persist();
        return { versionId: version.id, version: nextVersion } as T;
      }

      case 'support.respond': {
        const user = this.requireUser();
        const requestId = payload.requestId as string;
        const request = database.supportRequests.find((entry) => entry.id === requestId);
        if (!request) throw new DataError('Support request not found.', 404);
        if (user.role === 'student' && request.studentId !== user.studentId) {
          throw new DataError('You can only reply to your own requests.', 403);
        }
        database.supportResponses.push({
          id: uid('sres'),
          requestId,
          authorId: user.id,
          authorRole: user.role,
          message: String(payload.message ?? ''),
          createdAt: nowISO(),
        });
        if (payload.status) request.status = payload.status as SupportRequest['status'];
        else if (user.role === 'admin' && request.status === 'open') request.status = 'in_progress';
        request.updatedAt = nowISO();
        this.log('Replied to support request', 'supportRequests', requestId, request.subject);
        this.persist();
        return { requestId, status: request.status } as T;
      }

      case 'portfolio.share': {
        const user = this.requireStudent();
        const settings =
          database.portfolioSettings.find((entry) => entry.studentId === user.studentId) ??
          (await this.create('portfolioSettings', { studentId: user.studentId } as Partial<PortfolioSettings>));
        const record = database.portfolioSettings.find((entry) => entry.id === settings.id)!;
        record.isPublic = false;
        if (payload.slug) record.slug = String(payload.slug);
        record.updatedAt = nowISO();
        this.persist();
        return {
          settings: record,
          supported: false,
          message:
            'Public portfolio links need a shared server. Static mode stores your portfolio only in this browser, so sharing stays disabled.',
        } as T;
      }

      case 'profile.save': {
        const user = this.requireStudent();
        const profile = database.studentProfiles.find((entry) => entry.id === user.studentId);
        if (!profile) throw new DataError('Profile not found.', 404);
        const patch = (payload.patch as Record<string, unknown>) ?? {};
        const allowed = [
          'firstName',
          'lastName',
          'contactEmail',
          'phone',
          'address',
          'institution',
          'course',
          'yearLevel',
          'userType',
          'graduationYear',
          'employmentStatus',
          'academicHistory',
          'professionalSummary',
          'careerInterests',
          'technicalSkills',
          'softSkills',
          'photoUrl',
        ];
        for (const key of allowed) {
          if (key in patch) (profile as unknown as Record<string, unknown>)[key] = patch[key];
        }
        if (!profile.firstName?.trim() || !profile.lastName?.trim()) throw new DataError('Name is required.', 422);
        if (profile.contactEmail && !emailLooksValid(profile.contactEmail)) throw new DataError('Contact email is invalid.', 422);
        profile.updatedAt = nowISO();
        const userRow = database.users.find((entry) => entry.id === user.id);
        if (userRow) userRow.name = `${profile.firstName} ${profile.lastName}`.trim();
        const newUser = database.users.find((entry) => entry.id === user.id)!;
        this.persist();
        return this.toAuthUser(newUser, profile) as T;
      }

      default:
        throw new DataError(`Unknown action: ${name}`, 404);
    }
  }
}

export const LEVELS = LEVEL_THRESHOLDS;
export const STATIC_ALGORITHM_VERSION = ALGORITHM_VERSIONS;
