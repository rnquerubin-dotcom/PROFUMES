import { describe, expect, it } from 'vitest';
import { computeAcademicPerformance, type AcademicGradeInput } from '../src/algorithms/academic';
import { evaluateCompetencies, scoreAssessment } from '../src/algorithms/competency';
import { matchCareer } from '../src/algorithms/careerMatch';
import { validateCareer } from '../src/algorithms/careerValidation';
import { computeSkillGaps } from '../src/algorithms/skillGap';
import { evaluateActivityCompletion, scoreKnowledgeCheck } from '../src/algorithms/development';
import { computePortfolioCompletion } from '../src/algorithms/portfolio';
import { DEFAULT_VALIDATION_WEIGHTS } from '../src/shared/constants';
import type {
  CareerPreference,
  CareerRequirement,
  CareerRole,
  Certification,
  CompetencyDomain,
  CompetencyLevel,
  DevelopmentActivity,
  GradeStatus,
  PortfolioSettings,
  Project,
  Question,
  StudentCompetency,
  StudentProfile,
} from '../src/types';

const domains: CompetencyDomain[] = [
  { id: 'd1', code: 'SD', name: 'Software Development', description: 'Building software', color: '#111111' },
  { id: 'd2', code: 'DB', name: 'Database Management', description: 'Modelling data', color: '#222222' },
];

function grade(
  id: string,
  gradeValue: number | null,
  status: GradeStatus,
  units: number,
  semesterId: string,
  semesterLabel: string,
): AcademicGradeInput {
  return {
    gradeId: id,
    gradeValue,
    status,
    units,
    semesterId,
    semesterLabel,
    academicYearName: '2024-2025',
    subjectCode: id.toUpperCase(),
    subjectTitle: `Subject ${id}`,
  };
}

const career: CareerRole = {
  id: 'c1',
  code: 'software-developer',
  title: 'Software Developer',
  description: 'Builds and maintains software systems.',
  responsibilities: ['Write code'],
  technologies: ['TypeScript'],
  recommendedCertifications: [],
  suggestedProjects: [],
  recommendations: [],
  isActive: true,
};

const requirements: CareerRequirement[] = [
  { id: 'r1', careerId: 'c1', domainId: 'd1', weight: 0.5, minLevel: 3 },
  { id: 'r2', careerId: 'c1', domainId: 'd2', weight: 0.5, minLevel: 2 },
];

function competency(domainId: string, computedLevel: CompetencyLevel): StudentCompetency {
  return {
    id: `sc-${domainId}`,
    studentId: 'stu1',
    domainId,
    selfLevel: 4,
    assessmentLevel: computedLevel,
    projectLevel: 0,
    certificationLevel: 0,
    verifiedLevel: 0,
    computedLevel,
    updatedAt: new Date('2026-01-01').toISOString(),
  };
}

const profile: StudentProfile = {
  id: 'stu1',
  userId: 'usr1',
  firstName: 'Alex',
  lastName: 'Reyes',
  contactEmail: 'alex@example.edu',
  institution: 'Northbridge Institute of Technology',
  course: 'BS Information Technology',
  userType: 'fourth_year',
  yearLevel: 3,
  academicHistory: 'Completed three years of IT coursework with consistent performance.',
  professionalSummary:
    'Third-year IT student focused on full-stack web development, testing and accessible interface design.',
  careerInterests: ['Software Developer'],
  technicalSkills: ['TypeScript', 'React'],
  softSkills: ['Communication', 'Teamwork', 'Problem solving'],
  updatedAt: new Date('2026-01-01').toISOString(),
};

const settings: PortfolioSettings = {
  id: 'ps1',
  studentId: 'stu1',
  headline: 'Full-stack student',
  theme: 'modern',
  sectionVisibility: {},
  isPublic: false,
  slug: 'alex-reyes',
  updatedAt: new Date('2026-01-01').toISOString(),
};

