import { describe, expect, it } from 'vitest';
import {
  hasUnsavedEdits,
  mergeAttendance,
  removeSavedEdits,
  toggleAttendanceEdit,
} from './attendance';

describe('mergeAttendance', () => {
  it('overlays unsaved draft edits on top of the server baseline', () => {
    const server = { '1': 'present', '2': 'absent' };
    const draft = { '2': 'present' };
    expect(mergeAttendance(server, draft)).toEqual({ '1': 'present', '2': 'present' });
  });

  it('keeps unsaved marks when a polling refresh replaces the server baseline', () => {
    const draft = { '2': 'absent' };
    const beforePoll = { '1': 'present', '2': 'present' };
    const afterPoll = { '1': 'absent', '2': 'present', '3': 'present' };

    expect(mergeAttendance(beforePoll, draft)['2']).toBe('absent');
    expect(mergeAttendance(afterPoll, draft)['2']).toBe('absent');
    expect(mergeAttendance(afterPoll, draft)['1']).toBe('absent');
    expect(mergeAttendance(afterPoll, draft)['3']).toBe('present');
  });
});

describe('toggleAttendanceEdit', () => {
  it('adds an edit that differs from the server baseline', () => {
    expect(toggleAttendanceEdit({ '1': 'present' }, {}, '1', 'absent')).toEqual({ '1': 'absent' });
  });

  it('removes the edit when the mark matches the saved value again', () => {
    const draft = { '1': 'absent' };
    expect(toggleAttendanceEdit({ '1': 'present' }, draft, '1', 'present')).toEqual({});
  });

  it('tracks multiple students independently', () => {
    const first = toggleAttendanceEdit({}, {}, '1', 'present');
    const second = toggleAttendanceEdit({}, first, '2', 'absent');
    expect(second).toEqual({ '1': 'present', '2': 'absent' });
    expect(hasUnsavedEdits(second)).toBe(true);
  });
});

describe('removeSavedEdits', () => {
  it('clears saved students while retaining failed unsaved students', () => {
    const draft = { '1': 'present', '2': 'absent', '3': 'present' };
    expect(removeSavedEdits(draft, ['1', '3'])).toEqual({ '2': 'absent' });
  });

  it('reports no unsaved edits once everything is saved', () => {
    expect(hasUnsavedEdits(removeSavedEdits({ '1': 'present' }, ['1']))).toBe(false);
  });
});
