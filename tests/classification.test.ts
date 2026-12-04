import { describe, expect, it } from 'vitest';
import { COMPETENCY_DOMAINS } from '../src/data/competencyCatalog';
import {
  GRADUATE_DOMAINS,
  GRADUATE_QUESTIONNAIRE,
  GRADUATE_QUESTIONNAIRE_ID,
  buildGraduateQuestions,
  mapGraduateScoresToCore,
  withCoreMappedScores,
} from '../src/data/graduateAssessment';
import { evaluateCompetencies, scoreAssessment } from '../src/algorithms/competency';
import { validateRegistration } from '../src/shared/registration';
import { USER_TYPE_LABELS, userTypeOf, validateClassification } from '../src/shared/userType';
import { DEFAULT_QUESTIONNAIRE, buildQuestionnaireQuestions } from '../src/data/questionTemplates';
import type { StudentProfile } from '../src/types';

const baseProfile: StudentProfile = {
  id: 'stu_test',
  userId: 'usr_test',
  firstName: 'Test',
  lastName: 'User',
  contactEmail: 'test@example.edu',
  institution: 'Northbridge Institute of Technology',
  course: 'BS Information Technology',
  yearLevel: 4,
  userType: 'fourth_year',
  careerInterests: [],
  technicalSkills: [],
  softSkills: [],
  updatedAt: new Date().toISOString(),
};

describe('user classification', () => {
  it('labels both supported populations and defaults legacy records safely', () => {
    expect(USER_TYPE_LABELS.fourth_year).toBe('Fourth-Year IT Student');
    expect(USER_TYPE_LABELS.graduate).toBe('IT Graduate');
    expect(userTypeOf(baseProfile)).toBe('fourth_year');
    expect(userTypeOf({ ...baseProfile, userType: 'graduate' })).toBe('graduate');
    expect(userTypeOf(null)).toBe('fourth_year');
    // A historic record with no classification stays usable as a fourth-year student.
    const legacy = { ...baseProfile, userType: undefined } as unknown as StudentProfile;
    expect(userTypeOf(legacy)).toBe('fourth_year');
  });

  it('accepts fourth-year students and rejects lower year levels', () => {
    expect(validateClassification({ userType: 'fourth_year', yearLevel: 4 })).toBeNull();
    expect(validateClassification({ userType: 'fourth_year' })).toBeNull();
    expect(validateClassification({ userType: 'fourth_year', yearLevel: 3 })).toMatch(/fourth-year/i);
    expect(validateClassification({ userType: 'fourth_year', yearLevel: 1 })).toMatch(/fourth-year/i);
  });

  it('requires a plausible graduation year and an employment status for graduates', () => {
    const currentYear = new Date().getFullYear();
    expect(
      validateClassification({
        userType: 'graduate',
        graduationYear: currentYear - 1,
        employmentStatus: 'seeking',
      }),
    ).toBeNull();
    // Graduates without employment are fully supported.
    expect(
      validateClassification({
        userType: 'graduate',
        graduationYear: currentYear,
        employmentStatus: 'not_seeking',
      }),
    ).toBeNull();
    expect(validateClassification({ userType: 'graduate', employmentStatus: 'seeking' })).toMatch(/graduation year/i);
    expect(validateClassification({ userType: 'graduate', graduationYear: 1900, employmentStatus: 'seeking' })).toMatch(
      /graduation year/i,
    );
    expect(
      validateClassification({ userType: 'graduate', graduationYear: currentYear, employmentStatus: 'retired' }),
    ).toMatch(/employment status/i);
    expect(validateClassification({ userType: 'first_year' })).toMatch(/fourth-year IT student or an IT graduate/i);
  });

  it('validates complete registration payloads', () => {
    const valid = {
      email: 'sam.lee@example.edu',
      password: 'Student123!',
      firstName: 'Sam',
      lastName: 'Lee',
      institution: 'Northbridge Institute of Technology',
      course: 'BS IT',
      userType: 'fourth_year' as const,
      yearLevel: 4,
    };
    expect(validateRegistration(valid)).toBeNull();
    expect(validateRegistration({ ...valid, password: 'short' })).toMatch(/at least 8/i);
    expect(validateRegistration({ ...valid, email: 'nope' })).toMatch(/valid email/i);
    expect(validateRegistration({ ...valid, yearLevel: 2 })).toMatch(/fourth-year/i);
  });
});

