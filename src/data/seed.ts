import type {
  AcademicYear,
  AnswerOption,
  AssessmentAttempt,
  CareerMatch,
  CareerPreference,
  CareerRequirement,
  CareerValidationResult,
  Certification,
  CompetencyEvidence,
  DevelopmentActivity,
  DevelopmentProgress,
  Grade,
  Project,
  Question,
  QuestionnaireVersion,
  Semester,
  SkillGap,
  StudentCompetency,
  StudentProfile,
  Subject,
  SupportRequest,
  SupportResponse,
  SystemSetting,
  User,
} from '../types';
import { COMPETENCY_DOMAINS, COMPETENCY_SKILLS } from './competencyCatalog';
import { CAREER_REQUIREMENTS, CAREER_ROLES } from './careers';
import { DEFAULT_QUESTIONNAIRE, buildQuestionnaireQuestions } from './questionTemplates';
import {
  GRADUATE_DOMAINS,
  GRADUATE_QUESTIONNAIRE,
  GRADUATE_QUESTIONNAIRE_ID,
  buildGraduateQuestions,
} from './graduateAssessment';
import { buildActivityTemplates } from './activityTemplates';
import { computeAcademicPerformance } from '../algorithms/academic';
import { evaluateCompetencies, scoreAssessment } from '../algorithms/competency';
import { matchCareer } from '../algorithms/careerMatch';
import { validateCareer } from '../algorithms/careerValidation';
import { DEFAULT_VALIDATION_WEIGHTS } from '../shared/constants';
import type { SkillFolioDatabase } from '../services/resources';
import { emptyDatabase } from '../services/resources';

/**
 * Demo seed. Every record below is clearly demo data: the application labels
 * seeded accounts as demo accounts and never presents statistics as real analytics.
 * The seed is shared by static mode and server mode so both behave identically.
 */

export const DEMO_ACCOUNTS = {
  student: { email: 'alex.reyes@student.profumes.demo', password: 'Student123!' },
  studentTwo: { email: 'maya.cruz@student.profumes.demo', password: 'Student123!' },
  admin: { email: 'admin@profumes.demo', password: 'Admin123!' },
};

const daysAgo = (days: number): string => new Date(Date.now() - days * 86400000).toISOString();
const isoDate = (days: number): string => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

const ACADEMIC_YEARS: AcademicYear[] = [
  { id: 'ay_2425', name: 'AY 2024–2025', startDate: '2024-08-05', endDate: '2025-05-30', isCurrent: false },
  { id: 'ay_2526', name: 'AY 2025–2026', startDate: '2025-08-04', endDate: '2026-05-29', isCurrent: false },
  { id: 'ay_2627', name: 'AY 2026–2027', startDate: '2026-08-03', endDate: '2027-05-28', isCurrent: true },
];

const SEMESTERS: Semester[] = [
  { id: 'sem_2425_1', academicYearId: 'ay_2425', label: 'First Semester', term: 1, isCurrent: false },
  { id: 'sem_2425_2', academicYearId: 'ay_2425', label: 'Second Semester', term: 2, isCurrent: false },
  { id: 'sem_2526_1', academicYearId: 'ay_2526', label: 'First Semester', term: 1, isCurrent: false },
  { id: 'sem_2526_2', academicYearId: 'ay_2526', label: 'Second Semester', term: 2, isCurrent: false },
  { id: 'sem_2627_1', academicYearId: 'ay_2627', label: 'First Semester', term: 1, isCurrent: true },
];

const SUBJECTS: Subject[] = [
  { id: 'sub_it101', code: 'IT 101', title: 'Introduction to Computing', units: 3, yearLevel: 1, createdAt: daysAgo(700) },
  { id: 'sub_it102', code: 'IT 102', title: 'Programming Fundamentals', units: 3, yearLevel: 1, createdAt: daysAgo(700) },
  { id: 'sub_ge101', code: 'GE 101', title: 'Mathematics in the Modern World', units: 3, yearLevel: 1, createdAt: daysAgo(700) },
  { id: 'sub_it201', code: 'IT 201', title: 'Data Structures and Algorithms', units: 3, yearLevel: 2, createdAt: daysAgo(560) },
  { id: 'sub_it202', code: 'IT 202', title: 'Object-Oriented Programming', units: 3, yearLevel: 2, createdAt: daysAgo(560) },
  { id: 'sub_it203', code: 'IT 203', title: 'Discrete Mathematics', units: 3, yearLevel: 2, createdAt: daysAgo(560) },
  { id: 'sub_it301', code: 'IT 301', title: 'Database Management Systems', units: 3, yearLevel: 3, createdAt: daysAgo(400) },
  { id: 'sub_it302', code: 'IT 302', title: 'Web Systems and Technologies', units: 3, yearLevel: 3, createdAt: daysAgo(400) },
  { id: 'sub_it303', code: 'IT 303', title: 'Networking 1', units: 3, yearLevel: 3, createdAt: daysAgo(400) },
  { id: 'sub_it304', code: 'IT 304', title: 'Human–Computer Interaction', units: 3, yearLevel: 3, createdAt: daysAgo(300) },
  { id: 'sub_it305', code: 'IT 305', title: 'Systems Administration', units: 3, yearLevel: 3, createdAt: daysAgo(300) },
  { id: 'sub_it401', code: 'IT 401', title: 'Software Engineering', units: 3, yearLevel: 4, createdAt: daysAgo(150) },
  { id: 'sub_it402', code: 'IT 402', title: 'Information Assurance and Security', units: 3, yearLevel: 4, createdAt: daysAgo(150) },
  { id: 'sub_it403', code: 'IT 403', title: 'Cloud Computing', units: 3, yearLevel: 4, createdAt: daysAgo(150) },
  { id: 'sub_it404', code: 'IT 404', title: 'Data Analytics and Visualisation', units: 3, yearLevel: 4, createdAt: daysAgo(150) },
  { id: 'sub_it405', code: 'IT 405', title: 'Capstone Project 1', units: 3, yearLevel: 4, createdAt: daysAgo(150) },
];

