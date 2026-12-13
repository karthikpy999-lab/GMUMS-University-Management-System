export const DEFAULT_ATTENDANCE_THRESHOLD = 75;

export const round1 = (value) => Math.round(value * 10) / 10;

export const attendancePercentage = (attended, total) => (total > 0 ? round1((attended * 100) / total) : 0);

export const isPresentStatus = (status) => String(status || '').trim().toUpperCase() === 'PRESENT';

const courseLookup = (courses) => new Map(
  (Array.isArray(courses) ? courses : []).map((course) => [String(course.id), course])
);

const courseDetails = (record, course) => {
  const courseCode = course?.code || record?.courseCode || '';
  const courseName = course?.name || record?.courseName || '';
  return {
    courseCode,
    courseName,
    label: courseCode || courseName || `Course ${record?.courseId ?? '—'}`,
  };
};

export const summarizeStudentAttendance = (records, courses = [], threshold = DEFAULT_ATTENDANCE_THRESHOLD) => {
  const list = Array.isArray(records) ? records : [];
  const lookup = courseLookup(courses);
  const grouped = new Map();

  list.forEach((record) => {
    const courseId = record?.courseId ?? record?.course?.id ?? 'unknown';
    const key = String(courseId);
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(record);
  });

  const attended = list.filter((record) => isPresentStatus(record.status)).length;
  const totalClasses = list.length;

  const courseRows = [...grouped.entries()]
    .map(([key, group]) => {
      const first = group[0];
      const course = lookup.get(String(first?.courseId ?? first?.course?.id ?? key));
      const details = courseDetails(first, course);
      const courseAttended = group.filter((record) => isPresentStatus(record.status)).length;
      const courseTotal = group.length;
      const percentage = attendancePercentage(courseAttended, courseTotal);
      return {
        courseId: first?.courseId ?? first?.course?.id ?? key,
        ...details,
        totalClasses: courseTotal,
        attended: courseAttended,
        absent: courseTotal - courseAttended,
        percentage,
        atRisk: percentage < threshold,
      };
    })
    .sort((left, right) => String(left.label).localeCompare(String(right.label)));

  return {
    hasRecords: totalClasses > 0,
    overall: {
      totalClasses,
      attended,
      absent: totalClasses - attended,
      percentage: attendancePercentage(attended, totalClasses),
    },
    courses: courseRows,
    lowCourses: courseRows.filter((row) => row.atRisk),
    chartData: courseRows.map((row) => ({ label: row.courseCode || row.label, value: row.percentage })),
  };
};

export const buildStudentAttendanceView = ({
  records,
  recordsError,
  courses = [],
  coursesError = null,
  analytics = null,
  analyticsError = null,
  defaultThreshold = DEFAULT_ATTENDANCE_THRESHOLD,
} = {}) => {
  const parsedThreshold = Number(analytics?.attendanceThreshold);
  const threshold = Number.isFinite(parsedThreshold) && parsedThreshold > 0 ? parsedThreshold : defaultThreshold;

  if (recordsError) {
    return {
      hasRecords: false,
      showEmpty: false,
      summary: null,
      threshold,
      coursesError: coursesError || null,
      analyticsError: analyticsError || null,
      recordsError,
    };
  }

  const summary = summarizeStudentAttendance(records, courses, threshold);
  return {
    hasRecords: summary.hasRecords,
    showEmpty: !summary.hasRecords,
    summary,
    threshold,
    coursesError: coursesError || null,
    analyticsError: analyticsError || null,
    recordsError: null,
  };
};