describe('graduate professional assessment', () => {
  const coreIds = new Set(COMPETENCY_DOMAINS.map((domain) => domain.id));
  const questions = buildGraduateQuestions();

  it('defines fifteen unique professional dimensions', () => {
    expect(GRADUATE_DOMAINS).toHaveLength(15);
    expect(new Set(GRADUATE_DOMAINS.map((domain) => domain.id)).size).toBe(15);
    expect(GRADUATE_QUESTIONNAIRE.audience).toBe('graduate');
    expect(GRADUATE_QUESTIONNAIRE.id).toBe(GRADUATE_QUESTIONNAIRE_ID);
    for (const domain of GRADUATE_DOMAINS) {
      if (domain.coreDomainId) expect(coreIds.has(domain.coreDomainId)).toBe(true);
    }
  });

  it('builds one scored question per dimension with provenance options', () => {
    expect(questions).toHaveLength(15);
    expect(new Set(questions.map((question) => question.domainId)).size).toBe(15);
    for (const question of questions) {
      expect(question.options.map((option) => option.score)).toEqual([0, 1, 2, 3, 4]);
      expect(question.weight).toBeGreaterThan(0);
    }
    const provenance = questions[0].options.map((option) => option.label).join(' ');
    expect(provenance).toMatch(/coursework/i);
    expect(provenance).toMatch(/academic project/i);
    expect(provenance).toMatch(/professional employment/i);
  });

  it('scores to 100 when every strongest option is selected', () => {
    const answers = Object.fromEntries(
      questions.map((question) => [question.id, [question.options[question.options.length - 1].id]]),
    );
    const scored = scoreAssessment({
      questions,
      answers,
      domains: [...COMPETENCY_DOMAINS, ...GRADUATE_DOMAINS],
      attemptId: 'att_grad_test',
    });
    expect(scored.overallScore).toBe(100);
    expect(scored.overallLevel).toBe(4);
    expect(scored.domainScores.filter((score) => score.questionsTotal > 0)).toHaveLength(15);
    expect(scored.unanswered).toHaveLength(0);
  });

  it('maps professional dimensions onto core domains deterministically', () => {
    const answers = Object.fromEntries(
      questions.map((question) => [question.id, [question.options[2].id]]),
    );
    const scored = scoreAssessment({
      questions,
      answers,
      domains: [...COMPETENCY_DOMAINS, ...GRADUATE_DOMAINS],
      attemptId: 'att_grad_map',
    });
    const mapped = mapGraduateScoresToCore(scored.domainScores, GRADUATE_DOMAINS);
    expect(mapped.length).toBeGreaterThan(0);
    expect(mapped.length).toBe(new Set(GRADUATE_DOMAINS.map((domain) => domain.coreDomainId ?? '')).size - 1);
    for (const entry of mapped) {
      expect(coreIds.has(entry.domainId)).toBe(true);
      expect(entry.dimensions.length).toBeGreaterThan(0);
      expect(entry.percentage).toBeGreaterThan(0);
      expect(entry.level).toBeGreaterThanOrEqual(0);
      expect(entry.level).toBeLessThanOrEqual(4);
    }
    // The same scores always produce the same mapped evidence.
    expect(mapGraduateScoresToCore(scored.domainScores, GRADUATE_DOMAINS)).toEqual(mapped);
  });

  it('feeds mapped core scores into competency aggregation', () => {
    const answers = Object.fromEntries(
      questions.map((question) => [question.id, [question.options[4].id]]),
    );
    const scored = scoreAssessment({
      questions,
      answers,
      domains: [...COMPETENCY_DOMAINS, ...GRADUATE_DOMAINS],
      attemptId: 'att_grad_core',
    });
    const aggregated = withCoreMappedScores(scored.domainScores, [...COMPETENCY_DOMAINS, ...GRADUATE_DOMAINS]);
    const coreScores = aggregated.filter((score) => coreIds.has(score.domainId) && score.questionsTotal > 0);
    expect(coreScores.length).toBe(9);
    expect(coreScores.every((score) => score.percentage === 100)).toBe(true);
    // The zero-question core rows must be replaced, so the aggregator reads 100%.
    const { competencies } = evaluateCompetencies({
      domains: [...COMPETENCY_DOMAINS, ...GRADUATE_DOMAINS],
      assessmentDomainScores: aggregated,
      selfLevels: [],
      projectDomainIds: [],
      certificationDomainIds: [],
      verifiedLevels: [],
      adminEvidenceDomainIds: [],
    });
    for (const coreId of ['dom_se', 'dom_web', 'dom_db', 'dom_net', 'dom_sec', 'dom_cloud', 'dom_ux', 'dom_sys', 'dom_sup']) {
      expect(competencies.find((entry) => entry.domainId === coreId)?.assessmentLevel).toBe(4);
    }
    // A fourth-year result contains no graduate dimensions, so it is unchanged.
    const coreOnly = withCoreMappedScores(scored.domainScores.filter((score) => coreIds.has(score.domainId)), [
      ...COMPETENCY_DOMAINS,
      ...GRADUATE_DOMAINS,
    ]);
    expect(coreOnly.length).toBe(10);
  });

  it('keeps the fourth-year instrument separate from the graduate one', () => {
    expect(DEFAULT_QUESTIONNAIRE.id).toBe('qn_core_it');
    expect(DEFAULT_QUESTIONNAIRE.id).not.toBe(GRADUATE_QUESTIONNAIRE_ID);
    const coreQuestions = buildQuestionnaireQuestions(
      DEFAULT_QUESTIONNAIRE.id,
      Object.fromEntries(COMPETENCY_DOMAINS.map((domain) => [domain.code, domain.id])),
    );
    expect(coreQuestions).toHaveLength(20);
    const coreDomainIds = new Set(coreQuestions.map((question) => question.domainId));
    expect([...coreDomainIds].every((id) => coreIds.has(id))).toBe(true);
  });
});