const STUDENTS: StudentProfile[] = [
  {
    id: 'stu_alex',
    userId: 'usr_alex',
    firstName: 'Alex',
    lastName: 'Reyes',
    photoUrl: null,
    contactEmail: 'alex.reyes@student.profumes.demo',
    phone: '+63 917 000 1122',
    address: 'Quezon City, Philippines',
    institution: 'Northbridge Institute of Technology',
    course: 'BS Information Technology',
    yearLevel: 4,
    userType: 'fourth_year',
    graduationYear: null,
    employmentStatus: null,
    academicHistory:
      'Consistent honor-list student since first year. Completed the institute’s web development track and served as lead developer for two student organization projects.',
    professionalSummary:
      'Fourth-year IT student focused on front-end engineering and full-stack delivery. I build accessible interfaces with React and TypeScript, document my decisions, and enjoy turning ambiguous requirements into working software.',
    careerInterests: ['Full-Stack Developer', 'Frontend Developer', 'UI/UX Designer'],
    technicalSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'SQL', 'Git', 'Figma'],
    softSkills: ['Written communication', 'Team facilitation', 'Mentoring juniors'],
    updatedAt: daysAgo(3),
  },
  {
    id: 'stu_maya',
    userId: 'usr_maya',
    firstName: 'Maya',
    lastName: 'Cruz',
    photoUrl: null,
    contactEmail: 'maya.cruz@student.profumes.demo',
    phone: null,
    address: 'Cebu City, Philippines',
    institution: 'Northbridge Institute of Technology',
    course: 'BS Information Systems',
    yearLevel: 4,
    userType: 'graduate',
    graduationYear: 2025,
    employmentStatus: 'seeking',
    academicHistory:
      'Completed the BS Information Systems programme in 2025. Capstone focused on a barangay records system built with Python and SQLite.',
    professionalSummary:
      'IT graduate moving toward data analysis. I have applied SQL and Python in academic and independent projects and am building a documented portfolio while looking for a first professional role.',
    careerInterests: ['Data Analyst', 'Business Analyst'],
    technicalSkills: ['Python', 'SQL', 'Excel'],
    softSkills: ['Curiosity', 'Note-taking'],
    updatedAt: daysAgo(9),
  },
];

const grade = (
  id: string,
  studentId: string,
  subjectId: string,
  year: string,
  semester: string,
  value: number | null,
  status: Grade['status'] = 'verified',
  notes?: string,
): Grade => ({
  id,
  studentId,
  subjectId,
  academicYearId: year,
  semesterId: semester,
  gradeValue: value,
  status,
  enteredBy: studentId === 'stu_alex' ? 'usr_admin' : 'usr_maya',
  verifiedBy: status === 'verified' ? 'usr_admin' : null,
  verifiedAt: status === 'verified' ? daysAgo(30) : null,
  notes: notes ?? null,
  createdAt: daysAgo(120),
});

const GRADES: Grade[] = [
  grade('grd_1', 'stu_alex', 'sub_it101', 'ay_2425', 'sem_2425_1', 92),
  grade('grd_2', 'stu_alex', 'sub_it102', 'ay_2425', 'sem_2425_1', 90),
  grade('grd_3', 'stu_alex', 'sub_ge101', 'ay_2425', 'sem_2425_1', 88),
  grade('grd_4', 'stu_alex', 'sub_it201', 'ay_2425', 'sem_2425_2', 89),
  grade('grd_5', 'stu_alex', 'sub_it202', 'ay_2425', 'sem_2425_2', 91),
  grade('grd_6', 'stu_alex', 'sub_it203', 'ay_2425', 'sem_2425_2', 86),
  grade('grd_7', 'stu_alex', 'sub_it301', 'ay_2526', 'sem_2526_1', 93),
  grade('grd_8', 'stu_alex', 'sub_it302', 'ay_2526', 'sem_2526_1', 94),
  grade('grd_9', 'stu_alex', 'sub_it303', 'ay_2526', 'sem_2526_1', 87),
  grade('grd_10', 'stu_alex', 'sub_it304', 'ay_2526', 'sem_2526_2', 92),
  grade('grd_11', 'stu_alex', 'sub_it305', 'ay_2526', 'sem_2526_2', 88),
  grade('grd_12', 'stu_alex', 'sub_it401', 'ay_2526', 'sem_2526_2', 90),
  grade('grd_13', 'stu_alex', 'sub_it403', 'ay_2627', 'sem_2627_1', 91, 'pending', 'Submitted by student; awaiting registrar verification.'),
  grade('grd_14', 'stu_alex', 'sub_it404', 'ay_2627', 'sem_2627_1', 89, 'pending'),
  grade('grd_15', 'stu_alex', 'sub_it405', 'ay_2627', 'sem_2627_1', null, 'pending', 'Incomplete — capstone defence scheduled.'),
  grade('grd_16', 'stu_maya', 'sub_it101', 'ay_2526', 'sem_2526_1', 85, 'pending'),
  grade('grd_17', 'stu_maya', 'sub_it102', 'ay_2526', 'sem_2526_1', 88, 'pending'),
];