describe('Academic performance algorithm', () => {
  const grades = [
    grade('a', 90, 'verified', 3, 's1', 'First Semester'),
    grade('b', 80, 'verified', 2, 's1', 'First Semester'),
    grade('c', 70, 'verified', 3, 's2', 'Second Semester'),
    grade('d', 60, 'pending', 1, 's2', 'Second Semester'),
    grade('e', null, 'pending', 3, 's2', 'Second Semester'),
  ];

  it('computes unit-weighted semester and cumulative averages', () => {
    const result = computeAcademicPerformance(grades);
    expect(result.semesterSummaries[0].average).toBe(86);
    expect(result.semesterSummaries[1].average).toBe(70);
    expect(result.cumulativeAverage).toBe(80);
    expect(result.unitsEarned).toBe(5);
  });

  it('excludes unverified and incomplete records with reasons', () => {
    const result = computeAcademicPerformance(grades);
    expect(result.included).toHaveLength(3);
    expect(result.excluded.map((entry) => entry.gradeId)).toEqual(['d', 'e']);
    expect(result.excluded[0].reason).toMatch(/Unverified/);
  });

  it('honours a policy that includes unverified grades', () => {
    const result = computeAcademicPerformance(grades, { includeUnverified: true, includeIncomplete: false });
    expect(result.included).toHaveLength(4);
    expect(result.cumulativeAverage).toBe(77.78);
  });

  it('rejects out-of-range grades and handles no records', () => {
    const result = computeAcademicPerformance([grade('x', 140, 'verified', 3, 's1', 'First Semester')]);
    expect(result.cumulativeAverage).toBeNull();
    expect(result.excluded[0].reason).toMatch(/outside the configured range/);

    const empty = computeAcademicPerformance([]);
    expect(empty.cumulativeAverage).toBeNull();
    expect(empty.trendDirection).toBe('insufficient');
    expect(empty.algorithmVersion).toBe('academic-performance@1.0.0');
  });
});

describe('IT competency evaluation algorithm', () => {
  const questions: Question[] = [
    {
      id: 'q1',
      questionnaireId: 'qn1',
      domainId: 'd1',
      type: 'single',
      prompt: 'Which keyword declares a constant?',
      weight: 2,
      maxSelections: 1,
      enabled: true,
      order: 1,
      options: [
        { id: 'o1', questionId: 'q1', label: 'const', score: 1, order: 1 },
        { id: 'o2', questionId: 'q1', label: 'var', score: 0, order: 2 },
      ],
    },
    {
      id: 'q2',
      questionnaireId: 'qn1',
      domainId: 'd1',
      type: 'multiple',
      prompt: 'Select the HTTP safe methods',
      weight: 1,
      maxSelections: 2,
      enabled: true,
      order: 2,
      options: [
        { id: 'a', questionId: 'q2', label: 'GET', score: 1, order: 1 },
        { id: 'b', questionId: 'q2', label: 'HEAD', score: 1, order: 2 },
        { id: 'c', questionId: 'q2', label: 'POST', score: 0, order: 3 },
      ],
    },
  ];

  it('scores a complete attempt and maps the level', () => {
    const result = scoreAssessment({
      questions,
      answers: { q1: ['o1'], q2: ['a', 'b'] },
      domains,
      attemptId: 'att1',
    });
    expect(result.overallScore).toBe(100);
    expect(result.overallLevel).toBe(4);
    expect(result.domainScores.find((entry) => entry.domainId === 'd1')?.percentage).toBe(100);
    expect(result.unanswered).toHaveLength(0);
    expect(result.responses).toHaveLength(2);
  });

  it('scores unanswered questions as zero and reports them', () => {
    const result = scoreAssessment({ questions, answers: {}, domains });
    expect(result.overallScore).toBe(0);
    expect(result.overallLevel).toBe(0);
    expect(result.unanswered).toEqual(['q1', 'q2']);
  });

  it('keeps self-declared evidence from raising the computed level', () => {
    const { competencies } = evaluateCompetencies({
      domains,
      assessmentDomainScores: [],
      selfLevels: [{ domainId: 'd1', level: 4 }],
      projectDomainIds: [],
      certificationDomainIds: [],
      verifiedLevels: [],
      adminEvidenceDomainIds: [],
    });
    const d1 = competencies.find((entry) => entry.domainId === 'd1');
    expect(d1?.selfLevel).toBe(4);
    expect(d1?.computedLevel).toBe(0);
  });

  it('caps project evidence at Proficient and credits verified certification evidence', () => {
    const { competencies } = evaluateCompetencies({
      domains,
      assessmentDomainScores: [],
      selfLevels: [],
      projectDomainIds: ['d1', 'd1'],
      certificationDomainIds: [{ domainId: 'd2', verified: true }],
      verifiedLevels: [],
      adminEvidenceDomainIds: [],
    });
    expect(competencies.find((entry) => entry.domainId === 'd1')?.computedLevel).toBe(3);
    expect(competencies.find((entry) => entry.domainId === 'd2')?.computedLevel).toBe(3);
  });
});

