import type { CompetencyDomain, DomainScore, Question, Questionnaire, UserType } from '../types';
import { levelFromPercentage } from '../algorithms/competency';

/**
 * PROFUMES Graduate Professional Readiness Assessment.
 *
 * This is a distinct instrument from the fourth-year competency diagnostic:
 * it scores fifteen professional dimensions and asks where each capability was
 * demonstrated (coursework, academic project, independent/internship work, or
 * professional employment). No employment history is required to score well —
 * academic and independent evidence count on every dimension.
 *
 * Scoring formula (identical engine to the diagnostic, see algorithms/competency):
 *   dimension % = Σ(normalised answer × weight) ÷ Σ(weight) × 100
 *   overall %   = Σ(normalised answer × weight) ÷ Σ(weight) × 100
 * A dimension mapped to a core IT domain contributes that percentage as
 * competency evidence for the core domain; unmapped professional dimensions are
 * reported but do not change the ten-domain IT profile.
 */

const PROVENANCE = [
  ['No experience yet', 0],
  ['Studied it in coursework only', 1],
  ['Applied it in an academic project', 2],
  ['Applied it in an independent project, internship or freelance work', 3],
  ['Applied it in professional employment and can justify trade-offs', 4],
] as const;

const PRACTICE = [
  ['Never', 0],
  ['Occasionally, with supervision', 1],
  ['Independently on coursework or academic projects', 2],
  ['Independently in an internship, freelance or personal project', 3],
  ['Routinely in professional work, including under pressure', 4],
] as const;

const READINESS = [
  ['Not yet — I am still exploring', 0],
  ['I am aware of the options but have not chosen', 1],
  ['I have shortlisted directions', 2],
  ['I have a clear target supported by projects or credentials', 3],
  ['I have a confirmed target with professional evidence and a plan', 4],
] as const;

interface GraduateDimension {
  code: string;
  name: string;
  description: string;
  color: string;
  coreDomainId: string | null;
  prompt: string;
  hint: string;
  options: readonly (readonly [string, number])[];
  weight: number;
}