const PROJECTS: Project[] = [
  {
    id: 'prj_campusconnect',
    studentId: 'stu_alex',
    title: 'CampusConnect — student organization portal',
    description:
      'A portal where 14 student organizations publish events and manage membership. Built as a group capstone prototype with role-based access for officers and advisers.',
    objectives: 'Replace three separate spreadsheets and a group chat announcement process with a single searchable portal.',
    category: 'group',
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'SQLite', 'Express'],
    skills: ['Component design', 'REST API design', 'Role-based authorisation', 'Responsive layout'],
    domainIds: ['dom_web', 'dom_ux', 'dom_db'],
    contribution:
      'I owned the front-end architecture, designed the component library, implemented authentication screens and wrote the accessibility checklist the team followed. I did not write the deployment scripts.',
    completionDate: isoDate(90),
    status: 'completed',
    screenshots: [],
    githubUrl: 'https://github.com/example/campusconnect',
    liveUrl: 'https://campusconnect.example.edu',
    createdAt: daysAgo(180),
  },
  {
    id: 'prj_portfolio',
    studentId: 'stu_alex',
    title: 'Accessible portfolio with case studies',
    description: 'A personal portfolio documenting three interface projects with before/after usability notes.',
    objectives: 'Practise writing case studies and meet WCAG AA contrast and keyboard requirements.',
    category: 'personal',
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Figma'],
    skills: ['Accessibility', 'Information architecture', 'Visual design'],
    domainIds: ['dom_web', 'dom_ux'],
    contribution: 'Sole author: research notes, wireframes, implementation and accessibility review.',
    completionDate: isoDate(45),
    status: 'completed',
    screenshots: [],
    githubUrl: 'https://github.com/example/portfolio',
    liveUrl: 'https://alex.example.dev',
    createdAt: daysAgo(100),
  },
  {
    id: 'prj_records_api',
    studentId: 'stu_alex',
    title: 'Records management API (in progress)',
    description: 'An academic project building a normalised records API with audit trails for a local barangay office.',
    objectives: 'Apply normalisation, transactions and integration tests to a realistic records workflow.',
    category: 'academic',
    technologies: ['Node.js', 'SQLite', 'Zod', 'Vitest'],
    skills: ['Schema design', 'API validation', 'Integration testing'],
    domainIds: ['dom_db', 'dom_se'],
    contribution: 'Backend implementation and test suite; teammate handles the front-end client.',
    completionDate: null,
    status: 'in_progress',
    screenshots: [],
    githubUrl: 'https://github.com/example/records-api',
    liveUrl: null,
    createdAt: daysAgo(30),
  },
];

const CERTIFICATIONS: Certification[] = [
  {
    id: 'cert_fcc_rwd',
    studentId: 'stu_alex',
    name: 'Responsive Web Design',
    issuer: 'freeCodeCamp',
    issueDate: isoDate(220),
    expirationDate: null,
    reference: 'FCC-RWD-884213',
    fileUrl: null,
    category: 'certification',
    domainIds: ['dom_web', 'dom_ux'],
    status: 'verified',
    reviewedBy: 'usr_admin',
    reviewNotes: 'Reference number checked against the public certification directory.',
    reviewedAt: daysAgo(200),
    createdAt: daysAgo(220),
  },
  {
    id: 'cert_html_css',
    studentId: 'stu_alex',
    name: 'IT Specialist — HTML and CSS',
    issuer: 'Certiport',
    issueDate: isoDate(160),
    expirationDate: isoDate(-570),
    reference: 'CP-HTMLCSS-2026-11452',
    fileUrl: null,
    category: 'certification',
    domainIds: ['dom_web'],
    status: 'verified',
    reviewedBy: 'usr_admin',
    reviewNotes: 'Certificate PDF inspected; expiry date recorded.',
    reviewedAt: daysAgo(150),
    createdAt: daysAgo(160),
  },
  {
    id: 'cert_gda',
    studentId: 'stu_alex',
    name: 'Google Data Analytics Certificate',
    issuer: 'Coursera / Google',
    issueDate: isoDate(20),
    expirationDate: null,
    reference: 'GDA-2026-99310',
    fileUrl: null,
    category: 'course',
    domainIds: ['dom_data'],
    status: 'pending',
    reviewedBy: null,
    reviewNotes: null,
    reviewedAt: null,
    createdAt: daysAgo(20),
  },
];

