/**
 * SkillFolio domain model.
 * Field names are shared verbatim between the static adapter, the REST client
 * and the SQLite persistence layer so that business logic stays transport-agnostic.
 */

export type Role = 'student' | 'admin';
export type AccountStatus = 'active' | 'suspended';

/** PROFUMES serves two populations: final-year IT students and IT graduates. */
export type UserType = 'fourth_year' | 'graduate';
export type EmploymentStatus = 'employed' | 'seeking' | 'further_study' | 'not_seeking';

export interface User {
  id: string;
  email: string;
  role: Role;
  name: string;
  status: AccountStatus;
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface SessionRecord {
  id: string;
  userId: string;
  token: string;
  createdAt: string;
  expiresAt: string;
}

export interface StudentProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  photoUrl?: string | null;
  contactEmail: string;
  phone?: string | null;
  address?: string | null;
  institution: string;
  course: string;
  /** Always 4 for fourth-year students; retained for graduates as a legacy value. */
  yearLevel: number;
  /** Classification that selects the dashboard, profile fields and assessment. */
  userType: UserType;
  graduationYear?: number | null;
  employmentStatus?: EmploymentStatus | null;
  academicHistory?: string | null;
  professionalSummary?: string | null;
  careerObjective?: string | null;
  careerInterests: string[];
  technicalSkills: string[];
  technicalInterests?: string[];
  softSkills: string[];
  strengths?: string[];
  updatedAt: string;
}

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface Semester {
  id: string;
  academicYearId: string;
  label: string;
  term: 1 | 2 | 3;
  isCurrent: boolean;
}

export interface Subject {
  id: string;
  code: string;
  title: string;
  units: number;
  yearLevel: number;
  createdAt: string;
}

export type GradeStatus = 'pending' | 'verified' | 'rejected';