const DIMENSIONS: GraduateDimension[] = [
  {
    code: 'GTECH',
    name: 'Technical Proficiency',
    description: 'Depth in at least one technical specialisation, demonstrated beyond coursework.',
    color: '#0c91f0',
    coreDomainId: 'dom_se',
    prompt: 'How deeply have you applied a primary technical specialisation (for example programming, data, infrastructure or security)?',
    hint: 'Choose the highest level of evidence you can point to, not the level you aspire to.',
    options: PROVENANCE,
    weight: 1.5,
  },
  {
    code: 'GAPPLIED',
    name: 'Applied IT Knowledge',
    description: 'Translating IT concepts into working systems and explaining the reasoning.',
    color: '#4878b5',
    coreDomainId: 'dom_sys',
    prompt: 'How have you applied IT concepts to make a real system or service work?',
    hint: 'Implementation evidence counts even when it came from a capstone or personal project.',
    options: PROVENANCE,
    weight: 1.3,
  },
  {
    code: 'GPROBLEM',
    name: 'Practical Problem-Solving',
    description: 'Diagnosing unfamiliar faults systematically rather than by trial and error.',
    color: '#5d9c6b',
    coreDomainId: 'dom_sup',
    prompt: 'How do you approach a technical problem you have never seen before?',
    hint: 'Think about isolating causes, checking evidence and documenting what you tried.',
    options: PRACTICE,
    weight: 1.4,
  },
  {
    code: 'GDEV',
    name: 'Software Development Practices',
    description: 'Version control, testing, review and maintainable delivery habits.',
    color: '#1fae9b',
    coreDomainId: 'dom_web',
    prompt: 'How consistently do you use development practices such as version control, tests and code review?',
    hint: 'A solo project with branches and tests is valid evidence.',
    options: PRACTICE,
    weight: 1.3,
  },
  {
    code: 'GDATA',
    name: 'Database & Data Management',
    description: 'Modelling, querying, protecting and explaining data.',
    color: '#8b6ad4',
    coreDomainId: 'dom_db',
    prompt: 'How have you designed or worked with a database beyond course exercises?',
    hint: 'Include schema design, queries, migrations, backups or access control.',
    options: PROVENANCE,
    weight: 1.2,
  },
  {
    code: 'GNET',
    name: 'Networking & Infrastructure',
    description: 'Addressing, services, deployment environments and connectivity diagnosis.',
    color: '#6a97cd',
    coreDomainId: 'dom_net',
    prompt: 'How much of a real network or infrastructure environment have you configured or diagnosed?',
    hint: 'Labs and home networks count as applied evidence.',
    options: PROVENANCE,
    weight: 1.1,
  },
  {
    code: 'GSEC',
    name: 'Cybersecurity Practices',
    description: 'Applying security controls, assessing risk and handling incidents.',
    color: '#e05a6d',
    coreDomainId: 'dom_sec',
    prompt: 'How have you applied security practices in systems you built or maintained?',
    hint: 'Input validation, authentication, permissions and dependency checks all count.',
    options: PROVENANCE,
    weight: 1.2,
  },
  {
    code: 'GIMPL',
    name: 'Systems Implementation',
    description: 'Taking a system from requirements to a deployed, operated state.',
    color: '#2bb3c0',
    coreDomainId: 'dom_cloud',
    prompt: 'How far have you taken a system through implementation to deployment or operation?',
    hint: 'Deploying to a hosting platform, configuring services and handling failures are implementation evidence.',
    options: PROVENANCE,
    weight: 1.2,
  },
  {
    code: 'GDOC',
    name: 'Technical Documentation',
    description: 'Recording decisions, procedures and reproduction steps so others can follow them.',
    color: '#e39a3b',
    coreDomainId: 'dom_sup',
    prompt: 'How consistently do you document technical work so another person could reproduce it?',
    hint: 'README files, diagrams, runbooks and ticket notes all count.',
    options: PRACTICE,
    weight: 1,
  },
  {
    code: 'GCOMM',
    name: 'Communication & Teamwork',
    description: 'Explaining technical work to different audiences and collaborating on delivery.',
    color: '#c96a9b',
    coreDomainId: 'dom_ux',
    prompt: 'How have you communicated technical work to people with different levels of technical knowledge?',
    hint: 'Presentations, defences, client conversations, mentoring and written reports count.',
    options: PRACTICE,
    weight: 1,
  },
  {
    code: 'GADAPT',
    name: 'Professional Adaptability',
    description: 'Learning new tools and adjusting when requirements or priorities change.',
    color: '#8b6ad4',
    coreDomainId: null,
    prompt: 'How have you adapted to a significant change in tools, requirements or priorities?',
    hint: 'Changing scope mid-project or learning an unfamiliar stack both count.',
    options: PRACTICE,
    weight: 1,
  },
  {
    code: 'GREADY',
    name: 'Work Readiness',
    description: 'Reliability, professional habits and preparedness for a workplace.',
    color: '#5d9c6b',
    coreDomainId: null,
    prompt: 'How prepared are you for the expectations of an IT workplace (deadlines, handover, professional conduct)?',
    hint: 'Internships, part-time work, organisation roles and capstone delivery are evidence.',
    options: PRACTICE,
    weight: 1.1,
  },
  {
    code: 'GPROJ',
    name: 'Project Experience',
    description: 'Completing substantial work with a stated problem, scope and outcome.',
    color: '#e39a3b',
    coreDomainId: null,
    prompt: 'What is the strongest project evidence you can present?',
    hint: 'Quality matters more than quantity: one finished, documented project is strong evidence.',
    options: [
      ['No completed project yet', 0],
      ['A short coursework exercise', 1],
      ['A completed academic project', 2],
      ['A completed independent or internship project with documented outcomes', 3],
      ['A delivered project used by real people, with outcomes I can explain', 4],
    ] as const,
    weight: 1.2,
  },
  {
    code: 'GCERT',
    name: 'Professional Certifications',
    description: 'External validation of specific technical capability.',
    color: '#0c91f0',
    coreDomainId: null,
    prompt: 'What certification evidence do you hold?',
    hint: 'Certificates recorded in PROFUMES stay unverified until an administrator checks them.',
    options: [
      ['None yet', 0],
      ['I am preparing for one', 1],
      ['One completed certificate', 2],
      ['Two or more completed certificates', 3],
      ['Verified certification aligned to my target role', 4],
    ] as const,
    weight: 1,
  },
  {
    code: 'GSPEC',
    name: 'Career Specialisation',
    description: 'A defined professional direction supported by evidence and a plan.',
    color: '#c96a9b',
    coreDomainId: null,
    prompt: 'How defined is your IT career specialisation today?',
    hint: 'Having no employment yet does not prevent a defined, evidence-backed direction.',
    options: READINESS,
    weight: 1.2,
  },
];

