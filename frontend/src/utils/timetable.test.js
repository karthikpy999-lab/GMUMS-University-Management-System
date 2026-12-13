import { describe, expect, it } from 'vitest';
import { buildStudentTimetablePath, defaultAcademicYear, defaultSemester } from './timetable';

describe('buildStudentTimetablePath', () => {
  it('omits the mock academic year in live mode', () => {
    expect(
      buildStudentTimetablePath({ semester: 6, demoMode: false, demoAcademicYear: '2025-26' })
    ).toBe('/api/timetable?semester=6');
  });

  it('omits all filters when the semester is unknown in live mode', () => {
    expect(
      buildStudentTimetablePath({ semester: '', demoMode: false, demoAcademicYear: '2025-26' })
    ).toBe('/api/timetable');
  });

  it('includes the demo academic year in demo mode only', () => {
    const path = buildStudentTimetablePath({
      semester: 6,
      demoMode: true,
      demoAcademicYear: '2025-26',
    });
    expect(path).toBe('/api/timetable?semester=6&academicYear=2025-26');
  });
});

describe('admin timetable defaults', () => {
  it('uses live slot values in live mode', () => {
    const slots = [{ academicYear: '2030-31', semester: 3 }];
    expect(defaultAcademicYear(slots, false, '2025-26')).toBe('2030-31');
    expect(defaultSemester(slots, [], false, '')).toBe(3);
  });

  it('does not fall back to mock values in live mode', () => {
    expect(defaultAcademicYear([], false, '2025-26')).toBe('');
    expect(defaultSemester([], [], false, '')).toBe('');
  });

  it('falls back to the demo academic year/semester only in demo mode', () => {
    expect(defaultAcademicYear([], true, '2025-26')).toBe('2025-26');
    expect(defaultSemester([], [{ semester: 2 }], true, '')).toBe(2);
  });
});