export interface Grade {
  id: string;
  studentId: string;
  subjectId: string;
  academicYearId: string;
  semesterId: string;
  gradeValue: number | null;
  status: GradeStatus;
  enteredBy: string;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface GradeBand {
  min: number;
  max: number;
  label: string;
  remark: string;
}

export interface GradingScale {
  id: string;
  name: string;
  passingGrade: number;
  includeUnverified: boolean;
  includeIncomplete: boolean;
  bands: GradeBand[];
  isActive: boolean;
  updatedAt: string;
}

/** Student competency levels 0..4 (see PROFICIENCY_LEVELS). */
export type CompetencyLevel = 0 | 1 | 2 | 3 | 4;

export interface CompetencyDomain {
  id: string;
  code: string;
  name: string;
  description: string;
  color: string;
  /**
   * Core IT domain this dimension feeds when competency evidence is aggregated.
   * Professional dimensions without a core mapping are scored and displayed but
   * do not alter the ten-domain IT competency profile.
   */
  coreDomainId?: string | null;
}

export interface CompetencySkill {
  id: string;
  domainId: string;
  code: string;
  name: string;
  description: string;
}

export interface StudentCompetency {
  id: string;
  studentId: string;
  domainId: string;
  selfLevel: CompetencyLevel;
  assessmentLevel: CompetencyLevel;
  projectLevel: CompetencyLevel;
  certificationLevel: CompetencyLevel;
  verifiedLevel: CompetencyLevel;
  computedLevel: CompetencyLevel;
  updatedAt: string;
}

export type EvidenceSource = 'self' | 'assessment' | 'project' | 'certification' | 'admin';

export interface CompetencyEvidence {
  id: string;
  studentId: string;
  domainId: string;
  source: EvidenceSource;
  refId?: string | null;
  label: string;
  verified: boolean;
  createdAt: string;
}

export type QuestionType = 'single' | 'multiple' | 'rating';
export type QuestionStatus = 'draft' | 'technical_review' | 'validation_review' | 'approved' | 'published' | 'archived';

export interface Questionnaire {
  id: string;
  title: string;
  description: string;
  /** Which classification takes this questionnaire. Defaults to fourth_year. */
  audience?: UserType;
  status: QuestionStatus;
  currentVersion: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnswerOption {
  id: string;
  questionId: string;
  label: string;
  score: number;
  order: number;
}

export interface Question {
  id: string;
  questionnaireId: string;
  domainId: string;
  skillId?: string | null;
  type: QuestionType;
  prompt: string;
  hint?: string | null;
  weight: number;
  maxSelections: number;
  enabled: boolean;
  order: number;
  options: AnswerOption[];
}

export interface QuestionnaireSnapshot {
  questionnaireId: string;
  title: string;
  description: string;
  version: number;
  frozenAt: string;
  questions: Question[];
}

export interface QuestionnaireVersion {
  id: string;
  questionnaireId: string;
  version: number;
  status: QuestionStatus;
  changeNote: string;
  content: QuestionnaireSnapshot;
  validatedBy?: string | null;
  validationNotes?: string | null;
  createdAt: string;
  publishedAt?: string | null;
  archivedAt?: string | null;
}

export type AttemptStatus = 'in_progress' | 'submitted' | 'completed' | 'abandoned';

export interface AssessmentAttempt {
  id: string;
  studentId: string;
  questionnaireId: string;
  versionId: string;
  questionnaireVersion: number;
  status: AttemptStatus;
  startedAt: string;
  submittedAt?: string | null;
  overallScore: number;
  overallLevel: CompetencyLevel;
  assessmentType: 'pre' | 'post';
}

export interface AssessmentResponse {
  id: string;
  attemptId: string;
  questionId: string;
  domainId: string;
  selectedOptionIds: string[];
  scoreAwarded: number;
  maxScore: number;
  normalizedScore: number;
}

export interface DomainScore {
  domainId: string;
  domainName: string;
  awarded: number;
  possible: number;
  percentage: number;
  level: CompetencyLevel;
  questionsAnswered: number;
  questionsTotal: number;
}

export interface AssessmentResult {
  id: string;
  attemptId: string;
  studentId: string;
  versionId: string;
  overallScore: number;
  overallLevel: CompetencyLevel;
  domainScores: DomainScore[];
  breakdown: AlgorithmBreakdown;
  createdAt: string;
}

export interface AlgorithmBreakdown {
  algorithm: string;
  version: string;
  summary: string;
  steps: { label: string; detail: string; value?: number | string }[];
  assumptions: string[];
}

export type ProjectStatus = 'planned' | 'in_progress' | 'completed' | 'archived';
export type ProjectCategory = 'academic' | 'personal' | 'group' | 'professional';

export interface Project {
  id: string;
  studentId: string;
  title: string;
  description: string;
  objectives: string;
  category: ProjectCategory;
  technologies: string[];
  skills: string[];
  domainIds: string[];
  contribution: string;
  completionDate?: string | null;
  status: ProjectStatus;
  screenshots: string[];
  githubUrl?: string | null;
  liveUrl?: string | null;
  createdAt: string;
}

export type CertificationStatus = 'pending' | 'verified' | 'rejected' | 'expired';

export interface Certification {
  id: string;
  studentId: string;
  name: string;
  issuer: string;
  issueDate: string;
  expirationDate?: string | null;
  reference?: string | null;
  fileUrl?: string | null;
  category: 'certification' | 'course' | 'workshop' | 'seminar' | 'training';
  domainIds: string[];
  status: CertificationStatus;
  reviewedBy?: string | null;
  reviewNotes?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface Achievement {
  id: string;
  studentId: string;
  title: string;
  organization: string;
  date: string;
  category:
    | 'award'
    | 'competition'
    | 'recognition'
    | 'academic'
    | 'seminar'
    | 'workshop'
    | 'training'
    | 'internship'
    | 'volunteer'
    | 'freelance'
    | 'other';
  description: string;
  fileUrl?: string | null;
  /** Optional link to evidence: repository, certificate or employer page. */
  link?: string | null;
}

export interface CareerRole {
  id: string;
  code: string;
  title: string;
  description: string;
  responsibilities: string[];
  technologies: string[];
  recommendedCertifications: string[];
  suggestedProjects: string[];
  recommendations: string[];
  isActive: boolean;
}

export interface CareerRequirement {
  id: string;
  careerId: string;
  domainId: string;
  weight: number;
  minLevel: CompetencyLevel;
}

export interface CareerPreference {
  id: string;
  studentId: string;
  careerId: string;
  selectedAt: string;
  isCurrent: boolean;
}

export interface CareerMatch {
  id: string;
  studentId: string;
  careerId: string;
  score: number;
  classification: string;
  createdAt: string;
  algorithmVersion: string;
}

export interface CareerValidationResult {
  id: string;
  studentId: string;
  careerId: string;
  score: number;
  classification: string;
  breakdown: AlgorithmBreakdown;
  factors: ValidationFactor[];
  createdAt: string;
  algorithmVersion: string;
}

export interface ValidationFactor {
  key: string;
  label: string;
  weight: number;
  score: number;
  contribution: number;
  detail: string;
  status: 'strength' | 'neutral' | 'gap';
}

export interface SkillGap {
  id: string;
  studentId: string;
  careerId: string;
  domainId: string;
  currentLevel: CompetencyLevel;
  requiredLevel: CompetencyLevel;
  gap: number;
  priority: 'high' | 'medium' | 'low';
  createdAt: string;
}

export type DevelopmentTier = 'foundation' | 'core' | 'advanced';
export type DevelopmentStatus = 'pending' | 'in_progress' | 'completed';

export interface DevelopmentPlan {
  id: string;
  studentId: string;
  careerId: string;
  title: string;
  status: 'active' | 'archived';
  createdAt: string;
}

export interface KnowledgeCheck {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface DevelopmentActivity {
  id: string;
  planId: string;
  studentId: string;
  title: string;
  domainId: string;
  description: string;
  objectives: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tier: DevelopmentTier;
  durationHours: number;
  instructions: string;
  completionCriteria: string;
  knowledgeCheck?: KnowledgeCheck | null;
  evidenceRequirements: string;
  status: DevelopmentStatus;
  progressPct: number;
  evidenceUrl?: string | null;
  reflection?: string | null;
  knowledgeCheckScore?: number | null;
  startedAt?: string | null;
  completedAt?: string | null;
  order: number;
}

export interface DevelopmentProgress {
  id: string;
  activityId: string;
  studentId: string;
  status: DevelopmentStatus;
  progressPct: number;
  evidenceUrl?: string | null;
  reflection?: string | null;
  knowledgeCheckScore?: number | null;
  updatedAt: string;
}

export interface PostAssessmentResult {
  id: string;
  studentId: string;
  activityId: string;
  domainId: string;
  baselineLevel: CompetencyLevel;
  newLevel: CompetencyLevel;
  evidence: string;
  createdAt: string;
}

export interface SupportRequest {
  id: string;
  studentId: string;
  subject: string;
  category: 'account' | 'academic' | 'assessment' | 'portfolio' | 'technical' | 'other';
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'normal' | 'high';
  createdAt: string;
  updatedAt: string;
}

export interface SupportResponse {
  id: string;
  requestId: string;
  authorId: string;
  authorRole: Role;
  message: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorRole: Role;
  action: string;
  entity: string;
  entityId?: string | null;
  details: string;
  createdAt: string;
}

export interface SystemSetting {
  id: string;
  key: string;
  value: unknown;
  updatedBy?: string | null;
  updatedAt: string;
}

export interface PortfolioSettings {
  id: string;
  studentId: string;
  headline: string;
  theme: 'classic' | 'modern' | 'compact';
  sectionVisibility: Record<string, boolean>;
  isPublic: boolean;
  slug: string;
  updatedAt: string;
}

export interface ValidationWeights {
  competency: number;
  academic: number;
  projects: number;
  certifications: number;
  interests: number;
}

export interface DataSnapshot {
  users: User[];
  studentProfiles: StudentProfile[];
  academicYears: AcademicYear[];
  semesters: Semester[];
  subjects: Subject[];
  grades: Grade[];
  gradingScales: GradingScale[];
  questionnaires: Questionnaire[];
  questionnaireVersions: QuestionnaireVersion[];
  questions: Question[];
  answerOptions: AnswerOption[];
  assessmentAttempts: AssessmentAttempt[];
  assessmentResponses: AssessmentResponse[];
  assessmentResults: AssessmentResult[];
  competencyDomains: CompetencyDomain[];
  competencySkills: CompetencySkill[];
  studentCompetencies: StudentCompetency[];
  competencyEvidence: CompetencyEvidence[];
  projects: Project[];
  certifications: Certification[];
  achievements: Achievement[];
  careerRoles: CareerRole[];
  careerRequirements: CareerRequirement[];
  careerPreferences: CareerPreference[];
  careerMatches: CareerMatch[];
  careerValidationResults: CareerValidationResult[];
  skillGaps: SkillGap[];
  developmentPlans: DevelopmentPlan[];
  developmentActivities: DevelopmentActivity[];
  developmentProgress: DevelopmentProgress[];
  postAssessmentResults: PostAssessmentResult[];
  supportRequests: SupportRequest[];
  supportResponses: SupportResponse[];
  activityLogs: ActivityLog[];
  systemSettings: SystemSetting[];
  portfolioSettings: PortfolioSettings[];
}