describe('Career matching algorithm', () => {
  const competencies = [competency('d1', 2), competency('d2', 2)];

  it('produces a weighted, reproducible score with contributions', () => {
    const result = matchCareer(career, requirements, competencies, domains);
    expect(result.score).toBeCloseTo(83.33, 2);
    expect(result.classification).toBe('Strong Alignment');
    expect(result.contributions).toHaveLength(2);
    expect(result.contributions[0].attainedRatio).toBeCloseTo(0.6667, 3);
    expect(result.missingEvidence).toHaveLength(0);
    expect(result.algorithmVersion).toBe('career-match@1.0.0');
  });

  it('flags missing evidence instead of silently treating it as zero', () => {
    const result = matchCareer(career, requirements, [], domains);
    expect(result.score).toBe(0);
    expect(result.missingEvidence).toHaveLength(2);
    expect(result.breakdown.assumptions.join(' ')).toMatch(/missing competency/i);
  });
});

describe('Career validation algorithm', () => {
  const project: Project = {
    id: 'p1',
    studentId: 'stu1',
    title: 'Campus scheduler',
    description: 'Timetable planner',
    objectives: 'Ship a scheduler',
    category: 'academic',
    technologies: ['TypeScript'],
    skills: ['Modelling'],
    domainIds: ['d1'],
    contribution: 'Built the API',
    completionDate: '2025-12-01',
    status: 'completed',
    screenshots: [],
    createdAt: '2025-11-01T00:00:00.000Z',
  };
  const certification: Certification = {
    id: 'cert1',
    studentId: 'stu1',
    name: 'Cloud Foundations',
    issuer: 'Cloud Academy',
    issueDate: '2025-10-01',
    category: 'certification',
    domainIds: ['d2'],
    status: 'verified',
    createdAt: '2025-10-02T00:00:00.000Z',
  };

  it('weights competency alignment highest and explains every factor', () => {
    const academic = computeAcademicPerformance([
      grade('a', 90, 'verified', 3, 's1', 'First Semester'),
      grade('b', 80, 'verified', 2, 's1', 'First Semester'),
    ]);
    const result = validateCareer({
      studentId: 'stu1',
      career,
      requirements,
      competencies: [competency('d1', 2), competency('d2', 2)],
      domains,
      academic,
      projects: [project],
      certifications: [certification],
      careerInterests: ['Software Developer'],
      weights: DEFAULT_VALIDATION_WEIGHTS,
    });

    expect(result.factors).toHaveLength(5);
    const competencyFactor = result.factors.find((factor) => factor.key === 'competency');
    expect(competencyFactor?.weight).toBeCloseTo(0.6, 5);
    expect(competencyFactor?.score).toBeCloseTo(83.33, 2);
    const contributionTotal = result.factors.reduce((total, factor) => total + (factor.score / 100) * factor.weight * 100, 0);
    expect(result.score).toBeCloseTo(contributionTotal, 1);
    expect(result.score).toBeCloseTo(87.9, 1);
    expect(result.classification).toBe('Strong Alignment');
    expect(result.algorithmVersion).toBe('career-validation@1.0.0');
    expect(result.breakdown.assumptions.join(' ')).toMatch(/never|not.*predict/i);
  });

  it('never prevents a career choice even with no evidence', () => {
    const academic = computeAcademicPerformance([]);
    const result = validateCareer({
      studentId: 'stu1',
      career,
      requirements,
      competencies: [],
      domains,
      academic,
      projects: [],
      certifications: [],
      careerInterests: [],
      weights: DEFAULT_VALIDATION_WEIGHTS,
    });
    expect(result.score).toBe(0);
    expect(result.classification).toBe('Needs Further Development');
    expect(result.gaps.gaps).toHaveLength(2);
    expect(result.factors.some((factor) => factor.status === 'gap')).toBe(true);
  });
});

describe('Skill gap algorithm', () => {
  it('separates met requirements from missing skills and priorities', () => {
    const result = computeSkillGaps('stu1', career, requirements, [competency('d1', 2), competency('d2', 2)], domains);
    expect(result.readiness).toBe(50);
    expect(result.met).toHaveLength(1);
    expect(result.insufficient).toHaveLength(1);
    expect(result.missingSkills).toHaveLength(0);
    expect(result.insufficient[0].priority).toBe('high');
    expect(result.insufficient[0].gap).toBe(1);
  });

  it('reports a completely missing domain as a missing skill', () => {
    const result = computeSkillGaps('stu1', career, requirements, [], domains);
    expect(result.missingSkills).toHaveLength(2);
    expect(result.readiness).toBe(0);
  });
});

