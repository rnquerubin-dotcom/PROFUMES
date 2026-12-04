# PROFUMES

**PROFUMES: A Professional Profiling, Portfolio Development, and Résumé Management System for IT Students.**

> **From IT Student to IT Professional.**

PROFUMES is an academic-to-professional platform for IT students. It brings the whole transition — enrolment, coursework, demonstrated competency, credentials, projects, career direction, résumé and public portfolio — into one explainable record. It is not a résumé template, a job board or a generic student information system: it is a professional profiling system built around evidence.

---

## 1. Background and purpose

IT students accumulate proof of ability in scattered places: a grade portal, a folder of certificates, a GitHub account, a shared drive of project screenshots, a résumé rewritten every semester. Employers ask for a coherent professional identity; students have fragments.

PROFUMES solves that by giving each student one structured profile that:

- records academic performance with unit-weighted, auditable calculations;
- distinguishes **self-declared** skills from **assessed** and **verified** competencies;
- keeps credentials, projects, internships and awards as separate, labelled evidence categories;
- explains how a career alignment score was produced instead of hiding it in a black box;
- generates a résumé and a public portfolio from the same verified data, with student-controlled visibility.

## 2. Objectives

1. Provide a complete student professional profile covering personal, academic, competency, credential, project and experience records.
2. Preserve and improve the assessment, competency, career-match and development algorithms already implemented, and make their calculations inspectable.
3. Give students a résumé builder and portfolio presentation that never invent or overstate information.
4. Give administrators the tools to verify credentials, manage academic structures, monitor development and produce reports from real records.
5. Keep the system deployable both as a static GitHub Pages site and as a Node + SQLite server.

## 3. Scope and limitations

**In scope:** one institution's students and administrators; student professional profiling; competency assessment; credential review; projects and achievements; career exploration and validation; development plans; résumé generation (print/PDF through the browser); portfolio sharing in server mode; reports and activity logs.

**Known limitations (stated in the interface, not hidden):**

- The competency and career-alignment algorithms are **rule-based and explainable**, not scientifically validated predictors of career success. Results are developmental guidance and never block a student's choice.
- Static mode stores everything in the browser's `localStorage`. Data is **not** shared between browsers or devices, public portfolio links are disabled, and demo authentication is not a security boundary.
- Credentials uploaded by students are **not verified automatically**. Only an administrator decision creates verified evidence.
- Email verification and password-reset email delivery are not configured. Administrator accounts are provisioned, not self-registered.
- PDF export uses the browser print dialog ("Save as PDF"); there is no server-side PDF service.

## 4. Intended users

| Role | What they do |
| --- | --- |
| **Fourth-Year IT Student** | Records current academic work, takes the ten-domain competency diagnostic, records projects/credentials/experience, explores entry-level careers, works through a development plan, generates a résumé and publishes a portfolio. |
| **IT Graduate** | Records the completed degree, graduation year and employment context (employment is optional), takes the fifteen-dimension professional readiness assessment, builds evidence, targets a specialisation, and produces a résumé and portfolio. |
| **Administrator / adviser** | Manages students and academic structures, publishes questionnaires, verifies credentials, monitors development, reviews classification-aware reports, support requests and activity logs. |

Registration is limited to these two classifications; lower year levels cannot self-register. Historic records created before the classification existed default to fourth-year student and remain fully usable.

## 5. Major features

### Public platform

Landing, About, Platform Overview, Student Journey, Deployment & Platform Information, Sign In and Create Account, served by one shared public header and footer. The journey page explains both classifications and the difference between the two assessments.

### Student

- **Professional profile** — name, photo, contact, location, institution, programme, **classification** (fourth-year student or IT graduate), graduation year and employment status for graduates, summary, objective, career interests, technical skills, technical interests, soft skills, personal strengths.
- **Academic records** — semesters, subjects and unit-weighted grades with a visible verified/pending split, semester and cumulative averages, trend and unit progress.
- **Two assessment instruments** — fourth-year students take a versioned, published questionnaire across ten IT domains; graduates take a separate fifteen-dimension professional readiness assessment whose answers record where each capability was demonstrated (coursework, academic project, independent work or employment). Both use the same documented, versioned scoring engine and show their calculation.
- **Skills & competency profile** — evidenced levels per domain, with the evidence source (assessment, project, credential, administrator verification) visible.
- **Credentials** — certificates, courses, workshops, seminars and training, with issuer, dates, reference, optional file and an explicit pending/verified/rejected state.
- **Experience & achievements** — internships, volunteer and freelance work, competitions, awards, seminars, workshops and academic distinctions.
- **Projects** — description, objectives, category, technologies, personal contribution, links, status and linked competency domains.
- **Career explorer & validation** — IT career catalogues, requirement weights, alignment score with per-factor breakdown, and skill gaps.
- **Development plan** — tiered activities generated from real gaps, with completion criteria, knowledge checks, evidence and progress that only advances when criteria are met.
- **Résumé builder** — three layouts (classic, modern, compact), section toggles, empty-section omission, verified/self-reported labelling, print and PDF export.
- **Portfolio & sharing** — a live reader-facing presentation with per-section visibility, completion scoring and public links in server mode.
- **Support** — request threads with administrator responses.