const ACHIEVEMENTS = [
  {
    id: 'ach_hackathon',
    studentId: 'stu_alex',
    title: '2nd Place — Northbridge Campus Hackathon 2026',
    organization: 'Northbridge Institute of Technology',
    date: isoDate(130),
    category: 'competition' as const,
    description: 'Team of four; built a campus lost-and-found prototype in 24 hours. I led the interface design.',
    fileUrl: null,
    link: null,
  },
  {
    id: 'ach_internship',
    studentId: 'stu_alex',
    title: 'Web Development Intern',
    organization: 'Northbridge IT Services Office',
    date: isoDate(220),
    category: 'internship' as const,
    description:
      'Maintained the student services portal during a 200-hour internship. Rebuilt two form pages in React, wrote the accessibility checklist the office still uses, and documented the deployment steps for the next intern.',
    fileUrl: null,
    link: null,
  },
  {
    id: 'ach_seminar',
    studentId: 'stu_alex',
    title: 'Cloud Fundamentals Seminar',
    organization: 'Department of Information Technology',
    date: isoDate(60),
    category: 'seminar' as const,
    description: 'Two-day seminar on cloud deployment models, cost awareness and shared responsibility. Completed the guided lab on static hosting.',
    fileUrl: null,
    link: null,
  },
  {
    id: 'ach_academic',
    studentId: 'stu_maya',
    title: "Dean's List — First Semester",
    organization: 'Northbridge Institute of Technology',
    date: isoDate(45),
    category: 'academic' as const,
    description: 'Recognised for a semester average above the college honours threshold while carrying a full unit load.',
    fileUrl: null,
    link: null,
  },
];

const questionDomainByCode = Object.fromEntries(COMPETENCY_DOMAINS.map((domain) => [domain.code, domain.id]));
const QUESTIONS: Question[] = buildQuestionnaireQuestions(DEFAULT_QUESTIONNAIRE.id, questionDomainByCode);
const ANSWER_OPTIONS: AnswerOption[] = QUESTIONS.flatMap((question) => question.options);

/** Chooses the option subset whose average best matches the requested level (0–4). */
function optionsForLevel(question: Question, targetLevel: number): string[] {
  const targetRatio = targetLevel / 4;
  const limit = question.type === 'multiple' ? Math.max(1, question.maxSelections) : 1;
  let best: { ids: string[]; delta: number } | null = null;
  const options = question.options;
  const maxOptionScore = Math.max(...options.map((option) => option.score), 1);

  for (let mask = 1; mask < 1 << options.length; mask += 1) {
    const chosen = options.filter((_, index) => mask & (1 << index));
    if (chosen.length > limit) continue;
    const ratio = chosen.reduce((total, option) => total + option.score, 0) / chosen.length / maxOptionScore;
    const delta = Math.abs(ratio - targetRatio);
    if (!best || delta < best.delta - 0.0001) {
      best = { ids: chosen.map((option) => option.id), delta };
    }
  }
  return best?.ids ?? [];
}

const ALEX_TARGET_LEVELS: Record<string, number> = {
  dom_se: 2,
  dom_web: 3,
  dom_ux: 3,
  dom_db: 3,
  dom_sys: 2,
  dom_net: 2,
  dom_sec: 2,
  dom_cloud: 1,
  dom_sup: 3,
  dom_data: 2,
};

const alexAnswers: Record<string, string[]> = {};
for (const question of QUESTIONS) {
  alexAnswers[question.id] = optionsForLevel(question, ALEX_TARGET_LEVELS[question.domainId] ?? 2);
}

const GRADUATE_QUESTIONS: Question[] = buildGraduateQuestions();
const GRADUATE_ANSWER_OPTIONS: AnswerOption[] = GRADUATE_QUESTIONS.flatMap((question) => question.options);

const MAYA_TARGET_LEVELS: Record<string, number> = {
  dom_grad_gtech: 2,
  dom_grad_gapplied: 2,
  dom_grad_gproblem: 2,
  dom_grad_gdev: 2,
  dom_grad_gdata: 3,
  dom_grad_gnet: 1,
  dom_grad_gsec: 2,
  dom_grad_gimpl: 2,
  dom_grad_gdoc: 3,
  dom_grad_gcomm: 2,
  dom_grad_gadapt: 3,
  dom_grad_gready: 2,
  dom_grad_gproj: 3,
  dom_grad_gcert: 2,
  dom_grad_gspec: 3,
};

const mayaAnswers: Record<string, string[]> = {};
for (const question of GRADUATE_QUESTIONS) {
  mayaAnswers[question.id] = optionsForLevel(question, MAYA_TARGET_LEVELS[question.domainId] ?? 2);
}

const mayaScored = scoreAssessment({
  questions: GRADUATE_QUESTIONS,
  answers: mayaAnswers,
  domains: [...COMPETENCY_DOMAINS, ...GRADUATE_DOMAINS],
  attemptId: 'att_maya_grad',
  assessmentType: 'pre',
});

