/**
 * Cliente de autenticación multi-usuario y RBAC para el Panel de Administrador JAC Motors Venezuela.
 *
 * - Conecta con los endpoints del servidor Vite (/api/admin/*) con tokens de sesión,
 *   roles y permisos granulares cifrados con scrypt en `data/admin-auth.json`.
 * - Incluye respaldo local multi-usuario (SHA-256) por si corre como build estático offline.
 */

import {
  AdminPermission,
  AdminRole,
  getDefaultPermissionsForRole,
  normalizePermissions,
} from './adminRoles';

export interface AdminUserAccount {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  department?: string;
  role: AdminRole;
  permissions: AdminPermission[];
  active: boolean;
  createdAt: number;
  updatedAt: number;
  lastLoginAt?: number;
}

export interface AdminSessionUser {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  department?: string;
  role: AdminRole;
  permissions: AdminPermission[];
  expiresAt: number;
}

export interface AdminLoginResult {
  ok: boolean;
  user?: AdminSessionUser;
  error?: string;
  lockedSeconds?: number;
}

export interface CreateAdminUserPayload {
  username: string;
  displayName: string;
  email?: string;
  department?: string;
  password: string;
  role: AdminRole;
  permissions?: AdminPermission[];
  active?: boolean;
}

export interface UpdateAdminUserPayload {
  id: string;
  username?: string;
  displayName?: string;
  email?: string;
  department?: string;
  role?: AdminRole;
  permissions?: AdminPermission[];
  active?: boolean;
  newPassword?: string;
}

const SESSION_KEY = 'jac_admin_session_v2';
const FALLBACK_USERS_KEY = 'jac_admin_users_fallback_v2';
const FALLBACK_ATTEMPTS_KEY = 'jac_admin_fallback_attempts_v1';

const DEFAULT_OFFLINE_USERNAME = 'admin';
const DEFAULT_OFFLINE_SALT = 'jac-vzla-admin-2027';
const DEFAULT_OFFLINE_PASSWORD_PLAIN = 'JacAdmin2027!';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

interface StoredSession {
  token: string;
  user: AdminSessionUser;
  offline?: boolean;
}

