import { randomBytes } from 'node:crypto';
import type { QuestionnaireSnapshot } from '../src/types';
import { computeAcademicPerformance, type AcademicPolicy } from '../src/algorithms/academic';
import { evaluateCompetencies, scoreAssessment } from '../src/algorithms/competency';
import { matchCareer } from '../src/algorithms/careerMatch';
import { validateCareer } from '../src/algorithms/careerValidation';
import { evaluateActivityCompletion } from '../src/algorithms/development';
import { buildActivityTemplates } from '../src/data/activityTemplates';
import { mapGraduateScoresToCore, withCoreMappedScores } from '../src/data/graduateAssessment';
import { validateClassification } from '../src/shared/userType';
import { DEFAULT_VALIDATION_WEIGHTS } from '../src/shared/constants';
import { db, decodeRow, findOne, hydrateQuestions, insertRow, listAll, rowById, selectRows, updateRow } from './store';
import { logActivity, type AuthenticatedActor } from './auth';
import { HttpError } from './errors';
import type { ResourceName } from '../src/services/resources';

const newId = (prefix: string) => `${prefix}_${randomBytes(8).toString('hex')}`;
const now = () => new Date().toISOString();

function all(resource: ResourceName): any[] {
  return listAll(resource).map((row) => decodeRow(resource, row));
}

function one(resource: ResourceName, where: Record<string, unknown>): any | null {
  const row = findOne(resource, where);
  return row ? decodeRow(resource, row) : null;
}

function requireStudent(actor: AuthenticatedActor): AuthenticatedActor & { studentId: string } {
  if (actor.role !== 'student' || !actor.studentId) throw new HttpError('Student access is required.', 403);
  return actor as AuthenticatedActor & { studentId: string };
}

function requireAdmin(actor: AuthenticatedActor): AuthenticatedActor {
  if (actor.role !== 'admin') throw new HttpError('Administrator access is required.', 403);
  return actor;
}

function audit(actor: AuthenticatedActor, action: string, entity: ResourceName, entityId: string | null, details: string) {
  logActivity(actor, action, entity, entityId, details);
}