const academic = computeAcademicPerformance(
  GRADES.filter((entry) => entry.studentId === 'stu_alex').map((entry) => {
    const subject = SUBJECTS.find((item) => item.id === entry.subjectId);
    const semester = SEMESTERS.find((item) => item.id === entry.semesterId);
    const year = ACADEMIC_YEARS.find((item) => item.id === entry.academicYearId);
    return {
      gradeId: entry.id,
      gradeValue: entry.gradeValue,
      status: entry.status,
      units: subject?.units ?? 0,
      semesterId: entry.semesterId,
      semesterLabel: semester?.label ?? 'Semester',
      academicYearName: year?.name ?? 'Academic Year',
      subjectCode: subject?.code ?? 'SUBJECT',
      subjectTitle: subject?.title ?? 'Subject',
    };
  }),
  { passingGrade: 75, minGrade: 0, maxGrade: 100, includeUnverified: false, includeIncomplete: false, weightedByUnits: true, bands: [] },
);

const scored = scoreAssessment({
  questions: QUESTIONS,
  answers: alexAnswers,
  domains: COMPETENCY_DOMAINS,
  attemptId: 'att_alex_pre',
  assessmentType: 'pre',
});

const alexProjects = PROJECTS.filter((project) => project.studentId === 'stu_alex' && project.status === 'completed');
const alexCerts = CERTIFICATIONS.filter((certification) => certification.studentId === 'stu_alex');

const derived = evaluateCompetencies({
  domains: COMPETENCY_DOMAINS,
  assessmentDomainScores: scored.domainScores,
  selfLevels: [
    { domainId: 'dom_web', level: 4 },
    { domainId: 'dom_cloud', level: 3 },
    { domainId: 'dom_se', level: 3 },
  ],
  projectDomainIds: alexProjects.flatMap((project) => project.domainIds),
  certificationDomainIds: alexCerts.flatMap((certification) =>
    certification.domainIds.map((domainId) => ({ domainId, verified: certification.status === 'verified' })),
  ),
  verifiedLevels: [{ domainId: 'dom_sup', level: 3 }],
  adminEvidenceDomainIds: [],
});

const now = new Date().toISOString();

const STUDENT_COMPETENCIES: StudentCompetency[] = derived.competencies.map((competency) => ({
  id: `sc_alex_${competency.domainId.replace('dom_', '')}`,
  studentId: 'stu_alex',
  domainId: competency.domainId,
  selfLevel: competency.selfLevel as StudentCompetency['selfLevel'],
  assessmentLevel: competency.assessmentLevel,
  projectLevel: competency.projectLevel,
  certificationLevel: competency.certificationLevel,
  verifiedLevel: competency.verifiedLevel,
  computedLevel: competency.computedLevel,
  updatedAt: daysAgo(2),
}));

const CAREER_REQUIREMENT_ROWS: CareerRequirement[] = CAREER_REQUIREMENTS.flatMap((requirement, index) => {
  const career = CAREER_ROLES.find((role) => role.code === requirement.careerCode);
  const domain = COMPETENCY_DOMAINS.find((item) => item.code === requirement.domainCode);
  if (!career || !domain) return [];
  return [
    {
      id: `creq_${index + 1}`,
      careerId: career.id,
      domainId: domain.id,
      weight: requirement.weight,
      minLevel: requirement.minLevel as CareerRequirement['minLevel'],
    },
  ];
});

const fullStack = CAREER_ROLES.find((role) => role.code === 'full-stack-developer')!;
const frontend = CAREER_ROLES.find((role) => role.code === 'frontend-developer')!;

const validation = validateCareer({
  studentId: 'stu_alex',
  career: fullStack,
  requirements: CAREER_REQUIREMENT_ROWS,
  competencies: STUDENT_COMPETENCIES,
  domains: COMPETENCY_DOMAINS,
  academic,
  projects: PROJECTS.filter((project) => project.studentId === 'stu_alex'),
  certifications: alexCerts,
  careerInterests: STUDENTS[0].careerInterests,
  weights: DEFAULT_VALIDATION_WEIGHTS,
});

const compareCareer = (career: (typeof CAREER_ROLES)[number], index: number): CareerMatch => {
  const result = matchCareer(career, CAREER_REQUIREMENT_ROWS, STUDENT_COMPETENCIES, COMPETENCY_DOMAINS);
  return {
    id: `cm_alex_${index + 1}`,
    studentId: 'stu_alex',
    careerId: career.id,
    score: result.score,
    classification: result.classification,
    createdAt: daysAgo(5),
    algorithmVersion: result.algorithmVersion,
  };
};

const CAREER_MATCHES: CareerMatch[] = CAREER_ROLES.map(compareCareer);

const CAREER_PREFERENCES: CareerPreference[] = [
  { id: 'cp_alex', studentId: 'stu_alex', careerId: fullStack.id, selectedAt: daysAgo(6), isCurrent: true },
];

const CAREER_VALIDATIONS: CareerValidationResult[] = [
  {
    id: 'cval_alex_1',
    studentId: 'stu_alex',
    careerId: fullStack.id,
    score: validation.score,
    classification: validation.classification,
    breakdown: validation.breakdown,
    factors: validation.factors,
    createdAt: daysAgo(5),
    algorithmVersion: validation.algorithmVersion,
  },
];

const SKILL_GAPS: SkillGap[] = validation.gaps.gaps.map((gap, index) => ({
  id: `sg_alex_${index + 1}`,
  studentId: 'stu_alex',
  careerId: fullStack.id,
  domainId: gap.domainId,
  currentLevel: gap.currentLevel,
  requiredLevel: gap.requiredLevel,
  gap: gap.gap,
  priority: gap.priority,
  createdAt: daysAgo(5),
}));

