const firstValue = (list, field) => {
  if (!Array.isArray(list)) return undefined;
  const match = list.find((item) => {
    const value = item?.[field];
    return value !== undefined && value !== null && String(value).trim() !== '';
  });
  return match ? match[field] : undefined;
};

export function buildStudentTimetablePath({ semester, demoMode = false, demoAcademicYear = '' }) {
  const params = new URLSearchParams();
  const normalizedSemester = semester === null || semester === undefined ? '' : String(semester).trim();
  if (normalizedSemester) params.set('semester', normalizedSemester);
  if (demoMode && demoAcademicYear) params.set('academicYear', demoAcademicYear);
  const query = params.toString();
  return query ? `/api/timetable?${query}` : '/api/timetable';
}

export function defaultAcademicYear(slots, demoMode = false, demoAcademicYear = '') {
  const liveValue = firstValue(slots, 'academicYear');
  if (liveValue !== undefined) return liveValue;
  return demoMode ? demoAcademicYear : '';
}

export function defaultSemester(slots, courses, demoMode = false, demoFallback = '') {
  const slotValue = firstValue(slots, 'semester');
  if (slotValue !== undefined) return slotValue;
  const courseValue = firstValue(courses, 'semester');
  if (courseValue !== undefined) return courseValue;
  return demoMode ? demoFallback : '';
}
