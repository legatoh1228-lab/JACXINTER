import crypto from 'crypto';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import type { Plugin } from 'vite';

interface SharedStorePayload {
  updatedAt: number;
  updatedBy?: string;
  data: Record<string, unknown>;
}

type AdminRole =
  | 'superadmin'
  | 'gerente'
  | 'editor_catalogo'
  | 'coordinador_citas'
  | 'auditor';

type AdminPermission =
  | 'catalog:view'
  | 'catalog:edit'
  | 'plans:view'
  | 'plans:edit'
  | 'config:edit'
  | 'citas:manage'
  | 'backup:manage'
  | 'users:manage';

interface StoredAdminUser {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  department?: string;
  role: AdminRole;
  permissions: AdminPermission[];
  active: boolean;
  salt: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
  lastLoginAt?: number;
}

interface StoredAdminAuthV2 {
  version: 2;
  users: StoredAdminUser[];
}

interface PublicAdminUser {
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

interface ActiveAdminSession {
  token: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

const DEFAULT_ADMIN_USERNAME = 'admin';
const DEFAULT_ADMIN_DISPLAY_NAME = 'Administrador JAC';
const DEFAULT_ADMIN_EMAIL = 'admin@jacvenezuela.com';
const DEFAULT_ADMIN_PASSWORD = process.env.JAC_ADMIN_PASSWORD || 'JacAdmin2027!';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000; // 60 seconds

const ROLE_DEFAULT_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  superadmin: [
    'catalog:view',
    'catalog:edit',
    'plans:view',
    'plans:edit',
    'config:edit',
    'citas:manage',
    'backup:manage',
    'users:manage',
  ],
  gerente: [
    'catalog:view',
    'catalog:edit',
    'plans:view',
    'plans:edit',
    'config:edit',
    'citas:manage',
    'backup:manage',
  ],
  editor_catalogo: ['catalog:view', 'catalog:edit', 'plans:view', 'plans:edit'],
  coordinador_citas: ['catalog:view', 'citas:manage'],
  auditor: ['catalog:view', 'plans:view'],
};

const VALID_ROLES = new Set<AdminRole>(Object.keys(ROLE_DEFAULT_PERMISSIONS) as AdminRole[]);
const VALID_PERMISSIONS = new Set<AdminPermission>(ROLE_DEFAULT_PERMISSIONS.superadmin);

function normalizeRole(role: unknown): AdminRole {
  if (typeof role === 'string' && VALID_ROLES.has(role as AdminRole)) {
    return role as AdminRole;
  }
  return 'auditor';
}

function normalizePermissions(role: AdminRole, incoming?: unknown): AdminPermission[] {
  if (role === 'superadmin') return [...ROLE_DEFAULT_PERMISSIONS.superadmin];
  const rawList = Array.isArray(incoming)
    ? incoming.filter((p): p is AdminPermission => VALID_PERMISSIONS.has(p as AdminPermission))
    : [];
  const next = Array.from(
    new Set(rawList.length > 0 ? rawList : ROLE_DEFAULT_PERMISSIONS[role]),
  );
  if (next.includes('catalog:edit') && !next.includes('catalog:view')) next.push('catalog:view');
  if (next.includes('plans:edit') && !next.includes('plans:view')) next.push('plans:view');
  return next.length > 0 ? next : ['catalog:view'];
}

function toPublicUser(u: StoredAdminUser): PublicAdminUser {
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

function userHasPermission(user: StoredAdminUser, perm: AdminPermission): boolean {
  if (!user.active) return false;
  if (user.role === 'superadmin') return true;
  return user.permissions.includes(perm);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPasswordHash(password: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(JSON.stringify(body));
}

function getBearerToken(req: IncomingMessage): string | null {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim() || null;
  }
  const alt = req.headers['x-admin-token'];
  if (typeof alt === 'string' && alt.trim()) {
    return alt.trim();
  }
  return null;
}

function getClientKey(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'local';
}

function readJsonBody(req: IncomingMessage, maxBytes = 25 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

export function portalSyncPlugin(rootDir: string): Plugin {
  const dataDir = path.resolve(rootDir, 'data');
  const storeFile = path.resolve(dataDir, 'portal-store.json');
  const adminAuthFile = path.resolve(dataDir, 'admin-auth.json');
  const sseClients = new Set<ServerResponse>();
  const activeSessions = new Map<string, ActiveAdminSession>();
  const failedAttempts = new Map<string, { count: number; lockedUntil: number }>();

  const saveAdminAuth = (record: StoredAdminAuthV2) => {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const tmpFile = `${adminAuthFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(record, null, 2), 'utf-8');
    fs.renameSync(tmpFile, adminAuthFile);
  };

  const ensureAdminAuth = (): StoredAdminAuthV2 => {
    try {
      if (fs.existsSync(adminAuthFile)) {
        const raw = fs.readFileSync(adminAuthFile, 'utf-8');
        if (raw.trim()) {
          const parsed = JSON.parse(raw) as Partial<StoredAdminAuthV2> & {
            username?: string;
            displayName?: string;
            salt?: string;
            passwordHash?: string;
            updatedAt?: number;
          };
          if (parsed.version === 2 && Array.isArray(parsed.users) && parsed.users.length > 0) {
            return { version: 2, users: parsed.users };
          }
          // Migrate legacy v1 single-user auth file to v2 multi-user store seamlessly
          if (parsed.username && parsed.salt && parsed.passwordHash) {
            const migrated: StoredAdminAuthV2 = {
              version: 2,
              users: [
                {
                  id: 'adm-root',
                  username: parsed.username,
                  displayName: parsed.displayName || DEFAULT_ADMIN_DISPLAY_NAME,
                  email: `${parsed.username}@jacvenezuela.com`,
                  department: 'Dirección General',
                  role: 'superadmin',
                  permissions: [...ROLE_DEFAULT_PERMISSIONS.superadmin],
                  active: true,
                  salt: parsed.salt,
                  passwordHash: parsed.passwordHash,
                  createdAt: parsed.updatedAt || Date.now(),
                  updatedAt: parsed.updatedAt || Date.now(),
                },
              ],
            };
            saveAdminAuth(migrated);
            return migrated;
          }
        }
      }
    } catch {
      // Recreate default if corrupted
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const now = Date.now();
    const created: StoredAdminAuthV2 = {
      version: 2,
      users: [
        {
          id: 'adm-root',
          username: DEFAULT_ADMIN_USERNAME,
          displayName: DEFAULT_ADMIN_DISPLAY_NAME,
          email: DEFAULT_ADMIN_EMAIL,
          department: 'Dirección General',
          role: 'superadmin',
          permissions: [...ROLE_DEFAULT_PERMISSIONS.superadmin],
          active: true,
          salt,
          passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD, salt),
          createdAt: now,
          updatedAt: now,
        },
      ],
    };
    saveAdminAuth(created);
    return created;
  };

  const revokeSessionsForUser = (userId: string, exceptToken?: string) => {
    for (const [token, sess] of activeSessions) {
      if (sess.userId === userId && token !== exceptToken) {
        activeSessions.delete(token);
      }
    }
  };

  const validateSession = (
    req: IncomingMessage,
  ): { session: ActiveAdminSession; user: StoredAdminUser; store: StoredAdminAuthV2 } | null => {
    const token = getBearerToken(req);
    if (!token) return null;
    const session = activeSessions.get(token);
    if (!session) return null;
    if (Date.now() >= session.expiresAt) {
      activeSessions.delete(token);
      return null;
    }
    const store = ensureAdminAuth();
    const user = store.users.find((u) => u.id === session.userId);
    if (!user || !user.active) {
      activeSessions.delete(token);
      return null;
    }
    return { session, user, store };
  };

  const loadStore = (): SharedStorePayload | null => {
    try {
      if (!fs.existsSync(storeFile)) return null;
      const raw = fs.readFileSync(storeFile, 'utf-8');
      if (!raw.trim()) return null;
      return JSON.parse(raw) as SharedStorePayload;
    } catch {
      return null;
    }
  };

  const saveStore = (payload: SharedStorePayload) => {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const tmpFile = `${storeFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf-8');
    fs.renameSync(tmpFile, storeFile);
  };

  const broadcastUpdate = (payload: SharedStorePayload) => {
    const frame = `event: state-update\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(frame);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  const createMiddleware = () => {
    return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
      const urlPath = (req.url || '').split('?')[0];

      if (urlPath.startsWith('/api/admin/') && req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Token');
        res.end();
        return;
      }

      if (urlPath === '/api/admin/session' && req.method === 'GET') {
        const ctx = validateSession(req);
        if (!ctx) {
          sendJson(res, 200, { authenticated: false });
          return;
        }
        sendJson(res, 200, {
          authenticated: true,
          user: toPublicUser(ctx.user),
          expiresAt: ctx.session.expiresAt,
        });
        return;
      }

      if (urlPath === '/api/admin/login' && req.method === 'POST') {
        const clientKey = getClientKey(req);
        const tracker = failedAttempts.get(clientKey);
        if (tracker && tracker.lockedUntil > Date.now()) {
          const lockedSeconds = Math.ceil((tracker.lockedUntil - Date.now()) / 1000);
          sendJson(res, 429, {
            ok: false,
            lockedSeconds,
            error: `Demasiados intentos fallidos. Intenta de nuevo en ${lockedSeconds}s.`,
          });
          return;
        }

        try {
          const rawBody = await readJsonBody(req, 64 * 1024);
          const parsed = JSON.parse(rawBody) as { username?: string; password?: string };
          const usernameInput = String(parsed?.username ?? '').trim().toLowerCase();
          const password = String(parsed?.password ?? '');
          const store = ensureAdminAuth();

          const matchedUser = store.users.find(
            (u) =>
              u.username.toLowerCase() === usernameInput ||
              (u.email && u.email.toLowerCase() === usernameInput) ||
              `${u.username.toLowerCase()}@jacvenezuela.com` === usernameInput,
          );

          const passMatches =
            matchedUser !== undefined &&
            verifyPasswordHash(password, matchedUser.salt, matchedUser.passwordHash);

          if (!matchedUser || !passMatches) {
            const nextCount =
              tracker && tracker.lockedUntil <= Date.now() ? 1 : (tracker?.count ?? 0) + 1;
            if (nextCount >= MAX_FAILED_ATTEMPTS) {
              failedAttempts.set(clientKey, {
                count: 0,
                lockedUntil: Date.now() + LOCKOUT_MS,
              });
              const lockedSeconds = Math.ceil(LOCKOUT_MS / 1000);
              sendJson(res, 429, {
                ok: false,
                lockedSeconds,
                error: `Acceso bloqueado temporalmente por seguridad (${lockedSeconds}s).`,
              });
              return;
            }
            failedAttempts.set(clientKey, { count: nextCount, lockedUntil: 0 });
            sendJson(res, 401, {
              ok: false,
              error: `Usuario o contraseña incorrectos. Intentos restantes: ${MAX_FAILED_ATTEMPTS - nextCount}.`,
            });
            return;
          }

          if (!matchedUser.active) {
            sendJson(res, 403, {
              ok: false,
              error:
                'Tu cuenta administrativa está suspendida. Contacta al Super Administrador.',
            });
            return;
          }

          failedAttempts.delete(clientKey);
          const now = Date.now();
          matchedUser.lastLoginAt = now;
          saveAdminAuth(store);

          const token = crypto.randomBytes(32).toString('hex');
          const session: ActiveAdminSession = {
            token,
            userId: matchedUser.id,
            createdAt: now,
            expiresAt: now + SESSION_TTL_MS,
          };
          activeSessions.set(token, session);

          sendJson(res, 200, {
            ok: true,
            token,
            user: toPublicUser(matchedUser),
            expiresAt: session.expiresAt,
          });
        } catch {
          sendJson(res, 400, { ok: false, error: 'Solicitud de inicio de sesión inválida.' });
        }
        return;
      }

      if (urlPath === '/api/admin/logout' && req.method === 'POST') {
        const token = getBearerToken(req);
        if (token) activeSessions.delete(token);
        sendJson(res, 200, { ok: true });
        return;
      }

      if (urlPath === '/api/admin/change-password' && req.method === 'POST') {
        const ctx = validateSession(req);
        if (!ctx) {
          sendJson(res, 401, {
            ok: false,
            error: 'Sesión administrativa no autorizada o expirada.',
          });
          return;
        }
        try {
          const rawBody = await readJsonBody(req, 64 * 1024);
          const parsed = JSON.parse(rawBody) as {
            currentPassword?: string;
            newUsername?: string;
            newPassword?: string;
          };
          const currentPassword = String(parsed?.currentPassword ?? '');
          const newPassword = String(parsed?.newPassword ?? '');
          const newUsername = String(parsed?.newUsername ?? '').trim();

          if (newPassword.length < 8) {
            sendJson(res, 400, {
              ok: false,
              error: 'La nueva contraseña debe tener al menos 8 caracteres.',
            });
            return;
          }

          if (!verifyPasswordHash(currentPassword, ctx.user.salt, ctx.user.passwordHash)) {
            sendJson(res, 401, {
              ok: false,
              error: 'La contraseña actual ingresada es incorrecta.',
            });
            return;
          }

          if (newUsername) {
            const conflict = ctx.store.users.find(
              (u) =>
                u.id !== ctx.user.id &&
                u.username.toLowerCase() === newUsername.toLowerCase(),
            );
            if (conflict) {
              sendJson(res, 409, {
                ok: false,
                error: `El usuario "${newUsername}" ya está registrado.`,
              });
              return;
            }
            ctx.user.username = newUsername;
          }

          const nextSalt = crypto.randomBytes(16).toString('hex');
          ctx.user.salt = nextSalt;
          ctx.user.passwordHash = hashPassword(newPassword, nextSalt);
          ctx.user.updatedAt = Date.now();
          saveAdminAuth(ctx.store);
          revokeSessionsForUser(ctx.user.id, ctx.session.token);

          sendJson(res, 200, {
            ok: true,
            user: toPublicUser(ctx.user),
          });
        } catch {
          sendJson(res, 400, { ok: false, error: 'Error al procesar cambio de contraseña.' });
        }
        return;
      }

      if (urlPath === '/api/admin/users' && req.method === 'GET') {
        const ctx = validateSession(req);
        if (!ctx) {
          sendJson(res, 401, { ok: false, error: 'No autenticado.' });
          return;
        }
        if (!userHasPermission(ctx.user, 'users:manage')) {
          sendJson(res, 403, {
            ok: false,
            error: 'No tienes permisos para administrar usuarios.',
          });
          return;
        }
        sendJson(res, 200, {
          ok: true,
          users: ctx.store.users.map(toPublicUser),
        });
        return;
      }

      if (urlPath === '/api/admin/users' && req.method === 'POST') {
        const ctx = validateSession(req);
        if (!ctx) {
          sendJson(res, 401, { ok: false, error: 'No autenticado.' });
          return;
        }
        if (!userHasPermission(ctx.user, 'users:manage')) {
          sendJson(res, 403, {
            ok: false,
            error: 'Solo un Super Administrador puede crear usuarios.',
          });
          return;
        }
        try {
          const rawBody = await readJsonBody(req, 64 * 1024);
          const parsed = JSON.parse(rawBody) as {
            username?: string;
            displayName?: string;
            email?: string;
            department?: string;
            password?: string;
            role?: AdminRole;
            permissions?: AdminPermission[];
            active?: boolean;
          };
          const username = String(parsed?.username ?? '').trim();
          const displayName = String(parsed?.displayName ?? '').trim();
          const password = String(parsed?.password ?? '');
          const email = String(parsed?.email ?? '').trim() || undefined;
          const department = String(parsed?.department ?? '').trim() || undefined;

          if (!username || username.length < 3 || /\s/.test(username)) {
            sendJson(res, 400, {
              ok: false,
              error: 'El usuario debe tener al menos 3 caracteres y no contener espacios.',
            });
            return;
          }
          if (!displayName) {
            sendJson(res, 400, {
              ok: false,
              error: 'Ingresa el nombre completo del usuario.',
            });
            return;
          }
          if (password.length < 8) {
            sendJson(res, 400, {
              ok: false,
              error: 'La contraseña debe tener al menos 8 caracteres.',
            });
            return;
          }

          const duplicate = ctx.store.users.find(
            (u) =>
              u.username.toLowerCase() === username.toLowerCase() ||
              (email && u.email && u.email.toLowerCase() === email.toLowerCase()),
          );
          if (duplicate) {
            sendJson(res, 409, {
              ok: false,
              error: 'Ya existe un usuario con ese nombre de acceso o correo.',
            });
            return;
          }

          const role = normalizeRole(parsed.role);
          const permissions = normalizePermissions(role, parsed.permissions);
          const salt = crypto.randomBytes(16).toString('hex');
          const now = Date.now();
          const newUser: StoredAdminUser = {
            id: `adm-${crypto.randomBytes(6).toString('hex')}`,
            username,
            displayName,
            email,
            department,
            role,
            permissions,
            active: parsed.active !== false,
            salt,
            passwordHash: hashPassword(password, salt),
            createdAt: now,
            updatedAt: now,
          };

          ctx.store.users.push(newUser);
          saveAdminAuth(ctx.store);
          sendJson(res, 201, {
            ok: true,
            user: toPublicUser(newUser),
            users: ctx.store.users.map(toPublicUser),
          });
        } catch {
          sendJson(res, 400, { ok: false, error: 'Datos inválidos para crear usuario.' });
        }
        return;
      }

      if (urlPath === '/api/admin/users' && req.method === 'PUT') {
        const ctx = validateSession(req);
        if (!ctx) {
          sendJson(res, 401, { ok: false, error: 'No autenticado.' });
          return;
        }
        if (!userHasPermission(ctx.user, 'users:manage')) {
          sendJson(res, 403, {
            ok: false,
            error: 'No tienes permisos para modificar usuarios.',
          });
          return;
        }
        try {
          const rawBody = await readJsonBody(req, 64 * 1024);
          const parsed = JSON.parse(rawBody) as {
            id?: string;
            username?: string;
            displayName?: string;
            email?: string;
            department?: string;
            role?: AdminRole;
            permissions?: AdminPermission[];
            active?: boolean;
            newPassword?: string;
          };
          const target = ctx.store.users.find((u) => u.id === parsed?.id);
          if (!target) {
            sendJson(res, 404, { ok: false, error: 'Usuario no encontrado.' });
            return;
          }

          const nextRole = parsed.role ? normalizeRole(parsed.role) : target.role;
          const nextActive = typeof parsed.active === 'boolean' ? parsed.active : target.active;

          // Prevent removing/suspending the last active Super Admin
          const activeSuperAdmins = ctx.store.users.filter(
            (u) => u.role === 'superadmin' && u.active,
          );
          if (
            target.role === 'superadmin' &&
            target.active &&
            (nextRole !== 'superadmin' || !nextActive) &&
            activeSuperAdmins.length <= 1
          ) {
            sendJson(res, 400, {
              ok: false,
              error:
                'Debe existir al menos un Super Administrador activo en el sistema.',
            });
            return;
          }

          if (parsed.username !== undefined) {
            const cleanUsername = String(parsed.username).trim();
            if (cleanUsername.length < 3 || /\s/.test(cleanUsername)) {
              sendJson(res, 400, {
                ok: false,
                error: 'El usuario debe tener al menos 3 caracteres sin espacios.',
              });
              return;
            }
            const conflict = ctx.store.users.find(
              (u) =>
                u.id !== target.id &&
                u.username.toLowerCase() === cleanUsername.toLowerCase(),
            );
            if (conflict) {
              sendJson(res, 409, {
                ok: false,
                error: `El usuario "${cleanUsername}" ya existe.`,
              });
              return;
            }
            target.username = cleanUsername;
          }

          if (parsed.displayName !== undefined && String(parsed.displayName).trim()) {
            target.displayName = String(parsed.displayName).trim();
          }
          if (parsed.email !== undefined) {
            target.email = String(parsed.email).trim() || undefined;
          }
          if (parsed.department !== undefined) {
            target.department = String(parsed.department).trim() || undefined;
          }

          target.role = nextRole;
          target.permissions = normalizePermissions(
            nextRole,
            parsed.permissions ?? target.permissions,
          );
          target.active = nextActive;

          if (parsed.newPassword && parsed.newPassword.trim()) {
            if (parsed.newPassword.length < 8) {
              sendJson(res, 400, {
                ok: false,
                error: 'La nueva contraseña debe tener al menos 8 caracteres.',
              });
              return;
            }
            const nextSalt = crypto.randomBytes(16).toString('hex');
            target.salt = nextSalt;
            target.passwordHash = hashPassword(parsed.newPassword, nextSalt);
            revokeSessionsForUser(target.id, target.id === ctx.user.id ? ctx.session.token : undefined);
          }

          if (!target.active) {
            revokeSessionsForUser(target.id);
          }

          target.updatedAt = Date.now();
          saveAdminAuth(ctx.store);

          sendJson(res, 200, {
            ok: true,
            user: toPublicUser(target),
            users: ctx.store.users.map(toPublicUser),
          });
        } catch {
          sendJson(res, 400, { ok: false, error: 'Error al actualizar el usuario.' });
        }
        return;
      }

      if (urlPath === '/api/admin/users' && req.method === 'DELETE') {
        const ctx = validateSession(req);
        if (!ctx) {
          sendJson(res, 401, { ok: false, error: 'No autenticado.' });
          return;
        }
        if (!userHasPermission(ctx.user, 'users:manage')) {
          sendJson(res, 403, {
            ok: false,
            error: 'No tienes permisos para eliminar usuarios.',
          });
          return;
        }
        try {
          const rawBody = await readJsonBody(req, 32 * 1024);
          const parsed = JSON.parse(rawBody) as { id?: string };
          const target = ctx.store.users.find((u) => u.id === parsed?.id);
          if (!target) {
            sendJson(res, 404, { ok: false, error: 'Usuario no encontrado.' });
            return;
          }
          if (target.id === ctx.user.id) {
            sendJson(res, 400, {
              ok: false,
              error: 'No puedes eliminar tu propia cuenta mientras tienes sesión activa.',
            });
            return;
          }
          const activeSuperAdmins = ctx.store.users.filter(
            (u) => u.role === 'superadmin' && u.active,
          );
          if (target.role === 'superadmin' && target.active && activeSuperAdmins.length <= 1) {
            sendJson(res, 400, {
              ok: false,
              error: 'No se puede eliminar al último Super Administrador activo.',
            });
            return;
          }

          ctx.store.users = ctx.store.users.filter((u) => u.id !== target.id);
          saveAdminAuth(ctx.store);
          revokeSessionsForUser(target.id);

          sendJson(res, 200, {
            ok: true,
            users: ctx.store.users.map(toPublicUser),
          });
        } catch {
          sendJson(res, 400, { ok: false, error: 'Error al eliminar usuario.' });
        }
        return;
      }

      if (urlPath === '/api/portal-state' && req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.end();
        return;
      }

      if (urlPath === '/api/portal-state' && req.method === 'GET') {
        res.setHeader('X-Portal-SSE', '1');
        res.setHeader('Access-Control-Expose-Headers', 'X-Portal-SSE');
        const stored = loadStore();
        sendJson(res, 200, stored ?? { updatedAt: 0, data: null });
        return;
      }

      if (urlPath === '/api/portal-state' && req.method === 'POST') {
        try {
          const rawBody = await readJsonBody(req);
          const parsed = JSON.parse(rawBody) as {
            data?: Record<string, unknown>;
            updatedBy?: string;
          };
          if (!parsed || typeof parsed.data !== 'object' || parsed.data === null) {
            sendJson(res, 400, { error: 'Invalid payload' });
            return;
          }
          // Reject stale pre-v7 browser tabs so old catalogs cannot overwrite the store
          const incomingVersion = Number(
            (parsed.data as Record<string, unknown>).catalogSchemaVersion ?? 0,
          );
          if (incomingVersion < 7) {
            sendJson(res, 200, { ok: true, ignoredStale: true });
            return;
          }
          const existing = loadStore();
          const existingVersion = Number(
            (existing?.data as Record<string, unknown> | undefined)?.catalogSchemaVersion ?? 0,
          );
          const mergedData = {
            ...(existingVersion >= 7 ? (existing?.data ?? {}) : {}),
            ...parsed.data,
          };
          const nextPayload: SharedStorePayload = {
            updatedAt: Date.now(),
            updatedBy: parsed.updatedBy,
            data: mergedData,
          };
          saveStore(nextPayload);
          broadcastUpdate(nextPayload);
          sendJson(res, 200, { ok: true, updatedAt: nextPayload.updatedAt });
        } catch (err) {
          sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Failed to save state',
          });
        }
        return;
      }

      if (urlPath === '/api/portal-events' && req.method === 'GET') {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders?.();
        res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

        sseClients.add(res);

        const heartbeat = setInterval(() => {
          try {
            res.write(': ping\n\n');
          } catch {
            clearInterval(heartbeat);
            sseClients.delete(res);
          }
        }, 25000);

        req.on('close', () => {
          clearInterval(heartbeat);
          sseClients.delete(res);
        });
        return;
      }

      next();
    };
  };

  return {
    name: 'jac-portal-realtime-sync',
    configureServer(server) {
      server.middlewares.use(createMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createMiddleware());
    },
  };
}