function activePolicy(): Partial<AcademicPolicy> | null {
  const scale = one('gradingScales', { isActive: 1 });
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

function academicFor(studentId: string) {
  const grades = all('grades').filter((grade) => grade.studentId === studentId);
  const subjects = all('subjects');
  const semesters = all('semesters');
  const years = all('academicYears');
  return computeAcademicPerformance(
    grades.map((grade) => {
      const subject = subjects.find((entry) => entry.id === grade.subjectId);
      const semester = semesters.find((entry) => entry.id === grade.semesterId);
      const year = years.find((entry) => entry.id === grade.academicYearId);
      return {
        gradeId: grade.id,
        gradeValue: grade.gradeValue,
        status: grade.status,
        units: subject?.units ?? 0,
        semesterId: grade.semesterId,
        semesterLabel: semester?.label ?? 'Semester',
        academicYearName: year?.name ?? 'Academic Year',
        subjectCode: subject?.code ?? 'Subject',
        subjectTitle: subject?.title ?? 'Subject',
      };
    }),
    activePolicy(),
  );
}

function validationWeights() {
  const setting = one('systemSettings', { key: 'validation.weights' });
  return { ...DEFAULT_VALIDATION_WEIGHTS, ...((setting?.value as Record<string, number>) ?? {}) };
}

function recomputeCompetencies(studentId: string): void {
  const domains = all('competencyDomains');
  const results = all('assessmentResults')
    .filter((entry) => entry.studentId === studentId)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const latest = results[0];
  const existing = all('studentCompetencies').filter((entry) => entry.studentId === studentId);
  const projects = all('projects').filter((entry) => entry.studentId === studentId && entry.status === 'completed');
  const certifications = all('certifications').filter((entry) => entry.studentId === studentId);
  const adminEvidence = all('competencyEvidence').filter(
    (entry) => entry.studentId === studentId && entry.source === 'admin',
  );

  const { competencies } = evaluateCompetencies({
    domains,
    assessmentDomainScores: withCoreMappedScores(latest?.domainScores ?? [], domains),
    selfLevels: existing.map((entry) => ({ domainId: entry.domainId, level: entry.selfLevel })),
    projectDomainIds: projects.flatMap((project) => project.domainIds ?? []),
    certificationDomainIds: certifications.flatMap((certification) =>
      (certification.domainIds ?? []).map((domainId: string) => ({
        domainId,
        verified: certification.status === 'verified',
      })),
    ),
    verifiedLevels: existing.map((entry) => ({ domainId: entry.domainId, level: entry.verifiedLevel })),
    adminEvidenceDomainIds: adminEvidence.map((entry) => entry.domainId),
  });

  for (const domain of domains) {
    const derived = competencies.find((entry) => entry.domainId === domain.id);
    if (!derived) continue;
    const current = existing.find((entry) => entry.domainId === domain.id);
    const payload = {
      selfLevel: derived.selfLevel,
      assessmentLevel: derived.assessmentLevel,
      projectLevel: derived.projectLevel,
      certificationLevel: derived.certificationLevel,
      verifiedLevel: derived.verifiedLevel,
      computedLevel: derived.computedLevel,
      updatedAt: now(),
    };
    if (current) updateRow('studentCompetencies', current.id, payload);
    else
      insertRow('studentCompetencies', {
        id: newId('sc'),
        studentId,
        domainId: domain.id,
        ...payload,
      });
  }
}

function recomputeMatches(studentId: string): void {
  const competencies = all('studentCompetencies').filter((entry) => entry.studentId === studentId);
  const requirements = all('careerRequirements');
  const domains = all('competencyDomains');
  for (const career of all('careerRoles').filter((role) => role.isActive)) {
    const result = matchCareer(career, requirements, competencies, domains);
    const existing = findOne('careerMatches', { studentId, careerId: career.id });
    const payload = {
      score: result.score,
      classification: result.classification,
      createdAt: now(),
      algorithmVersion: result.algorithmVersion,
    };
    if (existing) updateRow('careerMatches', String(existing.id), payload);
    else insertRow('careerMatches', { id: newId('cm'), studentId, careerId: career.id, ...payload });
  }
}

function buildValidation(studentId: string, careerId: string) {
  const career = one('careerRoles', { id: careerId, isActive: 1 }) ?? one('careerRoles', { id: careerId });
  if (!career) throw new HttpError('Career role not found.', 404);
  const profile = one('studentProfiles', { id: studentId });
  const validation = validateCareer({
    studentId,
    career,
    requirements: all('careerRequirements'),
    competencies: all('studentCompetencies').filter((entry) => entry.studentId === studentId),
    domains: all('competencyDomains'),
    academic: academicFor(studentId),
    projects: all('projects').filter((entry) => entry.studentId === studentId),
    certifications: all('certifications').filter((entry) => entry.studentId === studentId),
    careerInterests: profile?.careerInterests ?? [],
    weights: validationWeights(),
  });
  return { career, validation, profile };
}

export async function runServerAction(
  name: string,
  payload: Record<string, any>,
  actor: AuthenticatedActor,
): Promise<unknown> {
  switch (name) {
    case 'assessment.submit': {
      const student = requireStudent(actor);
      const questionnaire = one('questionnaires', { id: payload.questionnaireId });
      if (!questionnaire) throw new HttpError('Questionnaire not found.', 404);
      const versionRow = payload.versionId
        ? rowById('questionnaireVersions', String(payload.versionId))
        : findOne('questionnaireVersions', { questionnaireId: questionnaire.id, status: 'published' });
      if (!versionRow) throw new HttpError('No published version of this questionnaire is available.', 409);
      const version = decodeRow('questionnaireVersions', versionRow)!;
      if (version.status !== 'published') throw new HttpError('This assessment version is not open for responses.', 409);
      const snapshot = version.content as QuestionnaireSnapshot;
      if (!snapshot || !Array.isArray(snapshot.questions)) throw new HttpError('Assessment version is corrupted.', 500);
      const answers = (payload.answers ?? {}) as Record<string, string[]>;
      const unanswered = snapshot.questions.filter(
        (question) => question.enabled && (!answers[question.id] || answers[question.id].length === 0),
      );
      if (unanswered.length > 0) {
        throw new HttpError(
          `Please answer all questions before submitting. ${unanswered.length} question(s) are unanswered.`,
          422,
        );
      }
      const attemptId = newId('att');
      const scored = scoreAssessment({
        questions: snapshot.questions,
        answers,
        domains: all('competencyDomains'),
        attemptId,
        assessmentType: payload.assessmentType === 'post' ? 'post' : 'pre',
      });
      const timestamp = now();
      insertRow('assessmentAttempts', {
        id: attemptId,
        studentId: student.studentId,
        questionnaireId: questionnaire.id,
        versionId: version.id,
        questionnaireVersion: version.version,
        status: 'completed',
        startedAt: timestamp,
        submittedAt: timestamp,
        overallScore: scored.overallScore,
        overallLevel: scored.overallLevel,
        assessmentType: payload.assessmentType === 'post' ? 'post' : 'pre',
      });
      for (const response of scored.responses) {
        insertRow('assessmentResponses', { ...response });
      }
      insertRow('assessmentResults', {
        id: newId('res'),
        attemptId,
        studentId: student.studentId,
        versionId: version.id,
        overallScore: scored.overallScore,
        overallLevel: scored.overallLevel,
        domainScores: scored.domainScores,
        breakdown: scored.breakdown,
        createdAt: timestamp,
      });
      const isGraduateInstrument =
        (questionnaire as { audience?: string }).audience === 'graduate' ||
        questionnaire.id === 'qn_grad_professional';
      const evidenceRows = isGraduateInstrument
        ? mapGraduateScoresToCore(scored.domainScores, all('competencyDomains')).map((entry) => ({
            domainId: entry.domainId,
            label: `Graduate assessment: ${entry.percentage}% (level ${entry.level}; ${entry.dimensions.join(', ')})`,
          }))
        : scored.domainScores
            .filter((entry) => entry.questionsAnswered > 0)
            .map((entry) => ({
              domainId: entry.domainId,
              label: `${payload.assessmentType === 'post' ? 'Post' : 'Pre'}-assessment: ${entry.percentage}% (level ${entry.level})`,
            }));
      for (const evidenceRow of evidenceRows) {
        insertRow('competencyEvidence', {
          id: newId('cev'),
          studentId: student.studentId,
          domainId: evidenceRow.domainId,
          source: 'assessment',
          refId: attemptId,
          label: evidenceRow.label,
          verified: true,
          createdAt: timestamp,
        });
      }
      recomputeCompetencies(student.studentId);
      audit(actor, 'Submitted assessment', 'assessmentAttempts', attemptId, `Scored ${scored.overallScore}% on version ${version.version}.`);
      return { attemptId, overallScore: scored.overallScore };
    }

    case 'career.select': {
      const student = requireStudent(actor);
      const career = one('careerRoles', { id: payload.careerId });
      if (!career) throw new HttpError('Career role not found.', 404);
      const rows = selectRows('careerPreferences', { where: { studentId: student.studentId } });
      for (const row of rows) updateRow('careerPreferences', String(row.id), { isCurrent: false });
      const existing = findOne('careerPreferences', { studentId: student.studentId, careerId: career.id });
      if (existing) updateRow('careerPreferences', String(existing.id), { isCurrent: true, selectedAt: now() });
      else
        insertRow('careerPreferences', {
          id: newId('cp'),
          studentId: student.studentId,
          careerId: career.id,
          selectedAt: now(),
          isCurrent: true,
        });
      audit(actor, 'Selected preferred career', 'careerPreferences', career.id, career.title);
      return { careerId: career.id };
    }

    case 'career.validate': {
      const student = requireStudent(actor);
      const careerId = String(payload.careerId);
      const { validation } = buildValidation(student.studentId, careerId);
      const id = newId('cval');
      insertRow('careerValidationResults', {
        id,
        studentId: student.studentId,
        careerId,
        score: validation.score,
        classification: validation.classification,
        breakdown: validation.breakdown,
        factors: validation.factors,
        createdAt: now(),
        algorithmVersion: validation.algorithmVersion,
      });
      recomputeMatches(student.studentId);
      // Replace rather than accumulate: remove previous gap rows for this career.
      db.prepare(`DELETE FROM "skill_gaps" WHERE "studentId" = ? AND "careerId" = ?`).run(student.studentId, careerId);
      for (const gap of validation.gaps.gaps) {
        insertRow('skillGaps', {
          id: newId('sg'),
          studentId: student.studentId,
          careerId,
          domainId: gap.domainId,
          currentLevel: gap.currentLevel,
          requiredLevel: gap.requiredLevel,
          gap: gap.gap,
          priority: gap.priority,
          createdAt: now(),
        });
      }
      audit(actor, 'Validated career choice', 'careerValidationResults', id, `${validation.classification} (${validation.score}%).`);
      return { validationId: id, score: validation.score, classification: validation.classification };
    }

    case 'development.generate': {
      const student = requireStudent(actor);
      const careerId = String(payload.careerId);
      const gaps = all('skillGaps').filter((gap) => gap.studentId === student.studentId && gap.careerId === careerId);
      let domainIds = [...new Set(gaps.filter((gap) => gap.gap > 0).map((gap) => gap.domainId))] as string[];
      if (domainIds.length === 0) {
        domainIds = all('studentCompetencies')
          .filter((entry) => entry.studentId === student.studentId)
          .sort((a, b) => a.computedLevel - b.computedLevel)
          .slice(0, 2)
          .map((entry) => entry.domainId);
      }
      if (domainIds.length === 0) throw new HttpError('Complete a competency assessment before generating a plan.', 409);
      for (const plan of selectRows('developmentPlans', { where: { studentId: student.studentId } })) {
        updateRow('developmentPlans', String(plan.id), { status: 'archived' });
      }
      const planId = newId('plan');
      const career = one('careerRoles', { id: careerId });
      insertRow('developmentPlans', {
        id: planId,
        studentId: student.studentId,
        careerId,
        title: `Development plan — ${career?.title ?? 'Career'}`,
        status: 'active',
        createdAt: now(),
      });
      const activities = buildActivityTemplates(all('competencyDomains'), planId, student.studentId, {
        domainIds,
        perDomain: 2,
        timestamp: now(),
      }).slice(0, 6);
      for (const activity of activities) {
        insertRow('developmentActivities', { ...activity });
        insertRow('developmentProgress', {
          id: newId('dp'),
          activityId: activity.id,
          studentId: student.studentId,
          status: 'pending',
          progressPct: 0,
          evidenceUrl: null,
          reflection: null,
          knowledgeCheckScore: null,
          updatedAt: now(),
        });
      }
      audit(actor, 'Generated development plan', 'developmentPlans', planId, `${activities.length} activities created.`);
      return { planId, activityCount: activities.length };
    }

    case 'development.update': {
      const student = requireStudent(actor);
      const activity = one('developmentActivities', { id: payload.activityId });
      if (!activity || activity.studentId !== student.studentId) throw new HttpError('Activity not found.', 404);
      const competency = one('studentCompetencies', { studentId: student.studentId, domainId: activity.domainId });
      const baselineLevel = competency?.computedLevel ?? 0;
      const evaluation = evaluateActivityCompletion({
        activity,
        knowledgeCheckAnswers: payload.knowledgeCheckAnswers,
        evidenceUrl: payload.evidenceUrl ?? null,
        reflection: payload.reflection ?? null,
        baselineLevel,
        postAssessmentLevel: payload.postAssessmentLevel ?? null,
      });
      updateRow('developmentActivities', activity.id, {
        status: evaluation.status,
        progressPct: evaluation.progressPct,
        knowledgeCheckScore: evaluation.knowledgeCheckScore,
        evidenceUrl: payload.evidenceUrl ?? activity.evidenceUrl,
        reflection: payload.reflection ?? activity.reflection,
        startedAt: activity.startedAt ?? now(),
        completedAt: evaluation.status === 'completed' ? activity.completedAt ?? now() : activity.completedAt,
      });
      insertRow('developmentProgress', {
        id: newId('dp'),
        activityId: activity.id,
        studentId: student.studentId,
        status: evaluation.status,
        progressPct: evaluation.progressPct,
        evidenceUrl: payload.evidenceUrl ?? activity.evidenceUrl ?? null,
        reflection: payload.reflection ?? activity.reflection ?? null,
        knowledgeCheckScore: evaluation.knowledgeCheckScore,
        updatedAt: now(),
      });
      if (evaluation.improvementDemonstrated) {
        insertRow('postAssessmentResults', {
          id: newId('par'),
          studentId: student.studentId,
          activityId: activity.id,
          domainId: activity.domainId,
          baselineLevel,
          newLevel: evaluation.creditedLevel,
          evidence: `Activity evidence: ${activity.title}`,
          createdAt: now(),
        });
        insertRow('competencyEvidence', {
          id: newId('cev'),
          studentId: student.studentId,
          domainId: activity.domainId,
          source: 'assessment',
          refId: activity.id,
          label: `Development activity evidence: ${activity.title}`,
          verified: false,
          createdAt: now(),
        });
        recomputeCompetencies(student.studentId);
      }
      audit(actor, 'Updated development activity', 'developmentActivities', activity.id, evaluation.status);
      return {
        activityId: activity.id,
        status: evaluation.status,
        improvementDemonstrated: evaluation.improvementDemonstrated,
        knowledgeCheckScore: evaluation.knowledgeCheckScore,
        notes: evaluation.notes,
      };
    }

    case 'competency.verify': {
      requireAdmin(actor);
      const studentId = String(payload.studentId);
      const domainId = String(payload.domainId);
      const level = Math.max(0, Math.min(4, Number(payload.level))) as 0 | 1 | 2 | 3 | 4;
      if (!one('studentProfiles', { id: studentId })) throw new HttpError('Student not found.', 404);
      let competency = findOne('studentCompetencies', { studentId, domainId });
      if (!competency) {
        competency = insertRow('studentCompetencies', {
          id: newId('sc'),
          studentId,
          domainId,
          selfLevel: 0,
          assessmentLevel: 0,
          projectLevel: 0,
          certificationLevel: 0,
          verifiedLevel: level,
          computedLevel: level,
          updatedAt: now(),
        });
      } else {
        updateRow('studentCompetencies', String(competency.id), { verifiedLevel: level, updatedAt: now() });
      }
      insertRow('competencyEvidence', {
        id: newId('cev'),
        studentId,
        domainId,
        source: 'admin',
        refId: null,
        label: String(payload.note ?? 'Administrator verification'),
        verified: true,
        createdAt: now(),
      });
      recomputeCompetencies(studentId);
      audit(actor, 'Verified competency evidence', 'studentCompetencies', String(competency.id), `Level ${level} recorded.`);
      return { competencyId: competency.id, level };
    }

    case 'certification.review': {
      requireAdmin(actor);
      const certification = one('certifications', { id: payload.certificationId });
      if (!certification) throw new HttpError('Certification not found.', 404);
      const decision = payload.decision === 'rejected' ? 'rejected' : 'verified';
      updateRow('certifications', certification.id, {
        status: decision,
        reviewedBy: actor.id,
        reviewedAt: now(),
        reviewNotes: String(payload.notes ?? ''),
      });
      if (decision === 'verified') {
        for (const domainId of certification.domainIds ?? []) {
          insertRow('competencyEvidence', {
            id: newId('cev'),
            studentId: certification.studentId,
            domainId,
            source: 'certification',
            refId: certification.id,
            label: `Verified certification: ${certification.name}`,
            verified: true,
            createdAt: now(),
          });
        }
      }
      recomputeCompetencies(certification.studentId);
      audit(actor, `Certification ${decision}`, 'certifications', certification.id, certification.name);
      return { certificationId: certification.id, status: decision };
    }

    case 'grade.review': {
      requireAdmin(actor);
      const grade = one('grades', { id: payload.gradeId });
      if (!grade) throw new HttpError('Grade record not found.', 404);
      const decision = payload.decision === 'rejected' ? 'rejected' : 'verified';
      updateRow('grades', grade.id, {
        status: decision,
        verifiedBy: actor.id,
        verifiedAt: now(),
        notes: String(payload.notes ?? grade.notes ?? ''),
      });
      audit(actor, `Grade ${decision}`, 'grades', grade.id, String(payload.notes ?? ''));
      return { gradeId: grade.id, status: decision };
    }

    case 'account.status': {
      requireAdmin(actor);
      const userId = String(payload.userId);
      if (userId === actor.id) throw new HttpError('You cannot change the status of your own account.', 422);
      const user = rowById('users', userId);
      if (!user) throw new HttpError('Account not found.', 404);
      const status = payload.status === 'suspended' ? 'suspended' : 'active';
      if (status === 'suspended' && user.role === 'admin') {
        const activeAdmins = all('users').filter((entry) => entry.role === 'admin' && entry.status === 'active');
        if (activeAdmins.length <= 1) throw new HttpError('At least one active administrator must remain.', 409);
      }
      updateRow('users', userId, { status });
      if (status === 'suspended') {
        db.prepare(`DELETE FROM "sessions" WHERE "userId" = ?`).run(userId);
      }
      audit(actor, 'Updated account status', 'users', userId, `Status set to ${status}.`);
      return { userId, status };
    }

    case 'questionnaire.transition': {
      requireAdmin(actor);
      const questionnaire = one('questionnaires', { id: payload.questionnaireId });
      if (!questionnaire) throw new HttpError('Questionnaire not found.', 404);
      if (questionnaire.status === 'published' && payload.status !== 'archived') {
        throw new HttpError('A published questionnaire must be archived before returning to review.', 409);
      }
      const allowed = ['draft', 'technical_review', 'validation_review', 'approved', 'archived'];
      if (!allowed.includes(payload.status)) throw new HttpError('Unknown questionnaire status.', 422);
      updateRow('questionnaires', questionnaire.id, { status: payload.status, updatedAt: now() });
      audit(actor, 'Moved questionnaire', 'questionnaires', questionnaire.id, `Status: ${payload.status}. ${payload.notes ?? ''}`);
      return { questionnaireId: questionnaire.id, status: payload.status };
    }

    case 'questionnaire.publish': {
      requireAdmin(actor);
      const questionnaire = one('questionnaires', { id: payload.questionnaireId });
      if (!questionnaire) throw new HttpError('Questionnaire not found.', 404);
      if (questionnaire.status !== 'approved') throw new HttpError('Only an approved questionnaire can be published.', 409);
      const questions = hydrateQuestions(selectRows('questions', { where: { questionnaireId: questionnaire.id }, orderBy: 'order' }));
      if (questions.length === 0) throw new HttpError('Add at least one question before publishing.', 422);
      const nextVersion = Number(questionnaire.currentVersion ?? 0) + 1;
      const previouslyPublished = selectRows('questionnaireVersions', {
        where: { questionnaireId: questionnaire.id, status: 'published' },
      });
      for (const version of previouslyPublished) {
        updateRow('questionnaireVersions', String(version.id), { status: 'archived', archivedAt: now() });
      }
      const versionId = newId('qnv');
      insertRow('questionnaireVersions', {
        id: versionId,
        questionnaireId: questionnaire.id,
        version: nextVersion,
        status: 'published',
        changeNote: String(payload.changeNote ?? 'Published from the questionnaire builder.'),
        content: {
          questionnaireId: questionnaire.id,
          title: questionnaire.title,
          description: questionnaire.description,
          version: nextVersion,
          frozenAt: now(),
          questions: questions.map((question) => decodeRow('questions', question)),
        },
        validatedBy: actor.id,
        validationNotes: 'Snapshot frozen at publication.',
        createdAt: now(),
        publishedAt: now(),
        archivedAt: null,
      });
      updateRow('questionnaires', questionnaire.id, {
        currentVersion: nextVersion,
        status: 'published',
        updatedAt: now(),
      });
      audit(actor, 'Published questionnaire', 'questionnaireVersions', versionId, `Version ${nextVersion}.`);
      return { versionId, version: nextVersion };
    }

    case 'support.respond': {
      const request = one('supportRequests', { id: payload.requestId });
      if (!request) throw new HttpError('Support request not found.', 404);
      if (actor.role === 'student' && request.studentId !== actor.studentId) {
        throw new HttpError('You can only reply to your own requests.', 403);
      }
      insertRow('supportResponses', {
        id: newId('sres'),
        requestId: request.id,
        authorId: actor.id,
        authorRole: actor.role,
        message: String(payload.message ?? ''),
        createdAt: now(),
      });
      const status =
        payload.status ?? (actor.role === 'admin' && request.status === 'open' ? 'in_progress' : request.status);
      updateRow('supportRequests', request.id, { status, updatedAt: now() });
      audit(actor, 'Replied to support request', 'supportRequests', request.id, request.subject);
      return { requestId: request.id, status };
    }

    case 'portfolio.share': {
      const student = requireStudent(actor);
      const existing = one('portfolioSettings', { studentId: student.studentId });
      const isPublic = Boolean(payload.isPublic);
      if (!existing) {
        insertRow('portfolioSettings', {
          id: newId('ps'),
          studentId: student.studentId,
          headline: '',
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
          isPublic,
          slug: String(payload.slug ?? student.studentId),
          updatedAt: now(),
        });
      } else {
        updateRow('portfolioSettings', existing.id, {
          isPublic,
          slug: String(payload.slug ?? existing.slug),
          updatedAt: now(),
        });
      }
      const settings = one('portfolioSettings', { studentId: student.studentId });
      audit(actor, isPublic ? 'Enabled public portfolio' : 'Disabled public portfolio', 'portfolioSettings', settings.id, settings.slug);
      return { settings, supported: true, message: isPublic ? 'Your portfolio is publicly readable at the shared link.' : 'Public access disabled.' };
    }

    case 'profile.save': {
      const student = requireStudent(actor);
      const profile = one('studentProfiles', { id: student.studentId });
      if (!profile) throw new HttpError('Profile not found.', 404);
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
        'careerObjective',
        'careerInterests',
        'technicalSkills',
        'technicalInterests',
        'softSkills',
        'strengths',
        'photoUrl',
      ];
      const patch: Record<string, unknown> = {};
      for (const key of allowed) if (key in (payload.patch ?? {})) patch[key] = payload.patch[key];
      if (patch.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(patch.contactEmail))) {
        throw new HttpError('Contact email is invalid.', 422);
      }
      if ('userType' in patch) {
        const classificationError = validateClassification({
          userType: patch.userType,
          graduationYear: patch.graduationYear ?? profile.graduationYear,
          employmentStatus: patch.employmentStatus ?? profile.employmentStatus,
        });
        if (classificationError) throw new HttpError(classificationError, 422);
        patch.yearLevel = 4;
      }
      patch.updatedAt = now();
      updateRow('studentProfiles', profile.id, patch);
      const updated = one('studentProfiles', { id: profile.id });
      updateRow('users', actor.id, { name: `${updated.firstName} ${updated.lastName}`.trim() });
      audit(actor, 'Updated student profile', 'studentProfiles', profile.id, 'Profile details saved.');
      return {
        ...actor,
        name: `${updated.firstName} ${updated.lastName}`.trim(),
        studentId: profile.id,
      };
    }

    case 'student.register':
      throw new HttpError('Use the registration endpoint to create an account.', 400);

    case 'demo.signin':
      throw new HttpError('Demo sign-in is handled by the authentication endpoint.', 400);

    default:
      throw new HttpError(`Unknown action: ${name}`, 404);
  }
}
