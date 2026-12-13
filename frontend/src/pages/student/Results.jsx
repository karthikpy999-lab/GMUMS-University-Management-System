import { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApiData } from '../../api/useApiData';
import { mapCourse, mapResult } from '../../api/adapters';
import { BarChart3, Search } from 'lucide-react';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import { ApiEmptyState, ApiErrorState, ApiLoadingState, DataSourceBadge } from '../../components/api/ApiState';

export default function StudentResults() {
  const { user } = useAuth();
  const {
    data: results,
    error: resultsError,
    loading: resultsLoading,
    retry: retryResults,
    source: resultsSource,
  } = useApiData('/api/results', [], mapResult);
  const {
    data: courses,
    error: coursesError,
    loading: coursesLoading,
    retry: retryCourses,
    source: coursesSource,
  } = useApiData('/api/courses', [], mapCourse);
  const [query, setQuery] = useState('');

  const error = resultsError || coursesError;
  const loading = resultsLoading || coursesLoading;
  const sources = [resultsSource, coursesSource];
  const badgeSource = sources.includes('none') ? 'none' : sources.includes('demo') ? 'demo' : null;
  const retry = () => {
    if (resultsError) retryResults();
    if (coursesError) retryCourses();
  };

  const courseById = useMemo(() => new Map(courses.map((course) => [String(course.id), course])), [courses]);
  const resultRows = useMemo(() => results.map((result) => {
    const course = courseById.get(String(result.courseId));
    return {
      ...result,
      course: result.course || course?.name || 'Unavailable',
      courseCode: result.courseCode || course?.code || '—',
      credits: result.credits || course?.credits || 0,
      grade: result.grade || '—',
    };
  }), [results, courseById]);

  const filteredResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resultRows.filter((r) => !q || r.course.toLowerCase().includes(q) || r.courseCode.toLowerCase().includes(q) || r.grade.toLowerCase().includes(q));
  }, [resultRows, query]);
  const totalCredits = resultRows.reduce((sum, r) => sum + r.credits, 0);
  const avgMarks = resultRows.length
    ? (resultRows.reduce((sum, r) => sum + r.marks, 0) / resultRows.length).toFixed(1)
    : '0';

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Results</h1>
          <p className="text-gray-500">View your semester results and grades</p>
        </div>
        <DataSourceBadge source={badgeSource} />
      </div>

      {loading && <ApiLoadingState label="Loading results..." />}
      {error && <ApiErrorState error={error} onRetry={retry} />}
      {!loading && !error && results.length === 0 && <ApiEmptyState label="No results available." />}

      {!loading && !error && results.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            <Card className="p-5">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">SGPA</p>
              <p className="text-3xl font-bold text-gray-900">{(avgMarks / 10).toFixed(2)}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Average Marks</p>
              <p className="text-3xl font-bold text-gray-900">{avgMarks}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Total Credits</p>
              <p className="text-3xl font-bold text-gray-900">{totalCredits}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Courses Completed</p>
              <p className="text-3xl font-bold text-gray-900">{resultRows.length}</p>
            </Card>
          </div>

          <Card>
            <Card.Header className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-gray-500" />
                  <h3 className="font-semibold text-gray-900">Subject-wise Marks</h3>
                </div>
                <div className="sm:w-64">
                  <Input placeholder="Search results" value={query} onChange={(e) => setQuery(e.target.value)} leftIcon={<Search className="h-4 w-4" />} containerClassName="mb-0" />
                </div>
              </div>
            </Card.Header>
            <Card.Body>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Course</th>
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Code</th>
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Marks</th>
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Grade</th>
                      <th className="px-4 py-3 text-xs font-medium text-gray-500 uppercase">Credits</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredResults.map((r) => (
                      <tr key={r.courseCode} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 text-sm font-medium text-gray-800">{r.course}</td>
                        <td className="px-4 py-3 text-sm text-gray-600 font-mono">{r.courseCode}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{r.marks}</td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={r.grade.startsWith('A') ? 'success' : r.grade.startsWith('B') ? 'info' : 'warning'}
                            className="text-xs"
                          >
                            {r.grade}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">{r.credits}</td>
                      </tr>
                    ))}
                    {filteredResults.length === 0 && (
                      <tr>
                        <td colSpan="5" className="px-4 py-8 text-center text-sm text-gray-500">No results match the current search.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
}
