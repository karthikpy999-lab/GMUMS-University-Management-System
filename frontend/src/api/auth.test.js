import { describe, expect, it, vi } from 'vitest';
import {
  authenticate,
  buildSessionUser,
  describeLoginError,
  findDemoUser,
  isBackendUnavailable,
} from './auth';

const demoUsers = [
  {
    id: 'STU001',
    email: 'alice.johnson@gmu.edu',
    usn: 'GMU21CS001',
    employeeId: '',
    password: 'student123',
    role: 'student',
    name: 'Alice Johnson',
    semester: 6,
  },
];

const invalidCredentials = async () => {
  throw new Error('Invalid email or password');
};

const backendUnavailable = async () => {
  throw new Error('Unable to reach the server. Please try again.');
};

describe('authenticate', () => {
  it('creates a session from backend credentials', async () => {
    const request = vi.fn(async () => ({
      token: 'jwt-token',
      user: { id: 1, email: 'alice.johnson@gmu.edu', role: 'student', fullName: 'Alice Johnson' },
    }));

    const result = await authenticate({ identifier: 'GMU2023001', password: 'student123', demoMode: false, request });

    expect(request).toHaveBeenCalledWith('GMU2023001', 'student123');
    expect(result).toMatchObject({
      success: true,
      token: 'jwt-token',
      demo: false,
      user: { email: 'alice.johnson@gmu.edu', role: 'student', name: 'Alice Johnson' },
    });
  });

  it('never creates a mock session in live mode when the backend is unreachable', async () => {
    const result = await authenticate({
      identifier: 'GMU21CS001',
      password: 'student123',
      demoMode: false,
      demoUsers,
      request: backendUnavailable,
    });

    expect(result.success).toBe(false);
    expect(result.user).toBeUndefined();
    expect(result.token).toBeNull();
    expect(result.error).toMatch(/unable to reach the server/i);
  });

  it('never creates a mock session in live mode on rejected credentials', async () => {
    const result = await authenticate({
      identifier: 'alice.johnson@gmu.edu',
      password: 'student123',
      demoMode: false,
      demoUsers,
      request: invalidCredentials,
    });

    expect(result.success).toBe(false);
    expect(result.user).toBeUndefined();
    expect(result.error).toBe('Invalid email or password');
  });

  it('allows a mock session only when demo mode is explicitly enabled and the backend is unreachable', async () => {
    const result = await authenticate({
      identifier: 'GMU21CS001',
      password: 'student123',
      demoMode: true,
      demoUsers,
      request: backendUnavailable,
    });

    expect(result.success).toBe(true);
    expect(result.demo).toBe(true);
    expect(result.token).toBeNull();
    expect(result.user).toMatchObject({ email: 'alice.johnson@gmu.edu', role: 'student' });
    expect(result.user.password).toBeUndefined();
  });

  it('does not fall back to mock users in demo mode when the backend rejects credentials', async () => {
    const result = await authenticate({
      identifier: 'GMU21CS001',
      password: 'student123',
      demoMode: true,
      demoUsers,
      request: invalidCredentials,
    });

    expect(result.success).toBe(false);
    expect(result.user).toBeUndefined();
  });
});

describe('auth helpers', () => {
  it('builds a safe session user from the backend payload', () => {
    expect(
      buildSessionUser({ id: 7, email: 'dr.sarah.chen@gmu.edu', role: 'FACULTY', fullName: 'Sarah Chen' }, 'FAC001')
    ).toEqual({ id: 7, email: 'dr.sarah.chen@gmu.edu', role: 'faculty', name: 'Sarah Chen' });
  });

  it('matches demo users by email, USN, or employee ID', () => {
    expect(findDemoUser(demoUsers, 'alice.johnson@gmu.edu', 'student123')?.id).toBe('STU001');
    expect(findDemoUser(demoUsers, 'GMU21CS001', 'student123')?.id).toBe('STU001');
    expect(findDemoUser(demoUsers, 'GMU21CS001', 'wrong')).toBeNull();
  });

  it('detects backend availability errors and keeps descriptive messages', () => {
    expect(isBackendUnavailable(new Error('Unable to reach the server. Please try again.'))).toBe(true);
    expect(isBackendUnavailable(new Error('Invalid email or password'))).toBe(false);
    expect(describeLoginError(new Error('Invalid email or password'))).toBe('Invalid email or password');
    expect(describeLoginError(new Error(''))).toBe('Login failed. Please try again.');
  });
});