### Administrator

- **Dashboard** — registered/active students, profile and portfolio completion, assessment participation, competency distribution, credential and project counts, readiness indicators, all computed from stored records.
- **Student management** — search, filter, inspect profiles and development, suspend or reactivate accounts.
- **Academic management** — academic years, semesters, subjects, grading scale and inclusion policy.
- **Assessment management** — questionnaire lifecycle (draft → technical review → validation review → approved → published), question editing and version snapshots.
- **Competency and career management** — domains, skills, career roles and requirement weights.
- **Credential review** — verify or reject with a reason, plus monitoring of student achievement records.
- **Development and reports** — participation and completion monitoring, CSV export, support queue, activity logs and system settings.

## 6. System architecture

```
React 18 + TypeScript UI
        │
        ├── DataAdapter (single interface)
        │      ├── StaticAdapter  → localStorage (GitHub Pages)
        │      └── ServerAdapter  → REST + sessions (Express)
        │
        ├── Shared algorithms (pure TypeScript, used by both modes)
        │      academic · competency · careerMatch · careerValidation
        │      skillGap · development · portfolio
        │
        └── Server: Express + node:sqlite (SQLite), scrypt password hashes,
                   server-side role enforcement, audit log
```

Key files:

| Path | Purpose |
| --- | --- |
| `src/services/index.ts` | Chooses the adapter from `VITE_DATA_MODE`. |
| `src/services/{staticAdapter,serverAdapter}.ts` | Storage/auth implementations behind one interface. |
| `src/algorithms/*` | Pure, testable scoring and calculation logic. |
| `src/lib/themes.ts` | Theme palette generation and persistence. |
| `src/contexts/*` | Auth, workspace (student data), theme and toast providers. |
| `server/schema.ts` | Table definitions, ownership and hidden/admin-only columns. |
| `server/store.ts` | Parameterised SQLite access and additive schema migration. |
| `server/actions.ts` | Authorised multi-record operations (assessment, validation, review…). |
| `tests/` | Algorithm, static-mode, theme and server integration checks. |

## 7. Technology stack

React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, React Router, Node.js 22.5+, Express, `node:sqlite`, Vitest. No paid APIs, external databases, AI services or tracking.

## 8. Database overview

Resources are defined once in `server/schema.ts` and typed once in `src/services/resources.ts`, so the same field names are used by both adapters. Collections include: users, sessions, student profiles, academic years, semesters, subjects, grades, grading scales, questionnaires and versions, questions and options, assessment attempts/responses/results, competency domains/skills/records/evidence, projects, certifications, achievements, career roles/requirements/preferences/matches/validations, skill gaps, development plans/activities/progress, post-assessment results, support requests/responses, activity logs, system settings and portfolio settings.

Ownership rules are declared per resource (`studentId`, `userId`, `attemptId`, `requestId`) and enforced by both adapters and the server. Additive columns (`careerObjective`, `technicalInterests`, `strengths`, `achievements.link`) are migrated with `ALTER TABLE ADD COLUMN` and never drop existing records.

## 9. Algorithms and assessment

- **Academic performance** (`src/algorithms/academic.ts`): unit-weighted average over included records only; unverified/incomplete entries are excluded according to the active grading policy; semester and cumulative averages, standing and trend direction are derived.
- **Competency scoring** (`src/algorithms/competency.ts`): per-domain percentage = Σ(question weight × normalised option score) ÷ Σ(question weight) × 100. Levels: 0–24.99 not yet demonstrated, 25–44.99 beginner, 45–64.99 developing, 65–84.99 proficient, 85–100 advanced. The response includes a step-by-step breakdown.
- **Competency aggregation**: self-declared levels never raise a demonstrated level. Assessment, completed projects, credentials and administrator verification each contribute according to documented rules.
- **Career match** (`careerMatch.ts`): weighted requirement coverage across domains, expressed as an alignment percentage and classification band.
- **Career validation** (`careerValidation.ts`): weighted factors (competency, academic, projects, certifications, interests) with per-factor contribution and strength/neutral/gap status. Weights are administrator-configurable.
- **Skill gaps & development** (`skillGap.ts`, `development.ts`): gaps against requirement levels become prioritised activities; completion requires the stated criteria, knowledge check and evidence.
- **Graduate dimension mapping** (`src/data/graduateAssessment.ts`): the fifteen professional dimensions include a provenance-aware answer scale. Dimensions with a core-domain mapping (`coreDomainId`) are averaged per core IT domain and replace the unscored core rows before competency aggregation, so career matching keeps working. Unmapped professional dimensions (adaptability, work readiness, project experience, certifications, specialisation) are scored and displayed without altering the IT profile.

