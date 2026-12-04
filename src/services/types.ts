import type { ResourceItem, ResourceName } from './resources';

export type DataMode = 'static' | 'server';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
  status: 'active' | 'suspended';
  studentId?: string | null;
  demo?: boolean;
}

export interface SignUpInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  institution: string;
  course: string;
  /** Fourth-year students are always recorded as year 4. */
  yearLevel?: number;
  userType: 'fourth_year' | 'graduate';
  graduationYear?: number | null;
  employmentStatus?: 'employed' | 'seeking' | 'further_study' | 'not_seeking' | null;
}

export interface QueryOptions {
  where?: Record<string, string | number | boolean | null | undefined>;
  search?: { fields: string[]; term: string };
  orderBy?: string;
  direction?: 'asc' | 'desc';
  limit?: number;
}

export type ActionName =
  | 'demo.signin'
  | 'assessment.submit'
  | 'career.select'
  | 'career.validate'
  | 'competency.verify'
  | 'development.generate'
  | 'development.update'
  | 'certification.review'
  | 'grade.review'
  | 'account.status'
  | 'questionnaire.publish'
  | 'questionnaire.transition'
  | 'support.respond'
  | 'portfolio.share'
  | 'profile.save'
  | 'student.register';

export interface ActionPayloads {
  'demo.signin': { role: 'student' | 'admin' };
  'assessment.submit': {
    questionnaireId: string;
    versionId?: string;
    answers: Record<string, string[]>;
    assessmentType: 'pre' | 'post';
  };
  'career.select': { careerId: string };
  'career.validate': { careerId: string };
  'competency.verify': { studentId: string; domainId: string; level: number; note: string };
  'development.generate': { careerId: string };
  'development.update': {
    activityId: string;
    knowledgeCheckAnswers?: number[];
    evidenceUrl?: string;
    reflection?: string;
    postAssessmentLevel?: number | null;
  };
  'certification.review': {
    certificationId: string;
    decision: 'verified' | 'rejected';
    notes: string;
  };
  'grade.review': { gradeId: string; decision: 'verified' | 'rejected'; notes?: string };
  'account.status': { userId: string; status: 'active' | 'suspended' };
  'questionnaire.publish': { questionnaireId: string; changeNote: string };
  'questionnaire.transition': {
    questionnaireId: string;
    status: 'draft' | 'technical_review' | 'validation_review' | 'approved' | 'archived';
    notes?: string;
  };
  'support.respond': { requestId: string; message: string; status?: 'open' | 'in_progress' | 'resolved' | 'closed' };
  'portfolio.share': { isPublic: boolean; slug?: string };
  'profile.save': { patch: Record<string, unknown> };
  'student.register': SignUpInput;
}

export interface RuntimeInfo {
  mode: DataMode;
  demoMode: boolean;
  publicPortfolioSupported: boolean;
  storageLabel: string;
}

export interface DataAdapter {
  mode: DataMode;
  runtime?(): Promise<RuntimeInfo>;
  auth: {
    signIn(email: string, password: string): Promise<AuthUser>;
    signUp(input: SignUpInput): Promise<AuthUser>;
    demoSignIn(role: 'student' | 'admin'): Promise<AuthUser>;
    signOut(): Promise<void>;
    getSession(): Promise<AuthUser | null>;
    isDemoEnabled(): boolean;
  };
  list<K extends ResourceName>(resource: K, options?: QueryOptions): Promise<ResourceItem<K>[]>;
  get<K extends ResourceName>(resource: K, id: string): Promise<ResourceItem<K> | null>;
  create<K extends ResourceName>(resource: K, data: Partial<ResourceItem<K>>): Promise<ResourceItem<K>>;
  update<K extends ResourceName>(resource: K, id: string, patch: Partial<ResourceItem<K>>): Promise<ResourceItem<K>>;
  remove(resource: ResourceName, id: string): Promise<void>;
  uploadFile?(file: File): Promise<{ url: string; bytes: number }>;
  runAction<T = unknown>(name: ActionName, payload: Record<string, unknown>): Promise<T>;
  getPublicPortfolio?(slug: string): Promise<Record<string, unknown> | null>;
}

export class DataError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'DataError';
    this.status = status;
  }
}