interface FallbackStoredUser extends AdminUserAccount {
  salt: string;
  hashHex: string;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function hydrateSessionUser(
  raw: Partial<AdminUserAccount> & { username: string; displayName: string },
  expiresAt: number,
): AdminSessionUser {
  const role: AdminRole = raw.role || 'superadmin';
  return {
    id: raw.id || 'adm-root',
    username: raw.username,
    displayName: raw.displayName,
    email: raw.email,
    department: raw.department,
    role,
    permissions: normalizePermissions(role, raw.permissions),
    expiresAt,
  };
}

function readStoredSession(): StoredSession | null {
  try {
    const raw =
      sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed?.token || !parsed?.user?.username || !parsed?.user?.expiresAt) {
      return null;
    }
    if (Date.now() >= parsed.user.expiresAt) {
      clearStoredSession();
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredSession(session: StoredSession, remember: boolean) {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    const serialized = JSON.stringify(session);
    if (remember) {
      localStorage.setItem(SESSION_KEY, serialized);
    } else {
      sessionStorage.setItem(SESSION_KEY, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

function toPublicFallbackUser(u: FallbackStoredUser): AdminUserAccount {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    email: u.email,
    department: u.department,
    role: u.role,
    permissions: normalizePermissions(u.role, u.permissions),
    active: u.active,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
    lastLoginAt: u.lastLoginAt,
  };
}

async function loadFallbackUsers(): Promise<FallbackStoredUser[]> {
  try {
    const raw = localStorage.getItem(FALLBACK_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FallbackStoredUser[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore
  }
  const hashHex = await sha256Hex(`${DEFAULT_OFFLINE_SALT}:${DEFAULT_OFFLINE_PASSWORD_PLAIN}`);
  const now = Date.now();
  const seeded: FallbackStoredUser[] = [
    {
      id: 'adm-root',
      username: DEFAULT_OFFLINE_USERNAME,
      displayName: 'Administrador JAC',
      email: 'admin@jacvenezuela.com',
      department: 'Dirección General',
      role: 'superadmin',
      permissions: getDefaultPermissionsForRole('superadmin'),
      active: true,
      salt: DEFAULT_OFFLINE_SALT,
      hashHex,
      createdAt: now,
      updatedAt: now,
    },
  ];
  try {
    localStorage.setItem(FALLBACK_USERS_KEY, JSON.stringify(seeded));
  } catch {
    // Ignore
  }
  return seeded;
}

function saveFallbackUsers(users: FallbackStoredUser[]) {
  try {
    localStorage.setItem(FALLBACK_USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore
  }
}

function checkOfflineLockout(): { locked: boolean; secondsLeft: number } {
  try {
    const raw = localStorage.getItem(FALLBACK_ATTEMPTS_KEY);
    if (!raw) return { locked: false, secondsLeft: 0 };
    const state = JSON.parse(raw) as { count: number; lockedUntil: number };
    if (state.lockedUntil && Date.now() < state.lockedUntil) {
      return {
        locked: true,
        secondsLeft: Math.ceil((state.lockedUntil - Date.now()) / 1000),
      };
    }
  } catch {
    // Ignore
  }
  return { locked: false, secondsLeft: 0 };
}

function recordOfflineFailure(): { lockedSeconds?: number; remaining: number } {
  try {
    const raw = localStorage.getItem(FALLBACK_ATTEMPTS_KEY);
    const prev = raw
      ? (JSON.parse(raw) as { count: number; lockedUntil: number })
      : { count: 0, lockedUntil: 0 };
    const count = prev.lockedUntil && Date.now() >= prev.lockedUntil ? 1 : prev.count + 1;
    if (count >= 5) {
      localStorage.setItem(
        FALLBACK_ATTEMPTS_KEY,
        JSON.stringify({ count: 0, lockedUntil: Date.now() + 60_000 }),
      );
      return { lockedSeconds: 60, remaining: 0 };
    }
    localStorage.setItem(FALLBACK_ATTEMPTS_KEY, JSON.stringify({ count, lockedUntil: 0 }));
    return { remaining: 5 - count };
  } catch {
    return { remaining: 4 };
  }
}

function clearOfflineFailures() {
  try {
    localStorage.removeItem(FALLBACK_ATTEMPTS_KEY);
  } catch {
    // Ignore
  }
}

export async function verifyAdminSession(): Promise<AdminSessionUser | null> {
  const stored = readStoredSession();
  if (!stored) return null;

  if (stored.offline) {
    const users = await loadFallbackUsers();
    const match = users.find((u) => u.id === stored.user.id);
    if (!match || !match.active) {
      clearStoredSession();
      return null;
    }
    return hydrateSessionUser(match, stored.user.expiresAt);
  }

  try {
    const res = await fetch('/api/admin/session', {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${stored.token}`,
      },
    });
    if (res.status === 404) {
      return stored.user;
    }
    if (!res.ok) {
      clearStoredSession();
      return null;
    }
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: AdminUserAccount;
      expiresAt?: number;
    };
    if (!data.authenticated || !data.user) {
      clearStoredSession();
      return null;
    }
    const hydrated = hydrateSessionUser(data.user, data.expiresAt ?? stored.user.expiresAt);
    const remembered = Boolean(localStorage.getItem(SESSION_KEY));
    writeStoredSession({ ...stored, user: hydrated }, remembered);
    return hydrated;
  } catch {
    return stored.user;
  }
}

export async function loginAdminRequest(
  usernameInput: string,
  passwordInput: string,
  remember = false,
): Promise<AdminLoginResult> {
  const username = usernameInput.trim();
  const password = passwordInput;

  if (!username || !password) {
    return { ok: false, error: 'Ingresa tu usuario y contraseña administrativa.' };
  }

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });

    if (res.status !== 404) {
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        user?: AdminUserAccount;
        expiresAt?: number;
        error?: string;
        lockedSeconds?: number;
      };

      if (res.ok && data.ok && data.token && data.user) {
        const user = hydrateSessionUser(data.user, data.expiresAt ?? Date.now() + SESSION_TTL_MS);
        writeStoredSession({ token: data.token, user }, remember);
        return { ok: true, user };
      }

      return {
        ok: false,
        error: data.error || 'Credenciales administrativas incorrectas.',
        lockedSeconds: data.lockedSeconds,
      };
    }
  } catch {
    // Fall through to offline check
  }

  const lock = checkOfflineLockout();
  if (lock.locked) {
    return {
      ok: false,
      error: `Demasiados intentos fallidos. Intenta de nuevo en ${lock.secondsLeft}s.`,
      lockedSeconds: lock.secondsLeft,
    };
  }

  const users = await loadFallbackUsers();
  const norm = username.toLowerCase();
  const match = users.find(
    (u) =>
      u.username.toLowerCase() === norm ||
      (u.email && u.email.toLowerCase() === norm) ||
      `${u.username.toLowerCase()}@jacvenezuela.com` === norm,
  );
  const passOk = match ? (await sha256Hex(`${match.salt}:${password}`)) === match.hashHex : false;

  if (!match || !passOk) {
    const fail = recordOfflineFailure();
    if (fail.lockedSeconds) {
      return {
        ok: false,
        error: `Acceso bloqueado temporalmente por seguridad (${fail.lockedSeconds}s).`,
        lockedSeconds: fail.lockedSeconds,
      };
    }
    return {
      ok: false,
      error: `Usuario o contraseña incorrectos. Intentos restantes: ${fail.remaining}.`,
    };
  }

  if (!match.active) {
    return {
      ok: false,
      error: 'Tu cuenta administrativa está suspendida. Contacta al Super Administrador.',
    };
  }

  clearOfflineFailures();
  match.lastLoginAt = Date.now();
  saveFallbackUsers(users);
  const user = hydrateSessionUser(match, Date.now() + SESSION_TTL_MS);
  writeStoredSession(
    { token: `offline-${Date.now().toString(36)}`, user, offline: true },
    remember,
  );
  return { ok: true, user };
}

export async function logoutAdminRequest(): Promise<void> {
  const stored = readStoredSession();
  clearStoredSession();
  if (!stored || stored.offline) return;
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${stored.token}` },
    });
  } catch {
    // Ignore
  }
}

export async function changeAdminCredentialsRequest(payload: {
  currentPassword: string;
  newUsername?: string;
  newPassword: string;
}): Promise<{ ok: boolean; user?: AdminSessionUser; error?: string }> {
  const stored = readStoredSession();
  if (!stored) {
    return { ok: false, error: 'Tu sesión administrativa expiró. Inicia sesión nuevamente.' };
  }
  if (!payload.newPassword || payload.newPassword.length < 8) {
    return { ok: false, error: 'La nueva contraseña debe tener al menos 8 caracteres.' };
  }

  if (!stored.offline) {
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${stored.token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.status !== 404) {
        const data = (await res.json()) as {
          ok?: boolean;
          user?: AdminUserAccount;
          error?: string;
        };
        if (res.ok && data.ok && data.user) {
          const updatedUser = hydrateSessionUser(data.user, stored.user.expiresAt);
          const remembered = Boolean(localStorage.getItem(SESSION_KEY));
          writeStoredSession({ ...stored, user: updatedUser }, remembered);
          return { ok: true, user: updatedUser };
        }
        return { ok: false, error: data.error || 'No se pudieron actualizar las credenciales.' };
      }
    } catch {
      // Fall through to offline
    }
  }

  const users = await loadFallbackUsers();
  const target = users.find((u) => u.id === stored.user.id);
  if (!target) return { ok: false, error: 'Usuario no encontrado.' };
  const currentHash = await sha256Hex(`${target.salt}:${payload.currentPassword}`);
  if (currentHash !== target.hashHex) {
    return { ok: false, error: 'La contraseña actual es incorrecta.' };
  }
  const nextUsername = payload.newUsername?.trim() || target.username;
  if (
    users.some(
      (u) => u.id !== target.id && u.username.toLowerCase() === nextUsername.toLowerCase(),
    )
  ) {
    return { ok: false, error: `El usuario "${nextUsername}" ya existe.` };
  }
  target.username = nextUsername;
  target.salt = `jac-${Date.now().toString(36)}`;
  target.hashHex = await sha256Hex(`${target.salt}:${payload.newPassword}`);
  target.updatedAt = Date.now();
  saveFallbackUsers(users);
  const updatedUser = hydrateSessionUser(target, stored.user.expiresAt);
  const remembered = Boolean(localStorage.getItem(SESSION_KEY));
  writeStoredSession({ ...stored, user: updatedUser }, remembered);
  return { ok: true, user: updatedUser };
}

// =========================================================================
// GESTIÓN MULTI-USUARIO (RBAC) — REQUIERE PERMISO `users:manage`
// =========================================================================

export async function listAdminUsersRequest(): Promise<{
  ok: boolean;
  users?: AdminUserAccount[];
  error?: string;
}> {
  const stored = readStoredSession();
  if (!stored) return { ok: false, error: 'Sesión expirada.' };

  if (!stored.offline) {
    try {
      const res = await fetch(`/api/admin/users?t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        headers: { Authorization: `Bearer ${stored.token}` },
      });
      if (res.status !== 404) {
        const data = (await res.json()) as {
          ok?: boolean;
          users?: AdminUserAccount[];
          error?: string;
        };
        if (res.ok && data.ok && Array.isArray(data.users)) {
          return { ok: true, users: data.users };
        }
        return { ok: false, error: data.error || 'No se pudo cargar la lista de usuarios.' };
      }
    } catch {
      // Offline fallback
    }
  }

  const users = await loadFallbackUsers();
  return { ok: true, users: users.map(toPublicFallbackUser) };
}

export async function createAdminUserRequest(payload: CreateAdminUserPayload): Promise<{
  ok: boolean;
  user?: AdminUserAccount;
  users?: AdminUserAccount[];
  error?: string;
}> {
  const stored = readStoredSession();
  if (!stored) return { ok: false, error: 'Sesión expirada.' };

  if (!stored.offline) {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${stored.token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.status !== 404) {
        const data = (await res.json()) as {
          ok?: boolean;
          user?: AdminUserAccount;
          users?: AdminUserAccount[];
          error?: string;
        };
        if (res.ok && data.ok) {
          return { ok: true, user: data.user, users: data.users };
        }
        return { ok: false, error: data.error || 'No se pudo crear el usuario.' };
      }
    } catch {
      // Offline fallback
    }
  }

  const users = await loadFallbackUsers();
  const cleanUsername = payload.username.trim();
  if (cleanUsername.length < 3 || /\s/.test(cleanUsername)) {
    return { ok: false, error: 'El usuario debe tener al menos 3 caracteres sin espacios.' };
  }
  if (payload.password.length < 8) {
    return { ok: false, error: 'La contraseña debe tener al menos 8 caracteres.' };
  }
  if (users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
    return { ok: false, error: 'Ya existe un usuario con ese nombre de acceso.' };
  }
  const salt = `jac-${Date.now().toString(36)}`;
  const now = Date.now();
  const created: FallbackStoredUser = {
    id: `adm-${Date.now().toString(36)}`,
    username: cleanUsername,
    displayName: payload.displayName.trim(),
    email: payload.email?.trim() || undefined,
    department: payload.department?.trim() || undefined,
    role: payload.role,
    permissions: normalizePermissions(payload.role, payload.permissions),
    active: payload.active !== false,
    salt,
    hashHex: await sha256Hex(`${salt}:${payload.password}`),
    createdAt: now,
    updatedAt: now,
  };
  users.push(created);
  saveFallbackUsers(users);
  return { ok: true, user: toPublicFallbackUser(created), users: users.map(toPublicFallbackUser) };
}

export async function updateAdminUserRequest(payload: UpdateAdminUserPayload): Promise<{
  ok: boolean;
  user?: AdminUserAccount;
  users?: AdminUserAccount[];
  error?: string;
}> {
  const stored = readStoredSession();
  if (!stored) return { ok: false, error: 'Sesión expirada.' };

  if (!stored.offline) {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${stored.token}`,
        },
        body: JSON.stringify(payload),
      });
      if (res.status !== 404) {
        const data = (await res.json()) as {
          ok?: boolean;
          user?: AdminUserAccount;
          users?: AdminUserAccount[];
          error?: string;
        };
        if (res.ok && data.ok) {
          return { ok: true, user: data.user, users: data.users };
        }
        return { ok: false, error: data.error || 'No se pudo actualizar el usuario.' };
      }
    } catch {
      // Offline fallback
    }
  }

  const users = await loadFallbackUsers();
  const target = users.find((u) => u.id === payload.id);
  if (!target) return { ok: false, error: 'Usuario no encontrado.' };
  const nextRole = payload.role ?? target.role;
  const nextActive = typeof payload.active === 'boolean' ? payload.active : target.active;
  const activeSupers = users.filter((u) => u.role === 'superadmin' && u.active);
  if (
    target.role === 'superadmin' &&
    target.active &&
    (nextRole !== 'superadmin' || !nextActive) &&
    activeSupers.length <= 1
  ) {
    return { ok: false, error: 'Debe existir al menos un Super Administrador activo.' };
  }
  if (payload.username) target.username = payload.username.trim();
  if (payload.displayName) target.displayName = payload.displayName.trim();
  if (payload.email !== undefined) target.email = payload.email.trim() || undefined;
  if (payload.department !== undefined) target.department = payload.department.trim() || undefined;
  target.role = nextRole;
  target.permissions = normalizePermissions(nextRole, payload.permissions ?? target.permissions);
  target.active = nextActive;
  if (payload.newPassword && payload.newPassword.trim()) {
    if (payload.newPassword.length < 8) {
      return { ok: false, error: 'La nueva contraseña debe tener al menos 8 caracteres.' };
    }
    target.salt = `jac-${Date.now().toString(36)}`;
    target.hashHex = await sha256Hex(`${target.salt}:${payload.newPassword}`);
  }
  target.updatedAt = Date.now();
  saveFallbackUsers(users);
  return { ok: true, user: toPublicFallbackUser(target), users: users.map(toPublicFallbackUser) };
}

export async function deleteAdminUserRequest(id: string): Promise<{
  ok: boolean;
  users?: AdminUserAccount[];
  error?: string;
}> {
  const stored = readStoredSession();
  if (!stored) return { ok: false, error: 'Sesión expirada.' };

  if (!stored.offline) {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${stored.token}`,
        },
        body: JSON.stringify({ id }),
      });
      if (res.status !== 404) {
        const data = (await res.json()) as {
          ok?: boolean;
          users?: AdminUserAccount[];
          error?: string;
        };
        if (res.ok && data.ok) {
          return { ok: true, users: data.users };
        }
        return { ok: false, error: data.error || 'No se pudo eliminar el usuario.' };
      }
    } catch {
      // Offline fallback
    }
  }

  const users = await loadFallbackUsers();
  const target = users.find((u) => u.id === id);
  if (!target) return { ok: false, error: 'Usuario no encontrado.' };
  if (target.id === stored.user.id) {
    return { ok: false, error: 'No puedes eliminar tu propia cuenta activa.' };
  }
  const activeSupers = users.filter((u) => u.role === 'superadmin' && u.active);
  if (target.role === 'superadmin' && target.active && activeSupers.length <= 1) {
    return { ok: false, error: 'No se puede eliminar al último Super Administrador activo.' };
  }
  const remaining = users.filter((u) => u.id !== id);
  saveFallbackUsers(remaining);
  return { ok: true, users: remaining.map(toPublicFallbackUser) };
}
