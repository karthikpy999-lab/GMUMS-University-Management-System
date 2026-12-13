import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ATTENDANCE_THRESHOLD,
  attendancePercentage,
  buildStudentAttendanceView,
  summarizeStudentAttendance,
} from './studentAttendance';

const courses = [
  { id: 1, code: 'CSE401', name: 'Operating Systems' },
  { id: 2, code: 'CSE402', name: 'Compilers' },
];

const record = (id, courseId, status, date, courseName = '') => ({
  id,
  courseId,
  status,
  attendanceDate: date,
  courseName,
});

describe('attendancePercentage', () => {
  it('rounds to one decimal place like the backend analytics summary', () => {
    expect(attendancePercentage(2, 3)).toBe(66.7);
    expect(attendancePercentage(1, 3)).toBe(33.3);
    expect(attendancePercentage(3, 3)).toBe(100);
    expect(attendancePercentage(0, 0)).toBe(0);
  });
});

describe('summarizeStudentAttendance', () => {
  it('counts only PRESENT records as attended and treats other statuses as missed', () => {
    const summary = summarizeStudentAttendance([
      record(1, 1, 'PRESENT', '2026-12-01'),
      record(2, 1, ' present ', '2026-12-02'),
      record(3, 1, 'ABSENT', '2026-12-03'),
      record(4, 2, 'LATE', '2026-12-04'),
    ], courses, 75);

    expect(summary.overall).toEqual({ totalClasses: 4, attended: 2, absent: 2, percentage: 50 });
    expect(summary.hasRecords).toBe(true);
  });

  it('groups attendance by course with course metadata and threshold status', () => {
    const summary = summarizeStudentAttendance([
      record(1, 1, 'PRESENT', '2026-12-01'),
      record(2, 1, 'PRESENT', '2026-12-02'),
      record(3, 1, 'ABSENT', '2026-12-03'),
      record(4, 2, 'PRESENT', '2026-12-04'),
    ], courses, 75);

    expect(summary.courses).toHaveLength(2);
    expect(summary.courses[0]).toMatchObject({
      courseId: 1,
      courseCode: 'CSE401',
      courseName: 'Operating Systems',
      totalClasses: 3,
      attended: 2,
      absent: 1,
      percentage: 66.7,
      atRisk: true,
    });
    expect(summary.courses[1]).toMatchObject({ courseId: 2, percentage: 100, atRisk: false });
    expect(summary.lowCourses.map((row) => row.courseId)).toEqual([1]);
    expect(summary.chartData).toEqual([
      { label: 'CSE401', value: 66.7 },
      { label: 'CSE402', value: 100 },
    ]);
  });

  it('falls back to course details stored on the saved attendance record', () => {
    const summary = summarizeStudentAttendance([
      record(1, 99, 'PRESENT', '2026-12-01', 'Saved Course Name'),
    ], [], 75);

    expect(summary.courses[0]).toMatchObject({
      courseId: 99,
      courseCode: '',
      courseName: 'Saved Course Name',
      label: 'Saved Course Name',
    });
  });

  it('returns a truthful empty summary when there are no records', () => {
    const summary = summarizeStudentAttendance([], courses, 75);
    expect(summary.hasRecords).toBe(false);
    expect(summary.overall).toEqual({ totalClasses: 0, attended: 0, absent: 0, percentage: 0 });
    expect(summary.courses).toEqual([]);
    expect(summary.lowCourses).toEqual([]);
  });
});

describe('buildStudentAttendanceView', () => {
  it('keeps records visible when analytics fails', () => {
    const view = buildStudentAttendanceView({
      records: [record(1, 1, 'PRESENT', '2026-12-01')],
      courses,
      analyticsError: 'Analytics service unavailable',
    });

    expect(view.analyticsError).toBe('Analytics service unavailable');
    expect(view.hasRecords).toBe(true);
    expect(view.showEmpty).toBe(false);
    expect(view.summary.overall).toEqual({ totalClasses: 1, attended: 1, absent: 0, percentage: 100 });
    expect(view.threshold).toBe(DEFAULT_ATTENDANCE_THRESHOLD);
  });

  it('uses the analytics threshold when it is available', () => {
    const view = buildStudentAttendanceView({
      records: [record(1, 1, 'PRESENT', '2026-12-01'), record(2, 1, 'ABSENT', '2026-12-02')],
      courses,
      analytics: { attendanceThreshold: 80 },
    });

    expect(view.threshold).toBe(80);
    expect(view.summary.lowCourses.map((row) => row.courseId)).toEqual([1]);
  });

  it('does not report zero attendance when the records request fails', () => {
    const view = buildStudentAttendanceView({
      records: [],
      recordsError: 'Unable to load attendance',
      courses,
    });

    expect(view.recordsError).toBe('Unable to load attendance');
    expect(view.summary).toBeNull();
    expect(view.hasRecords).toBe(false);
    expect(view.showEmpty).toBe(false);
  });

  it('shows an empty state only after a successful empty response', () => {
    const view = buildStudentAttendanceView({ records: [], courses, analytics: { attendanceThreshold: 75 } });
    expect(view.recordsError).toBeNull();
    expect(view.showEmpty).toBe(true);
    expect(view.hasRecords).toBe(false);
  });

  it('keeps records visible when course details fail', () => {
    const view = buildStudentAttendanceView({
      records: [record(1, 1, 'PRESENT', '2026-12-01', 'Operating Systems')],
      courses: [],
      coursesError: 'Unable to load courses',
    });

    expect(view.coursesError).toBe('Unable to load courses');
    expect(view.hasRecords).toBe(true);
    expect(view.summary.courses[0].courseName).toBe('Operating Systems');
  });
});