const PLAN_ID = 'plan_alex_fullstack';
const planDomainIds = [...new Set(validation.gaps.gaps.filter((gap) => !gap.met).map((gap) => gap.domainId))];
const ACTIVITIES: DevelopmentActivity[] = buildActivityTemplates(COMPETENCY_DOMAINS, PLAN_ID, 'stu_alex', {
  domainIds: planDomainIds.length ? planDomainIds : ['dom_se', 'dom_web'],
  perDomain: 2,
  timestamp: now,
});

if (ACTIVITIES[0]) {
  ACTIVITIES[0] = {
    ...ACTIVITIES[0],
    status: 'completed',
    progressPct: 100,
    evidenceUrl: 'https://github.com/example/se-fundamentals',
    reflection:
      'I rebuilt ten exercises and fixed two input-handling bugs. Writing the reflection made me notice I was repeating validation logic, so I extracted a helper.',
    knowledgeCheckScore: 100,
    startedAt: daysAgo(16),
    completedAt: daysAgo(9),
  };
}
if (ACTIVITIES[1]) {
  ACTIVITIES[1] = {
    ...ACTIVITIES[1],
    status: 'in_progress',
    progressPct: 55,
    startedAt: daysAgo(11),
  };
}

const DEVELOPMENT_PROGRESS: DevelopmentProgress[] = ACTIVITIES.map((activity, index) => ({
  id: `dp_alex_${index + 1}`,
  activityId: activity.id,
  studentId: 'stu_alex',
  status: activity.status,
  progressPct: activity.progressPct,
  evidenceUrl: activity.evidenceUrl ?? null,
  reflection: activity.reflection ?? null,
  knowledgeCheckScore: activity.knowledgeCheckScore ?? null,
  updatedAt: daysAgo(9 - index),
}));

const COMPETENCY_EVIDENCE: CompetencyEvidence[] = [
  ...scored.domainScores
    .filter((score) => score.questionsAnswered > 0)
    .map((score, index) => ({
      id: `cev_asm_${index + 1}`,
      studentId: 'stu_alex',
      domainId: score.domainId,
      source: 'assessment' as const,
      refId: 'att_alex_pre',
      label: `Pre-assessment: ${score.percentage}% (${score.level})`,
      verified: true,
      createdAt: daysAgo(21),
    })),
  ...alexProjects.flatMap((project) =>
    project.domainIds.map((domainId, index) => ({
      id: `cev_prj_${project.id}_${index}`,
      studentId: 'stu_alex',
      domainId,
      source: 'project' as const,
      refId: project.id,
      label: `Project evidence: ${project.title}`,
      verified: false,
      createdAt: project.createdAt,
    })),
  ),
  ...alexCerts.flatMap((certification) =>
    certification.domainIds.map((domainId, index) => ({
      id: `cev_cert_${certification.id}_${index}`,
      studentId: 'stu_alex',
      domainId,
      source: 'certification' as const,
      refId: certification.id,
      label: `${certification.status === 'verified' ? 'Verified' : 'Pending'} certification: ${certification.name}`,
      verified: certification.status === 'verified',
      createdAt: certification.createdAt,
    })),
  ),
  {
    id: 'cev_admin_sup',
    studentId: 'stu_alex',
    domainId: 'dom_sup',
    source: 'admin',
    refId: null,
    label: 'Verified helpdesk practicum: 40 logged tickets reviewed by the IT support coordinator.',
    verified: true,
    createdAt: daysAgo(60),
  },
];

const SUPPORT_REQUESTS: SupportRequest[] = [
  {
    id: 'sr_1',
    studentId: 'stu_alex',
    subject: 'Certificate attachment did not upload',
    category: 'portfolio',
    message: 'I tried to attach the PDF for my Google Data Analytics certificate but the file picker closed without confirmation.',
    status: 'resolved',
    priority: 'normal',
    createdAt: daysAgo(18),
    updatedAt: daysAgo(17),
  },
  {
    id: 'sr_2',
    studentId: 'stu_maya',
    subject: 'Please verify my first-year grades',
    category: 'academic',
    message: 'My IT 101 and IT 102 grades were submitted last week and still show as pending. Could you confirm what the registrar needs?',
    status: 'open',
    priority: 'normal',
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
  },
];

const SUPPORT_RESPONSES: SupportResponse[] = [
  {
    id: 'sres_1',
    requestId: 'sr_1',
    authorId: 'usr_admin',
    authorRole: 'admin',
    message:
      'The upload limit is 5 MB and PDF/PNG/JPEG are accepted. I have enabled a retry on your record; please try again and reply here if it still fails.',
    createdAt: daysAgo(17),
  },
];

export interface SeedResult {
  tables: SkillFolioDatabase;
  demoPasswords: Record<string, string>;
}