describe('Development progress algorithm', () => {
  const activity: Pick<DevelopmentActivity, 'id' | 'domainId' | 'knowledgeCheck' | 'evidenceRequirements' | 'tier'> = {
    id: 'act1',
    domainId: 'd1',
    tier: 'core',
    knowledgeCheck: { question: 'Pick the safe method', options: ['GET', 'POST'], correctIndex: 0 },
    evidenceRequirements: 'Repository link and reflection',
  };

  it('scores knowledge checks with a 70% pass mark', () => {
    expect(scoreKnowledgeCheck(activity, [0, 0])).toEqual({ score: 100, passed: true });
    expect(scoreKnowledgeCheck(activity, [1, 1]).passed).toBe(false);
    expect(scoreKnowledgeCheck({ knowledgeCheck: null }, [])).toEqual({ score: null, passed: false });
  });

  it('credits one level only with a passed check and accepted evidence', () => {
    const result = evaluateActivityCompletion({
      activity,
      knowledgeCheckAnswers: [0, 0],
      evidenceUrl: 'https://github.com/example/repo',
      reflection: 'I learned how idempotent methods keep retries safe.',
      baselineLevel: 1,
    });
    expect(result.status).toBe('completed');
    expect(result.creditedLevel).toBe(2);
    expect(result.progressPct).toBe(100);
  });

  it('does not credit a level for completion without evidence', () => {
    const result = evaluateActivityCompletion({
      activity,
      knowledgeCheckAnswers: [0, 0],
      evidenceUrl: null,
      reflection: null,
      baselineLevel: 1,
    });
    expect(result.status).toBe('in_progress');
    expect(result.creditedLevel).toBe(1);
    expect(result.improvementDemonstrated).toBe(false);
    expect(result.notes.join(' ')).toMatch(/No practical evidence/);
  });

  it('credits a demonstrated post-assessment improvement directly', () => {
    const result = evaluateActivityCompletion({
      activity: { ...activity, knowledgeCheck: null },
      baselineLevel: 1,
      postAssessmentLevel: 3,
    });
    expect(result.creditedLevel).toBe(3);
    expect(result.status).toBe('completed');
  });
});

describe('Portfolio completion algorithm', () => {
  const project: Project = {
    id: 'p1',
    studentId: 'stu1',
    title: 'Campus scheduler',
    description: 'Timetable planner',
    objectives: 'Ship a scheduler',
    category: 'academic',
    technologies: ['TypeScript'],
    skills: [],
    domainIds: ['d1'],
    contribution: 'Built the API',
    completionDate: '2025-12-01',
    status: 'completed',
    screenshots: [],
    createdAt: '2025-11-01T00:00:00.000Z',
  };
  const certification: Certification = {
    id: 'cert1',
    studentId: 'stu1',
    name: 'Cloud Foundations',
    issuer: 'Cloud Academy',
    issueDate: '2025-10-01',
    category: 'certification',
    domainIds: ['d2'],
    status: 'verified',
    createdAt: '2025-10-02T00:00:00.000Z',
  };
  const preference: CareerPreference = {
    id: 'pref1',
    studentId: 'stu1',
    careerId: 'c1',
    selectedAt: '2025-10-01T00:00:00.000Z',
    isCurrent: true,
  };

  it('reaches 100% when every weighted section is complete', () => {
    const result = computePortfolioCompletion({
      profile,
      competencies: [competency('d1', 2), competency('d2', 3), competency('d3' as string, 1)],
      projects: [project],
      certifications: [certification],
      preference,
      career,
      settings,
    });
    expect(result.percent).toBe(100);
    expect(result.completeCount).toBe(result.totalCount);
  });

  it('flags sections awaiting evidence separately', () => {
    const pending: Certification = { ...certification, status: 'pending' };
    const result = computePortfolioCompletion({
      profile: { ...profile, professionalSummary: null, softSkills: [] },
      competencies: [],
      projects: [{ ...project, status: 'in_progress' }],
      certifications: [pending],
      preference: null,
      career: null,
      settings,
    });
    expect(result.percent).toBeLessThan(50);
    const certSection = result.sections.find((section) => section.key === 'certifications');
    expect(certSection?.complete).toBe(false);
    expect(certSection?.awaitingEvidence).toBe(true);
  });

  it('honours visibility settings and reports the algorithm version', () => {
    const result = computePortfolioCompletion({
      profile,
      competencies: [],
      projects: [],
      certifications: [],
      preference: null,
      career: null,
      settings: { ...settings, sectionVisibility: { profile: false } },
    });
    expect(result.sections.find((section) => section.key === 'profile')?.complete).toBe(false);
    expect(result.algorithmVersion).toBe('portfolio-completion@1.0.0');
  });
});