export const GRADUATE_DOMAINS: CompetencyDomain[] = DIMENSIONS.map((dimension) => ({
  id: `dom_grad_${dimension.code.toLowerCase()}`,
  code: `GRAD_${dimension.code}`,
  name: dimension.name,
  description: dimension.description,
  color: dimension.color,
  coreDomainId: dimension.coreDomainId,
}));

export const GRADUATE_QUESTIONNAIRE_ID = 'qn_grad_professional';

export const GRADUATE_QUESTIONNAIRE: Omit<Questionnaire, 'createdBy' | 'createdAt' | 'updatedAt'> & { audience: UserType } = {
  id: GRADUATE_QUESTIONNAIRE_ID,
  title: 'PROFUMES Graduate Professional Readiness Assessment',
  description:
    'Fifteen professional dimensions covering technical proficiency, applied practice, documentation, communication and career direction. Each answer records where the capability was demonstrated, so academic, independent and professional evidence are distinguished.',
  audience: 'graduate',
  status: 'published',
  currentVersion: 1,
};

export function buildGraduateQuestions(): Question[] {
  return DIMENSIONS.map((dimension, index) => {
    const questionId = `${GRADUATE_QUESTIONNAIRE_ID}_q${index + 1}`;
    return {
      id: questionId,
      questionnaireId: GRADUATE_QUESTIONNAIRE_ID,
      domainId: `dom_grad_${dimension.code.toLowerCase()}`,
      skillId: null,
      type: 'single',
      prompt: dimension.prompt,
      hint: dimension.hint,
      weight: dimension.weight,
      maxSelections: 1,
      enabled: true,
      order: index + 1,
      options: dimension.options.map(([label, score], optionIndex) => ({
        id: `${questionId}_o${optionIndex + 1}`,
        questionId,
        label,
        score,
        order: optionIndex + 1,
      })),
    };
  });
}

/**
 * Scores to use when aggregating competency evidence. Core IT domains mapped
 * from graduate dimensions are added as additional DomainScore entries so the
 * ten-domain profile and career matching keep working for graduates.
 */
export function withCoreMappedScores(
  domainScores: DomainScore[],
  domains: CompetencyDomain[],
): DomainScore[] {
  const mapped = mapGraduateScoresToCore(domainScores, domains);
  if (mapped.length === 0) return domainScores;
  // The scored result contains an empty row for every unscored core domain. Those
  // rows must be replaced, not appended next to, or the aggregator would read the
  // first (zero) entry for the domain.
  const mappedIds = new Set(mapped.map((entry) => entry.domainId));
  const base = domainScores.filter(
    (score) => score.questionsTotal > 0 || !mappedIds.has(score.domainId),
  );
  const extras: DomainScore[] = mapped
    .filter((entry) => !base.some((score) => score.domainId === entry.domainId && score.questionsTotal > 0))
    .map((entry) => {
      const domain = domains.find((candidate) => candidate.id === entry.domainId);
      return {
        domainId: entry.domainId,
        domainName: domain?.name ?? entry.domainId,
        awarded: entry.percentage,
        possible: 100,
        percentage: entry.percentage,
        level: entry.level as DomainScore['level'],
        questionsAnswered: 1,
        questionsTotal: 1,
      };
    });
  return [...base, ...extras];
}

export interface CoreEvidence {
  domainId: string;
  percentage: number;
  level: number;
  dimensions: string[];
}

/**
 * Map scored graduate dimensions onto core IT domains.
 * Dimensions sharing a core domain are averaged (equal weight per dimension),
 * then rounded to two decimals so the result is reproducible.
 */
export function mapGraduateScoresToCore(
  domainScores: DomainScore[],
  domains: CompetencyDomain[] = GRADUATE_DOMAINS,
): CoreEvidence[] {
  const grouped = new Map<string, { total: number; count: number; dimensions: string[] }>();
  for (const score of domainScores) {
    if (score.questionsTotal === 0) continue;
    const domain = domains.find((entry) => entry.id === score.domainId);
    const core = domain?.coreDomainId;
    if (!core) continue;
    const entry = grouped.get(core) ?? { total: 0, count: 0, dimensions: [] };
    entry.total += score.percentage;
    entry.count += 1;
    entry.dimensions.push(domain.name);
    grouped.set(core, entry);
  }
  return [...grouped.entries()]
    .map(([domainId, entry]) => {
      const percentage = Math.round((entry.total / entry.count) * 100) / 100;
      return { domainId, percentage, level: levelFromPercentage(percentage), dimensions: entry.dimensions };
    })
    .sort((a, b) => b.percentage - a.percentage);
}