export function createSeedDatabase(): SeedResult {
  const tables = emptyDatabase();

  const users: User[] = [
    {
      id: 'usr_alex',
      email: DEMO_ACCOUNTS.student.email,
      role: 'student',
      name: 'Alex Reyes',
      status: 'active',
      createdAt: daysAgo(400),
      lastLoginAt: daysAgo(1),
    },
    {
      id: 'usr_maya',
      email: DEMO_ACCOUNTS.studentTwo.email,
      role: 'student',
      name: 'Maya Cruz',
      status: 'active',
      createdAt: daysAgo(210),
      lastLoginAt: daysAgo(9),
    },
    {
      id: 'usr_admin',
      email: DEMO_ACCOUNTS.admin.email,
      role: 'admin',
      name: 'Dr. Elena Santos',
      status: 'active',
      createdAt: daysAgo(420),
      lastLoginAt: daysAgo(1),
    },
  ];

  tables.users = users;
  tables.studentProfiles = STUDENTS;
  tables.academicYears = ACADEMIC_YEARS;
  tables.semesters = SEMESTERS;
  tables.subjects = SUBJECTS;
  tables.grades = GRADES;
  tables.gradingScales = [
    {
      id: 'gs_default',
      name: 'Default percentage scale (configurable)',
      passingGrade: 75,
      includeUnverified: false,
      includeIncomplete: false,
      bands: [
        { min: 90, max: 100, label: 'Outstanding', remark: 'Excellent mastery of outcomes' },
        { min: 85, max: 89.99, label: 'Very Good', remark: 'Strong mastery of outcomes' },
        { min: 80, max: 84.99, label: 'Good', remark: 'Consistent performance' },
        { min: 75, max: 79.99, label: 'Satisfactory', remark: 'Meets minimum outcomes' },
        { min: 0, max: 74.99, label: 'Failed', remark: 'Does not meet outcomes' },
      ],
      isActive: true,
      updatedAt: daysAgo(90),
    },
  ];

  const snapshot: QuestionnaireVersion['content'] = {
    questionnaireId: DEFAULT_QUESTIONNAIRE.id,
    title: DEFAULT_QUESTIONNAIRE.title,
    description: DEFAULT_QUESTIONNAIRE.description,
    version: 1,
    frozenAt: daysAgo(240),
    questions: QUESTIONS,
  };

  tables.questionnaires = [
    {
      id: DEFAULT_QUESTIONNAIRE.id,
      title: DEFAULT_QUESTIONNAIRE.title,
      description: DEFAULT_QUESTIONNAIRE.description,
      audience: 'fourth_year',
      status: 'published',
      currentVersion: 1,
      createdBy: 'usr_admin',
      createdAt: daysAgo(240),
      updatedAt: daysAgo(240),
    },
    {
      id: GRADUATE_QUESTIONNAIRE_ID,
      title: GRADUATE_QUESTIONNAIRE.title,
      description: GRADUATE_QUESTIONNAIRE.description,
      audience: 'graduate',
      status: 'published',
      currentVersion: 1,
      createdBy: 'usr_admin',
      createdAt: daysAgo(120),
      updatedAt: daysAgo(120),
    },
  ];
  tables.questionnaireVersions = [
    {
      id: 'qnv_core_it_v1',
      questionnaireId: DEFAULT_QUESTIONNAIRE.id,
      version: 1,
      status: 'published',
      changeNote: 'Initial validated release of the ten-domain diagnostic.',
      content: snapshot,
      validatedBy: 'usr_admin',
      validationNotes: 'Reviewed for domain coverage, plain language and balanced scoring.',
      createdAt: daysAgo(240),
      publishedAt: daysAgo(240),
      archivedAt: null,
    },
    {
      id: 'qnv_grad_professional_v1',
      questionnaireId: GRADUATE_QUESTIONNAIRE_ID,
      version: 1,
      status: 'published',
      changeNote: 'Initial release of the fifteen-dimension graduate professional assessment.',
      content: {
        questionnaireId: GRADUATE_QUESTIONNAIRE_ID,
        title: GRADUATE_QUESTIONNAIRE.title,
        description: GRADUATE_QUESTIONNAIRE.description,
        version: 1,
        frozenAt: daysAgo(120),
        questions: GRADUATE_QUESTIONS,
      },
      validatedBy: 'usr_admin',
      validationNotes: 'Reviewed for professional relevance, provenance options and alignment with core IT domains.',
      createdAt: daysAgo(120),
      publishedAt: daysAgo(120),
      archivedAt: null,
    },
  ];
  tables.questions = [...QUESTIONS, ...GRADUATE_QUESTIONS];
  tables.answerOptions = [...ANSWER_OPTIONS, ...GRADUATE_ANSWER_OPTIONS];

  const attempt: AssessmentAttempt = {
    id: 'att_alex_pre',
    studentId: 'stu_alex',
    questionnaireId: DEFAULT_QUESTIONNAIRE.id,
    versionId: 'qnv_core_it_v1',
    questionnaireVersion: 1,
    status: 'completed',
    startedAt: daysAgo(21),
    submittedAt: daysAgo(21),
    overallScore: scored.overallScore,
    overallLevel: scored.overallLevel,
    assessmentType: 'pre',
  };
  const mayaAttempt: AssessmentAttempt = {
    id: 'att_maya_grad',
    studentId: 'stu_maya',
    questionnaireId: GRADUATE_QUESTIONNAIRE_ID,
    versionId: 'qnv_grad_professional_v1',
    questionnaireVersion: 1,
    status: 'completed',
    startedAt: daysAgo(8),
    submittedAt: daysAgo(8),
    overallScore: mayaScored.overallScore,
    overallLevel: mayaScored.overallLevel,
    assessmentType: 'pre',
  };
  tables.assessmentAttempts = [attempt, mayaAttempt];
  tables.assessmentResults = [
    {
      id: 'res_alex_pre',
      attemptId: attempt.id,
      studentId: 'stu_alex',
      versionId: 'qnv_core_it_v1',
      overallScore: scored.overallScore,
      overallLevel: scored.overallLevel,
      domainScores: scored.domainScores,
      breakdown: scored.breakdown,
      createdAt: daysAgo(21),
    },
    {
      id: 'res_maya_grad',
      attemptId: mayaAttempt.id,
      studentId: 'stu_maya',
      versionId: 'qnv_grad_professional_v1',
      overallScore: mayaScored.overallScore,
      overallLevel: mayaScored.overallLevel,
      domainScores: mayaScored.domainScores,
      breakdown: mayaScored.breakdown,
      createdAt: daysAgo(8),
    },
  ];
  tables.assessmentResponses = [...scored.responses, ...mayaScored.responses];

  tables.competencyDomains = [...COMPETENCY_DOMAINS, ...GRADUATE_DOMAINS];
  tables.competencySkills = COMPETENCY_SKILLS;
  tables.studentCompetencies = STUDENT_COMPETENCIES;
  tables.competencyEvidence = COMPETENCY_EVIDENCE;

  tables.projects = PROJECTS;
  tables.certifications = CERTIFICATIONS;
  tables.achievements = ACHIEVEMENTS.map((achievement) => ({
    ...achievement,
    category: achievement.category,
  }));

  tables.careerRoles = CAREER_ROLES;
  tables.careerRequirements = CAREER_REQUIREMENT_ROWS;
  tables.careerPreferences = CAREER_PREFERENCES;
  tables.careerMatches = CAREER_MATCHES;
  tables.careerValidationResults = CAREER_VALIDATIONS;
  tables.skillGaps = SKILL_GAPS;

  tables.developmentPlans = [
    {
      id: PLAN_ID,
      studentId: 'stu_alex',
      careerId: fullStack.id,
      title: `Development plan — ${fullStack.title}`,
      status: 'active',
      createdAt: daysAgo(5),
    },
  ];
  tables.developmentActivities = ACTIVITIES;
  tables.developmentProgress = DEVELOPMENT_PROGRESS;
  tables.postAssessmentResults = [];

  tables.supportRequests = SUPPORT_REQUESTS;
  tables.supportResponses = SUPPORT_RESPONSES;

  tables.activityLogs = [
    {
      id: 'log_1',
      actorId: 'usr_admin',
      actorRole: 'admin',
      action: 'Published questionnaire version 1',
      entity: 'questionnaireVersions',
      entityId: 'qnv_core_it_v1',
      details: 'IT Competency Diagnostic published after validation review.',
      createdAt: daysAgo(240),
    },
    {
      id: 'log_2',
      actorId: 'usr_admin',
      actorRole: 'admin',
      action: 'Verified certification',
      entity: 'certifications',
      entityId: 'cert_fcc_rwd',
      details: 'Responsive Web Design verified against the issuing platform directory.',
      createdAt: daysAgo(200),
    },
    {
      id: 'log_3',
      actorId: 'usr_admin',
      actorRole: 'admin',
      action: 'Answered support request',
      entity: 'supportRequests',
      entityId: 'sr_1',
      details: 'Resolved certificate upload issue.',
      createdAt: daysAgo(17),
    },
    {
      id: 'log_4',
      actorId: 'usr_alex',
      actorRole: 'student',
      action: 'Completed pre-assessment',
      entity: 'assessmentAttempts',
      entityId: 'att_alex_pre',
      details: 'Submitted the IT Competency Diagnostic (version 1).',
      createdAt: daysAgo(21),
    },
  ];

  tables.systemSettings = [
    {
      id: 'set_weights',
      key: 'validation.weights',
      value: DEFAULT_VALIDATION_WEIGHTS,
      updatedBy: 'usr_admin',
      updatedAt: daysAgo(90),
    },
    {
      id: 'set_portfolio',
      key: 'portfolio.requireVerification',
      value: true,
      updatedBy: 'usr_admin',
      updatedAt: daysAgo(90),
    },
    {
      id: 'set_demo',
      key: 'system.demoMode',
      value: true,
      updatedBy: 'usr_admin',
      updatedAt: daysAgo(90),
    },
  ] as SystemSetting[];

  tables.portfolioSettings = [
    {
      id: 'ps_alex',
      studentId: 'stu_alex',
      headline: 'Front-end engineer in training · React & TypeScript',
      theme: 'modern',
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
      slug: 'alex-reyes',
      updatedAt: daysAgo(3),
    },
  ];

  return {
    tables,
    demoPasswords: {
      'usr_alex': DEMO_ACCOUNTS.student.password,
      'usr_maya': DEMO_ACCOUNTS.studentTwo.password,
      'usr_admin': DEMO_ACCOUNTS.admin.password,
    },
  };
}

export const DEMO_FRONTEND_CAREER_ID = frontend.id;
