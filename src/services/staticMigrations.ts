import type { SkillFolioDatabase } from './resources';
import {
  GRADUATE_DOMAINS,
  GRADUATE_QUESTIONNAIRE,
  GRADUATE_QUESTIONNAIRE_ID,
  buildGraduateQuestions,
} from '../data/graduateAssessment';

const GRADUATE_VERSION_ID = 'qnv_grad_professional_v1';

/**
 * Additive migration for browser storage created before the classification and
 * graduate assessment existed. Nothing is deleted: missing catalogue rows are
 * added, and profiles without a classification default to fourth-year student.
 */
export function migrateStaticDatabase(database: SkillFolioDatabase): boolean {
  let changed = false;

  for (const profile of database.studentProfiles) {
    if (!profile.userType) {
      profile.userType = 'fourth_year';
      changed = true;
    }
  }

  for (const domain of GRADUATE_DOMAINS) {
    if (!database.competencyDomains.some((entry) => entry.id === domain.id)) {
      database.competencyDomains.push(domain);
      changed = true;
    }
  }

  const core = database.questionnaires.find((entry) => entry.id === 'qn_core_it');
  if (core && !core.audience) {
    core.audience = 'fourth_year';
    changed = true;
  }

  if (!database.questionnaires.some((entry) => entry.id === GRADUATE_QUESTIONNAIRE_ID)) {
    const questions = buildGraduateQuestions();
    database.questionnaires.push({
      ...GRADUATE_QUESTIONNAIRE,
      createdBy: 'usr_admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    database.questionnaireVersions.push({
      id: GRADUATE_VERSION_ID,
      questionnaireId: GRADUATE_QUESTIONNAIRE_ID,
      version: 1,
      status: 'published',
      changeNote: 'Graduate professional assessment added by an additive local migration.',
      content: {
        questionnaireId: GRADUATE_QUESTIONNAIRE_ID,
        title: GRADUATE_QUESTIONNAIRE.title,
        description: GRADUATE_QUESTIONNAIRE.description,
        version: 1,
        frozenAt: new Date().toISOString(),
        questions,
      },
      validatedBy: 'usr_admin',
      validationNotes: 'Seeded published version, unchanged from the repository template.',
      createdAt: new Date().toISOString(),
      publishedAt: new Date().toISOString(),
      archivedAt: null,
    });
    database.questions.push(...questions);
    database.answerOptions.push(...questions.flatMap((question) => question.options));
    changed = true;
  }

  return changed;
}
