import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapExamination, mapResult } from '../../api/adapters';
import { Calendar, BarChart3, Search } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

export default function StudentExaminations() {
  const { user } = useAuth();
  const studentRef = user?.id || user?.usn || '';
  const studentQuery = studentRef ? `?studentId=${encodeURIComponent(studentRef)}` : '';
  const {
    data: examinations,
    error: examinationsError,
    loading: examinationsLoading,
    retry: retryExaminations,
    source: examinationsSource,
  } = useApiData('/api/examinations', [], mapExamination);
  const {
    data: results,
    error: resultsError,
    loading: resultsLoading,
    retry: retryResults,
    source: resultsSource,
  } = useApiData(`/api/results${studentQuery}`, [], mapResult);
  const {
    data: courses,
    error: coursesError,
    loading: coursesLoading,
    retry: retryCourses,
    source: coursesSource,
  } = useApiData('/api/courses', [], mapCourse);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const error = examinationsError || resultsError || coursesError;
  const loading = examinationsLoading || resultsLoading || coursesLoading;
  const sources = [examinationsSource, resultsSource, coursesSource];
  const badgeSource = sources.includes('none') ? 'none' : sources.includes('demo') ? 'demo' : null;
  const retry = () => {
    if (examinationsError) retryExaminations();
    if (resultsError) retryResults();
    if (coursesError) retryCourses();
  };

  const courseById = useMemo(() => new Map(courses.map((course) => [String(course.id), course])), [courses]);

  const exams = useMemo(() => examinations.map((exam) => {
    const course = courseById.get(String(exam.courseId));
    return {
      ...exam,
      course: exam.course || course?.name || 'Unavailable',
      courseCode: exam.courseCode || course?.code || '—',
      venue: exam.venue || exam.location || '—',
      type: exam.type === 'MIDSEM' ? 'Midterm' : exam.type === 'ENDSSEM' || exam.type === 'ENDSEM' ? 'Final' : exam.type,
    };
  }), [examinations, courseById]);

  const resultCards = useMemo(() => results.map((result) => {
    const course = courseById.get(String(result.courseId));
    return {
      ...result,
      course: result.course || course?.name || 'Unavailable',
      courseCode: result.courseCode || course?.code || '—',
      grade: result.grade || '—',
    };
  }), [results, courseById]);

  const filteredExams = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exams.filter((e) => {
      const matchesQuery = !q || e.course.toLowerCase().includes(q) || e.courseCode.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q);
      const matchesType = typeFilter === 'all' || e.type === typeFilter;
      return matchesQuery && matchesType;
    });
  }, [exams, query, typeFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Examinations</h1>
          <p className="text-gray-500">Examination schedule and results</p>
        </div>
        <DataSourceBadge source={badgeSource} />
      </div>

      {loading && <ApiLoadingState label="Loading examinations..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}

      {!loading && !error && (
        <>
          <Card>
            <Card.Header className="pb-3">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <h3 className="font-semibold text-gray-900">Upcoming Examinations</h3>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
                  <div className="sm:w-64">
                    <Input placeholder="Search exams" value={query} onChange={(e) => setQuery(e.target.value)} leftIcon={<Search className="h-4 w-4" />} containerClassName="mb-0" />
                  </div>
                  <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-700">
                    <option value="all">All types</option>
                    <option value="Midterm">Midterm</option>
                  </select>
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              {examinations.length === 0 ? (
                <ApiEmptyState label="No examinations available." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Course</th>
                        <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Time</th>
                        <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Duration</th>
                        <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Venue</th>
                        <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredExams.map((e) => (
                        <tr key={e.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-sm font-medium text-gray-800">{e.course}</td>
                          <td className="px-4 py-3 text-sm text-gray-600 font-mono">{e.date}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{e.time}</td>
                          <td className="px-4 py-3 text-sm text-gray-600 font-mono">{e.duration}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">{e.venue}</td>
                          <td className="px-4 py-3">
                            <Badge variant="info" className="text-xs">{e.type}</Badge>
                          </td>
                        </tr>
                      ))}
                      {filteredExams.length === 0 && (
                        <tr>
                          <td colSpan="6" className="px-4 py-8 text-center text-sm text-gray-500">No examinations match the current filters.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </Card.Body>
          </Card>

          <Card>
            <Card.Header className="pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-gray-500" />
                <h3 className="font-semibold text-gray-900">Semester Results</h3>
              </div>
            </Card.Header>
            <Card.Body>
              {results.length === 0 ? (
                <ApiEmptyState label="No semester results available." />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {resultCards.map((r) => (
                    <div key={r.courseCode} className="p-4 rounded-xl border border-gray-200 bg-white">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                        {r.course}
                      </p>
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="text-2xl font-bold text-gray-800">{r.marks}</span>
                        <span className="text-sm font-medium text-gray-500">/ 100</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={r.grade.startsWith('A') ? 'success' : r.grade.startsWith('B') ? 'info' : 'warning'}
                          className="text-xs"
                        >
                          Grade: {r.grade}
                        </Badge>
                        <span className="text-xs text-gray-500">{r.credits} credits</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
}
