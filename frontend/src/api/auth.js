const UNREACHABLE_PATTERN = /unable to reach the server/i;

export function isBackendUnavailable(error) {
  return UNREACHABLE_PATTERN.test(String(error?.message || ''));
}

export function findDemoUser(users, identifier, password) {
  if (!Array.isArray(users)) return null;
  const normalized = String(identifier ?? '').trim().toLowerCase();
  if (!normalized) return null;
  return (
    users.find((user) => {
      if (!user) return false;
      const identifiers = [user.email, user.usn, user.employeeId]
        .filter(Boolean)
        .map((value) => String(value).toLowerCase());
      return identifiers.includes(normalized) && user.password === password;
    }) || null
  );
}

export function buildSessionUser(apiUser, identifier) {
  const role = String(apiUser?.role || '').trim().toLowerCase();
  return {
    id: apiUser?.id ?? null,
    email: apiUser?.email || String(identifier ?? '').trim(),
    role: role || 'student',
    name: apiUser?.fullName || apiUser?.name || 'GMU User',
  };
}

export function describeLoginError(error) {
  const message = String(error?.message || '').trim();
  if (!message) return 'Login failed. Please try again.';
  if (isBackendUnavailable(error)) return 'Unable to reach the server. Please try again.';
  return message;
}

/**
 * Authenticates against the backend. Mock users are only consulted when demo
 * mode is explicitly enabled AND the backend is unreachable. In live mode a
 * failed or unavailable backend never produces a session.
 */
export async function authenticate({ identifier, password, demoMode = false, demoUsers = [], request }) {
  try {
    const result = await request(identifier, password);
    return {
      success: true,
      user: buildSessionUser(result?.user, identifier),
      token: result?.token ?? null,
      demo: false,
    };
  } catch (error) {
    if (demoMode && isBackendUnavailable(error)) {
      const demoUser = findDemoUser(demoUsers, identifier, password);
      if (demoUser) {
        const { password: _password, ...safeUser } = demoUser;
        return { success: true, user: safeUser, token: null, demo: true };
      }
    }
    return { success: false, error: describeLoginError(error), token: null, demo: false };
  }
}
