import type { ResourceName } from '../src/services/resources';

export type ColumnType = 'text' | 'number' | 'boolean' | 'json';
export type OwnerKind = 'studentId' | 'userId' | 'attemptId' | 'requestId';

export interface ResourceDef {
  table: string;
  columns: Record<string, ColumnType>;
  /** Column used to scope rows to the signed-in student. */
  owner?: string;
  ownerKind?: OwnerKind;
  /** Global catalogue readable by every authenticated user. */
  sharedRead?: boolean;
  /** Students may create/update their own rows. */
  studentWrite?: boolean;
  /** Students may only submit pending records (grades). */
  studentPendingWrite?: boolean;
  /** Columns never returned by the API. */
  hidden?: string[];
  /** Columns only administrators may set. */
  adminColumns?: string[];
}

const studentRecord: Pick<ResourceDef, 'owner' | 'ownerKind'> = { owner: 'studentId', ownerKind: 'studentId' };

export const SCHEMA: Record<ResourceName, ResourceDef> = {
  users: {
    table: 'users',
    columns: {
      id: 'text',
      email: 'text',
      password_hash: 'text',
      role: 'text',
      name: 'text',
      status: 'text',
      createdAt: 'text',
      lastLoginAt: 'text',
    },
    hidden: ['password_hash'],
    ownerKind: 'userId',
  },
  sessions: {
    table: 'sessions',
    columns: { id: 'text', userId: 'text', token: 'text', createdAt: 'text', expiresAt: 'text' },
    hidden: ['token'],
  },
  studentProfiles: {
    table: 'student_profiles',
    columns: {
      id: 'text',
      userId: 'text',
      firstName: 'text',
      lastName: 'text',
      photoUrl: 'text',
      contactEmail: 'text',
      phone: 'text',
      address: 'text',
      institution: 'text',
      course: 'text',
      yearLevel: 'number',
      userType: 'text',
      graduationYear: 'number',
      employmentStatus: 'text',
      academicHistory: 'text',
      professionalSummary: 'text',
      careerObjective: 'text',
      careerInterests: 'json',
      technicalSkills: 'json',
      technicalInterests: 'json',
      softSkills: 'json',
      strengths: 'json',
      updatedAt: 'text',
    },
    owner: 'userId',
    ownerKind: 'userId',
    studentWrite: true,
  },
  academicYears: {
    table: 'academic_years',
    columns: { id: 'text', name: 'text', startDate: 'text', endDate: 'text', isCurrent: 'boolean' },
    sharedRead: true,
  },
  semesters: {
    table: 'semesters',
    columns: { id: 'text', academicYearId: 'text', label: 'text', term: 'number', isCurrent: 'boolean' },
    sharedRead: true,
  },
  subjects: {
    table: 'subjects',
    columns: { id: 'text', code: 'text', title: 'text', units: 'number', yearLevel: 'number', createdAt: 'text' },
    sharedRead: true,
  },
  grades: {
    table: 'grades',
    columns: {
      id: 'text',
      studentId: 'text',
      subjectId: 'text',
      academicYearId: 'text',
      semesterId: 'text',
      gradeValue: 'number',
      status: 'text',
      enteredBy: 'text',
      verifiedBy: 'text',
      verifiedAt: 'text',
      notes: 'text',
      createdAt: 'text',
    },
    ...studentRecord,
    studentPendingWrite: true,
  },
  gradingScales: {
    table: 'grading_scales',
    columns: {
      id: 'text',
      name: 'text',
      passingGrade: 'number',
      includeUnverified: 'boolean',
      includeIncomplete: 'boolean',
      bands: 'json',
      isActive: 'boolean',
      updatedAt: 'text',
    },
    sharedRead: true,
  },
  questionnaires: {
    table: 'questionnaires',
    columns: {
      id: 'text',
      title: 'text',
      description: 'text',
      audience: 'text',
      status: 'text',
      currentVersion: 'number',
      createdBy: 'text',
      createdAt: 'text',
      updatedAt: 'text',
    },
    sharedRead: true,
  },
  questionnaireVersions: {
    table: 'questionnaire_versions',
    columns: {
      id: 'text',
      questionnaireId: 'text',
      version: 'number',
      status: 'text',
      changeNote: 'text',
      content: 'json',
      validatedBy: 'text',
      validationNotes: 'text',
      createdAt: 'text',
      publishedAt: 'text',
      archivedAt: 'text',
    },
    sharedRead: true,
  },
  questions: {
    table: 'questions',
    columns: {
      id: 'text',
      questionnaireId: 'text',
      domainId: 'text',
      skillId: 'text',
      type: 'text',
      prompt: 'text',
      hint: 'text',
      weight: 'number',
      maxSelections: 'number',
      enabled: 'boolean',
      order: 'number',
    },
    sharedRead: true,
  },
  answerOptions: {
    table: 'answer_options',
    columns: { id: 'text', questionId: 'text', label: 'text', score: 'number', order: 'number' },
    sharedRead: true,
  },
  assessmentAttempts: {
    table: 'assessment_attempts',
    columns: {
      id: 'text',
      studentId: 'text',
      questionnaireId: 'text',
      versionId: 'text',
      questionnaireVersion: 'number',
      status: 'text',
      startedAt: 'text',
      submittedAt: 'text',
      overallScore: 'number',
      overallLevel: 'number',
      assessmentType: 'text',
    },
    ...studentRecord,
  },
  assessmentResponses: {
    table: 'assessment_responses',
    columns: {
      id: 'text',
      attemptId: 'text',
      questionId: 'text',
      domainId: 'text',
      selectedOptionIds: 'json',
      scoreAwarded: 'number',
      maxScore: 'number',
      normalizedScore: 'number',
    },
    owner: 'attemptId',
    ownerKind: 'attemptId',
  },
  assessmentResults: {
    table: 'assessment_results',
    columns: {
      id: 'text',
      attemptId: 'text',
      studentId: 'text',
      versionId: 'text',
      overallScore: 'number',
      overallLevel: 'number',
      domainScores: 'json',
      breakdown: 'json',
      createdAt: 'text',
    },
    ...studentRecord,
  },
  competencyDomains: {
    table: 'competency_domains',
    columns: { id: 'text', code: 'text', name: 'text', description: 'text', color: 'text', coreDomainId: 'text' },
    sharedRead: true,
  },
  competencySkills: {
    table: 'competency_skills',
    columns: { id: 'text', domainId: 'text', code: 'text', name: 'text', description: 'text' },
    sharedRead: true,
  },
  studentCompetencies: {
    table: 'student_competencies',
    columns: {
      id: 'text',
      studentId: 'text',
      domainId: 'text',
      selfLevel: 'number',
      assessmentLevel: 'number',
      projectLevel: 'number',
      certificationLevel: 'number',
      verifiedLevel: 'number',
      computedLevel: 'number',
      updatedAt: 'text',
    },
    ...studentRecord,
  },
  competencyEvidence: {
    table: 'competency_evidence',
    columns: {
      id: 'text',
      studentId: 'text',
      domainId: 'text',
      source: 'text',
      refId: 'text',
      label: 'text',
      verified: 'boolean',
      createdAt: 'text',
    },
    ...studentRecord,
  },
  projects: {
    table: 'projects',
    columns: {
      id: 'text',
      studentId: 'text',
      title: 'text',
      description: 'text',
      objectives: 'text',
      category: 'text',
      technologies: 'json',
      skills: 'json',
      domainIds: 'json',
      contribution: 'text',
      completionDate: 'text',
      status: 'text',
      screenshots: 'json',
      githubUrl: 'text',
      liveUrl: 'text',
      createdAt: 'text',
    },
    ...studentRecord,
    studentWrite: true,
  },
  certifications: {
    table: 'certifications',
    columns: {
      id: 'text',
      studentId: 'text',
      name: 'text',
      issuer: 'text',
      issueDate: 'text',
      expirationDate: 'text',
      reference: 'text',
      fileUrl: 'text',
      category: 'text',
      domainIds: 'json',
      status: 'text',
      reviewedBy: 'text',
      reviewNotes: 'text',
      reviewedAt: 'text',
      createdAt: 'text',
    },
    ...studentRecord,
    studentWrite: true,
    adminColumns: ['status', 'reviewedBy', 'reviewNotes', 'reviewedAt'],
  },
  achievements: {
    table: 'achievements',
    columns: {
      id: 'text',
      studentId: 'text',
      title: 'text',
      organization: 'text',
      date: 'text',
      category: 'text',
      description: 'text',
      fileUrl: 'text',
      link: 'text',
    },
    ...studentRecord,
    studentWrite: true,
  },
  careerRoles: {
    table: 'career_roles',
    columns: {
      id: 'text',
      code: 'text',
      title: 'text',
      description: 'text',
      responsibilities: 'json',
      technologies: 'json',
      recommendedCertifications: 'json',
      suggestedProjects: 'json',
      recommendations: 'json',
      isActive: 'boolean',
    },
    sharedRead: true,
  },
  careerRequirements: {
    table: 'career_requirements',
    columns: { id: 'text', careerId: 'text', domainId: 'text', weight: 'number', minLevel: 'number' },
    sharedRead: true,
  },
  careerPreferences: {
    table: 'career_preferences',
    columns: { id: 'text', studentId: 'text', careerId: 'text', selectedAt: 'text', isCurrent: 'boolean' },
    ...studentRecord,
  },
  careerMatches: {
    table: 'career_matches',
    columns: {
      id: 'text',
      studentId: 'text',
      careerId: 'text',
      score: 'number',
      classification: 'text',
      createdAt: 'text',
      algorithmVersion: 'text',
    },
    ...studentRecord,
  },
  careerValidationResults: {
    table: 'career_validation_results',
    columns: {
      id: 'text',
      studentId: 'text',
      careerId: 'text',
      score: 'number',
      classification: 'text',
      breakdown: 'json',
      factors: 'json',
      createdAt: 'text',
      algorithmVersion: 'text',
    },
    ...studentRecord,
  },
  skillGaps: {
    table: 'skill_gaps',
    columns: {
      id: 'text',
      studentId: 'text',
      careerId: 'text',
      domainId: 'text',
      currentLevel: 'number',
      requiredLevel: 'number',
      gap: 'number',
      priority: 'text',
      createdAt: 'text',
    },
    ...studentRecord,
  },
  developmentPlans: {
    table: 'development_plans',
    columns: { id: 'text', studentId: 'text', careerId: 'text', title: 'text', status: 'text', createdAt: 'text' },
    ...studentRecord,
  },
  developmentActivities: {
    table: 'development_activities',
    columns: {
      id: 'text',
      planId: 'text',
      studentId: 'text',
      title: 'text',
      domainId: 'text',
      description: 'text',
      objectives: 'json',
      difficulty: 'text',
      tier: 'text',
      durationHours: 'number',
      instructions: 'text',
      completionCriteria: 'text',
      knowledgeCheck: 'json',
      evidenceRequirements: 'text',
      status: 'text',
      progressPct: 'number',
      evidenceUrl: 'text',
      reflection: 'text',
      knowledgeCheckScore: 'number',
      startedAt: 'text',
      completedAt: 'text',
      order: 'number',
    },
    ...studentRecord,
  },
  developmentProgress: {
    table: 'development_progress',
    columns: {
      id: 'text',
      activityId: 'text',
      studentId: 'text',
      status: 'text',
      progressPct: 'number',
      evidenceUrl: 'text',
      reflection: 'text',
      knowledgeCheckScore: 'number',
      updatedAt: 'text',
    },
    ...studentRecord,
  },
  postAssessmentResults: {
    table: 'post_assessment_results',
    columns: {
      id: 'text',
      studentId: 'text',
      activityId: 'text',
      domainId: 'text',
      baselineLevel: 'number',
      newLevel: 'number',
      evidence: 'text',
      createdAt: 'text',
    },
    ...studentRecord,
  },
  supportRequests: {
    table: 'support_requests',
    columns: {
      id: 'text',
      studentId: 'text',
      subject: 'text',
      category: 'text',
      message: 'text',
      status: 'text',
      priority: 'text',
      createdAt: 'text',
      updatedAt: 'text',
    },
    ...studentRecord,
    studentWrite: true,
  },
  supportResponses: {
    table: 'support_responses',
    columns: { id: 'text', requestId: 'text', authorId: 'text', authorRole: 'text', message: 'text', createdAt: 'text' },
    owner: 'requestId',
    ownerKind: 'requestId',
  },
  activityLogs: {
    table: 'activity_logs',
    columns: {
      id: 'text',
      actorId: 'text',
      actorRole: 'text',
      action: 'text',
      entity: 'text',
      entityId: 'text',
      details: 'text',
      createdAt: 'text',
    },
    ownerKind: 'userId',
  },
  systemSettings: {
    table: 'system_settings',
    columns: { id: 'text', key: 'text', value: 'json', updatedBy: 'text', updatedAt: 'text' },
    sharedRead: true,
  },
  portfolioSettings: {
    table: 'portfolio_settings',
    columns: {
      id: 'text',
      studentId: 'text',
      headline: 'text',
      theme: 'text',
      sectionVisibility: 'json',
      isPublic: 'boolean',
      slug: 'text',
      updatedAt: 'text',
    },
    ...studentRecord,
    studentWrite: true,
  },
};

export const RESOURCE_ORDER = Object.keys(SCHEMA) as ResourceName[];

export function createTableSql(resource: ResourceName): string {
  const def = SCHEMA[resource];
  const columns = Object.entries(def.columns)
    .map(([name, type]) => {
      if (name === 'id') return `"id" TEXT PRIMARY KEY`;
      if (type === 'boolean') return `"${name}" INTEGER`;
      if (type === 'number') return `"${name}" REAL`;
      return `"${name}" TEXT`;
    })
    .join(', ');
  return `CREATE TABLE IF NOT EXISTS "${def.table}" (${columns});`;
}

export function indexSql(resource: ResourceName): string[] {
  const def = SCHEMA[resource];
  const statements: string[] = [];
  if (def.owner) {
    statements.push(`CREATE INDEX IF NOT EXISTS "idx_${def.table}_owner" ON "${def.table}" ("${def.owner}");`);
  }
  return statements;
}
