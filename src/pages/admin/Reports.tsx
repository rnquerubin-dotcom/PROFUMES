import { useMemo, useState } from 'react';
import { ChartNoAxesCombined, Download, Printer, Table2 } from 'lucide-react';
import { useAdminData, academicFor, latestValidationFor, portfolioFor, preferredCareerFor } from '../../hooks/useAdminData';
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Select, Spinner } from '../../components/ui';
import { downloadCSV } from '../../lib/utils';
import { PROFICIENCY_LEVELS } from '../../shared/constants';
import { USER_TYPE_LABELS, userTypeOf } from '../../shared/userType';

export default function AdminReports() {
  const { data, loading, error } = useAdminData();
  const [course, setCourse] = useState('all');
  const [userType, setUserType] = useState('all');

  const filteredProfiles = useMemo(() => {
    if (!data) return [];
    return data.profiles.filter((profile) => {
      if (course !== 'all' && profile.course !== course) return false;
      if (userType !== 'all' && userTypeOf(profile) !== userType) return false;
      return true;
    });
  }, [data, course, userType]);

  const report = useMemo(() => {
    if (!data) return null;
    const profileIds = new Set(filteredProfiles.map((profile) => profile.id));
    const academicRows = filteredProfiles.map((profile) => {
      const academic = academicFor(data, profile.id);
      return {
        student: `${profile.firstName} ${profile.lastName}`,
        course: profile.course,
        yearLevel: userTypeOf(profile) === 'graduate' ? 'Graduate' : `Year ${profile.yearLevel}`,
        classification: USER_TYPE_LABELS[userTypeOf(profile)],
        average: academic.cumulativeAverage ?? '',
        units: academic.unitsIncluded,
        earned: academic.unitsEarned,
        standing: academic.standing,
        excluded: academic.excluded.length,
      };
    });

    const competencyRows = data.domains.map((domain) => {
      const scored = data.competencies.filter((competency) => competency.domainId === domain.id && profileIds.has(competency.studentId));
      const withEvidence = scored.filter((competency) => competency.computedLevel > 0);
      const avg = withEvidence.length ? withEvidence.reduce((total, competency) => total + competency.computedLevel, 0) / withEvidence.length : 0;
      return {
        domain: domain.name,
        studentsWithEvidence: withEvidence.length,
        averageLevel: avg ? Number(avg.toFixed(2)) : 0,
        proficientOrAbove: withEvidence.filter((competency) => competency.computedLevel >= 3).length,
      };
    });

    const assessmentRows = filteredProfiles.map((profile) => {
      const attempts = data.attempts.filter((attempt) => attempt.studentId === profile.id);
      const latest = [...attempts].sort((a, b) => ((a.submittedAt ?? '') < (b.submittedAt ?? '') ? 1 : -1))[0];
      return {
        student: `${profile.firstName} ${profile.lastName}`,
        attempts: attempts.length,
        latestScore: latest?.overallScore ?? '',
        latestLevel: latest ? PROFICIENCY_LEVELS[latest.overallLevel].short : 'Not assessed',
        completed: attempts.length > 0 ? 'Yes' : 'No',
      };
    });

    const preferenceRows = data.careers
      .map((career) => ({
        career: career.title,
        students: data.preferences.filter((preference) => preference.careerId === career.id && preference.isCurrent && profileIds.has(preference.studentId)).length,
      }))
      .filter((entry) => entry.students > 0)
      .sort((a, b) => b.students - a.students);

    const validationRows = filteredProfiles
      .map((profile) => {
        const validation = latestValidationFor(data, profile.id);
        return {
          student: `${profile.firstName} ${profile.lastName}`,
          career: preferredCareerFor(data, profile.id)?.title ?? '',
          score: validation?.score ?? '',
          classification: validation?.classification ?? 'Not validated',
          date: validation ? validation.createdAt.slice(0, 10) : '',
        };
      })
      .filter((row) => row.career);

    const certificationRows = data.certifications
      .filter((certification) => profileIds.has(certification.studentId))
      .map((certification) => ({
        student: data.profiles.find((profile) => profile.id === certification.studentId) ? `${data.profiles.find((profile) => profile.id === certification.studentId)!.firstName} ${data.profiles.find((profile) => profile.id === certification.studentId)!.lastName}` : '',
        name: certification.name,
        issuer: certification.issuer,
        status: certification.status,
        issued: certification.issueDate,
      }));

    const portfolioRows = filteredProfiles.map((profile) => {
      const portfolio = portfolioFor(data, profile);
      return {
        student: `${profile.firstName} ${profile.lastName}`,
        completion: portfolio.percent,
        completeSections: portfolio.completeCount,
        awaitingEvidence: portfolio.sections.filter((section) => section.awaitingEvidence).length,
      };
    });

    const developmentRows = filteredProfiles.map((profile) => {
      const activities = data.activities.filter((activity) => activity.studentId === profile.id);
      const completed = activities.filter((activity) => activity.status === 'completed').length;
      return {
        student: `${profile.firstName} ${profile.lastName}`,
        activities: activities.length,
        completed,
        inProgress: activities.filter((activity) => activity.status === 'in_progress').length,
        percent: activities.length ? Math.round((completed / activities.length) * 100) : 0,
      };
    });

    return { academicRows, competencyRows, assessmentRows, preferenceRows, validationRows, certificationRows, portfolioRows, developmentRows };
  }, [data, filteredProfiles]);

  if (loading || !report) return <Spinner label="Preparing reports" />;
  if (error) return <EmptyState icon={ChartNoAxesCombined} title="Could not build reports" description={error} />;

  const exportSection = (name: string, headers: string[], rows: (string | number)[][]) =>
    downloadCSV(`profumes-${name}.csv`, [headers, ...rows]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analytics & reports"
        title="Institutional reports"
        description="Every figure below is calculated from stored records. Export a section as CSV or print the whole report set."
        actions={<Button variant="secondary" icon={Printer} onClick={() => window.print()}>Print reports</Button>}
      />

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Select value={course} onChange={(event) => setCourse(event.target.value)}>
            <option value="all">All courses</option>
            {[...new Set(data!.profiles.map((profile) => profile.course))].sort().map((entry) => <option key={entry} value={entry}>{entry}</option>)}
          </Select>
          <Select value={userType} onChange={(event) => setUserType(event.target.value)}>
            <option value="all">All classifications</option>
            <option value="fourth_year">{USER_TYPE_LABELS.fourth_year}</option>
            <option value="graduate">{USER_TYPE_LABELS.graduate}</option>
          </Select>
          <div className="flex items-center text-xs text-ink-subtle">{filteredProfiles.length} student(s) included</div>
        </div>
      </Card>

      <ReportTable
        title="Academic performance"
        description="Cumulative averages use the active grading policy."
        headers={['Student', 'Classification', 'Course', 'Year / graduation', 'Average', 'Units included', 'Units earned', 'Standing', 'Excluded records']}
        rows={report.academicRows.map((row) => [row.student, row.classification, row.course, row.yearLevel, row.average, row.units, row.earned, row.standing, row.excluded])}
        onExport={() => exportSection('academic-performance', ['Student', 'Classification', 'Course', 'Year / graduation', 'Average', 'Units included', 'Units earned', 'Standing', 'Excluded records'], report.academicRows.map((row) => [row.student, row.classification, row.course, row.yearLevel, row.average, row.units, row.earned, row.standing, row.excluded]))}
      />

      <ReportTable
        title="Competency distribution"
        description="Average evidenced level per domain across the filtered students."
        headers={['Domain', 'Students with evidence', 'Average level', 'Proficient or above']}
        rows={report.competencyRows.map((row) => [row.domain, row.studentsWithEvidence, row.averageLevel, row.proficientOrAbove])}
        onExport={() => exportSection('competency-distribution', ['Domain', 'Students with evidence', 'Average level', 'Proficient or above'], report.competencyRows.map((row) => [row.domain, row.studentsWithEvidence, row.averageLevel, row.proficientOrAbove]))}
      />

      <ReportTable
        title="Assessment completion"
        description="Attempts are linked to the questionnaire version used."
        headers={['Student', 'Attempts', 'Latest score', 'Latest level', 'Completed']}
        rows={report.assessmentRows.map((row) => [row.student, row.attempts, row.latestScore, row.latestLevel, row.completed])}
        onExport={() => exportSection('assessment-completion', ['Student', 'Attempts', 'Latest score', 'Latest level', 'Completed'], report.assessmentRows.map((row) => [row.student, row.attempts, row.latestScore, row.latestLevel, row.completed]))}
      />

      <ReportTable
        title="Career preferences"
        description="Current preferred career choices."
        headers={['Career', 'Students']}
        rows={report.preferenceRows.map((row) => [row.career, row.students])}
        onExport={() => exportSection('career-preferences', ['Career', 'Students'], report.preferenceRows.map((row) => [row.career, row.students]))}
      />

      <ReportTable
        title="Career validation outcomes"
        description="Latest validation per student, including classification."
        headers={['Student', 'Preferred career', 'Score', 'Classification', 'Date']}
        rows={report.validationRows.map((row) => [row.student, row.career, row.score, row.classification, row.date])}
        onExport={() => exportSection('career-validation', ['Student', 'Preferred career', 'Score', 'Classification', 'Date'], report.validationRows.map((row) => [row.student, row.career, row.score, row.classification, row.date]))}
      />

      <ReportTable
        title="Certification achievements"
        description="All submitted certification records, including pending and rejected evidence."
        headers={['Student', 'Certification', 'Issuer', 'Status', 'Issued']}
        rows={report.certificationRows.map((row) => [row.student, row.name, row.issuer, row.status, row.issued])}
        onExport={() => exportSection('certifications', ['Student', 'Certification', 'Issuer', 'Status', 'Issued'], report.certificationRows.map((row) => [row.student, row.name, row.issuer, row.status, row.issued]))}
      />

      <ReportTable
        title="Portfolio completion"
        description="Weighted completion by section; awaiting-evidence sections are counted separately."
        headers={['Student', 'Completion %', 'Sections complete', 'Awaiting evidence']}
        rows={report.portfolioRows.map((row) => [row.student, row.completion, row.completeSections, row.awaitingEvidence])}
        onExport={() => exportSection('portfolio-completion', ['Student', 'Completion %', 'Sections complete', 'Awaiting evidence'], report.portfolioRows.map((row) => [row.student, row.completion, row.completeSections, row.awaitingEvidence]))}
      />

      <ReportTable
        title="Development progress"
        description="Activities completed versus assigned. Completion does not imply mastery."
        headers={['Student', 'Activities', 'Completed', 'In progress', 'Completion %']}
        rows={report.developmentRows.map((row) => [row.student, row.activities, row.completed, row.inProgress, row.percent])}
        onExport={() => exportSection('development-progress', ['Student', 'Activities', 'Completed', 'In progress', 'Completion %'], report.developmentRows.map((row) => [row.student, row.activities, row.completed, row.inProgress, row.percent]))}
      />

      <p className="text-xs leading-relaxed text-ink-subtle">
        Reports include seeded demonstration accounts, labelled as demo in student management. PROFUMES does not fabricate
        analytics: empty cells and zero counts mean no matching records exist.
      </p>
    </div>
  );
}

function ReportTable({
  title,
  description,
  headers,
  rows,
  onExport,
}: {
  title: string;
  description: string;
  headers: string[];
  rows: (string | number)[][];
  onExport: () => void;
}) {
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2"><Table2 className="h-4 w-4 text-ink-subtle" /> {title}</span>
        }
        description={description}
        action={<Button size="sm" variant="secondary" icon={Download} onClick={onExport} disabled={rows.length === 0}>CSV</Button>}
      />
      <div className="overflow-x-auto">
        {rows.length === 0 ? (
          <p className="px-4 py-4 text-xs text-ink-subtle">No records for this report with the current filters.</p>
        ) : (
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-canvas-soft/70 text-[11px] uppercase tracking-wide text-ink-subtle">
              <tr>{headers.map((header) => <th key={header} className="px-4 py-2.5 font-semibold">{header}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="px-4 py-2 text-xs text-ink-muted">
                      {typeof cell === 'string' && cell.includes('Alignment') ? <Badge tone={cell === 'Strong Alignment' ? 'success' : cell === 'Good Alignment' ? 'brand' : cell === 'Developing Alignment' ? 'warning' : 'neutral'}>{cell}</Badge> : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}