## 10. Themes and design

Five complete palettes — **Aurora**, **Atelier**, **Verdant**, **Harbor**, **Rosewood** — each with light and dark appearances. Palettes are generated as full 50–900 accent scales plus semantic tokens (surface, canvas, line, ink, strong, panel) and applied as CSS custom properties on `<html>`. Every page, chart and form consumes those tokens, so a theme change repaints the entire system. The selection is persisted in `localStorage` (`profumes.theme.v1`) and applied before first paint.

The layout uses layered surfaces, soft dual shadows, restrained depth and a consistent spacing rhythm. Contrast for body text against surfaces is checked in `tests/themes.test.ts`.

## 11. Installation

```bash
npm ci                # install exact dependencies
npm run dev           # static-mode UI at http://localhost:3000
```

Server mode (two terminals, or `npm run dev:all`):

```bash
npm run dev:api       # Express + SQLite on :8787
VITE_DATA_MODE=server npm run dev
```

Environment variables are documented in `.env.example`: `PORT`, `DATABASE_PATH`, `DEMO_MODE`, `SESSION_DAYS`, `PUBLIC_PORTFOLIO`, `VITE_DATA_MODE`, `VITE_BASE_PATH`.

Demo accounts (seeded, clearly labelled as demo):

| Role | Email | Password |
| --- | --- | --- |
| Student | `alex.reyes@student.profumes.demo` | `Student123!` |
| Student | `maya.cruz@student.profumes.demo` | `Student123!` |
| Administrator | `admin@profumes.demo` | `Admin123!` |

## 12. Testing

```bash
npm test              # Vitest suites + server integration checks
npm run typecheck     # TypeScript (application project)
npm run build:static  # production static build
npm run test:server   # server integration checks only
```

`tests/algorithms.test.ts` covers academic, competency, career and development logic. `tests/classification.test.ts` covers classification validation, the fifteen graduate dimensions, provenance scoring, deterministic core-domain mapping and separation of the two instruments. `tests/staticMode.test.ts` covers the static adapter's registration rules, scoping, verification guards and storage. `tests/themes.test.ts` covers palette completeness, dark/light surfaces and contrast. `tests/server.integration.ts` exercises auth, sessions, persistence and constraint enforcement against a temporary SQLite database.

## 13. Deployment

### Static mode — GitHub Pages

```bash
VITE_DATA_MODE=static npm run build:static
```

The workflow in `.github/workflows/deploy-pages.yml` runs tests, builds with `VITE_BASE_PATH=./`, and deploys `dist` with the official `configure-pages`, `upload-pages-artifact` and `deploy-pages` actions using `contents: read`, `pages: write` and `id-token: write`.

GitHub Pages is enabled for this repository and the workflow publishes on every push to `main`. Live site: **https://rnquerubin-dotcom.github.io/PROFUMES/**

If Pages is ever disabled, set *Settings → Pages → Build and deployment → Source: GitHub Actions* before pushing; the workflow also requests enablement through `actions/configure-pages`.

**Authentication:** email and password only. There is no Google, social or third-party sign-in. Passwords are salted scrypt hashes; sessions are server-issued in server mode. Email verification and password-reset email require an email provider and are not configured, so those flows are not offered rather than simulated.

### Server mode

```bash
npm run build
npm run server        # applies schema + additive migrations, serves dist and /api
```

Set `DATABASE_PATH` to a persistent volume, serve over HTTPS behind a reverse proxy, and set `DEMO_MODE=false` for a real deployment. Passwords are stored as salted scrypt hashes; sessions are server-issued; role checks are enforced on the server, not only in the browser.

## 14. Documentation

- [`docs/database.md`](docs/database.md) — schema, relationships and ownership rules.
- [`docs/algorithms.md`](docs/algorithms.md) — scoring, classification and development logic.
- [`docs/api.md`](docs/api.md) — REST endpoints, actions and error handling.
- [`docs/diagrams.md`](docs/diagrams.md) — architecture and data-flow diagrams.
- [`development/README.md`](development/README.md) — local development notes.

## 15. Capstone notes

For defence: every figure on a dashboard is derived from stored records, every score exposes its calculation, and every claim in the interface is either recorded by the student, verified by an administrator, or explicitly labelled as system-generated guidance. The project deliberately avoids claiming AI capabilities, external verification services or security guarantees it does not implement.
