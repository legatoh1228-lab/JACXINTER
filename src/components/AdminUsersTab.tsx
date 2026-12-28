import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AdminUserAccount,
  createAdminUserRequest,
  deleteAdminUserRequest,
  listAdminUsersRequest,
  updateAdminUserRequest,
} from '../utils/adminAuth';
import {
  ADMIN_ROLE_MAP,
  ADMIN_ROLES,
  AdminPermission,
  AdminRole,
  ALL_ADMIN_PERMISSIONS,
  getDefaultPermissionsForRole,
  normalizePermissions,
} from '../utils/adminRoles';

interface AdminUsersTabProps {
  showToast: (text: string, type?: 'ok' | 'err') => void;
}

function formatShortDate(ts?: number): string {
  if (!ts) return 'Sin ingresos aún';
  return new Date(ts).toLocaleString('es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AdminUsersTab({ showToast }: AdminUsersTabProps) {
  const { adminSession, refreshAdminSession } = useApp();

  const [users, setUsers] = useState<AdminUserAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | AdminRole>('all');

  // Create / Edit User Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserAccount | null>(null);
  const [uDisplayName, setUDisplayName] = useState('');
  const [uUsername, setUUsername] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uDepartment, setUDepartment] = useState('');
  const [uPassword, setUPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [uRole, setURole] = useState<AdminRole>('editor_catalogo');
  const [uPermissions, setUPermissions] = useState<AdminPermission[]>(
    getDefaultPermissionsForRole('editor_catalogo'),
  );
  const [uActive, setUActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await listAdminUsersRequest();
      if (res.ok && res.users) {
        setUsers(res.users);
      } else {
        setLoadError(res.error || 'No se pudo cargar la lista de usuarios.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase().trim();
    return users.filter((u) => {
      const roleOk = roleFilter === 'all' || u.role === roleFilter;
      const qOk =
        !q ||
        u.displayName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.email?.toLowerCase().includes(q) ?? false) ||
        (u.department?.toLowerCase().includes(q) ?? false);
      return roleOk && qOk;
    });
  }, [users, search, roleFilter]);

  const activeCount = users.filter((u) => u.active).length;
  const superAdminCount = users.filter((u) => u.role === 'superadmin' && u.active).length;

  const openCreateModal = () => {
    setEditingUser(null);
    setUDisplayName('');
    setUUsername('');
    setUEmail('');
    setUDepartment('');
    setUPassword('');
    setShowPass(false);
    setURole('editor_catalogo');
    setUPermissions(getDefaultPermissionsForRole('editor_catalogo'));
    setUActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (user: AdminUserAccount) => {
    setEditingUser(user);
    setUDisplayName(user.displayName);
    setUUsername(user.username);
    setUEmail(user.email || '');
    setUDepartment(user.department || '');
    setUPassword('');
    setShowPass(false);
    setURole(user.role);
    setUPermissions(normalizePermissions(user.role, user.permissions));
    setUActive(user.active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSelectRole = (nextRole: AdminRole) => {
    setURole(nextRole);
    setUPermissions(getDefaultPermissionsForRole(nextRole));
  };

  const togglePermission = (perm: AdminPermission) => {
    if (uRole === 'superadmin') return; // Super Admin siempre tiene todos los permisos
    setUPermissions((prev) => {
      const has = prev.includes(perm);
      let next = has ? prev.filter((p) => p !== perm) : [...prev, perm];
      if (perm === 'catalog:edit' && !has && !next.includes('catalog:view')) {
        next.push('catalog:view');
      }
      if (perm === 'plans:edit' && !has && !next.includes('plans:view')) {
        next.push('plans:view');
      }
      if (perm === 'catalog:view' && has) {
        next = next.filter((p) => p !== 'catalog:edit');
      }
      if (perm === 'plans:view' && has) {
        next = next.filter((p) => p !== 'plans:edit');
      }
      return next;
    });
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = uDisplayName.trim();
    const cleanUser = uUsername.trim();
    if (!cleanName) {
      setFormError('Ingresa el nombre completo del usuario.');
      return;
    }
    if (cleanUser.length < 3 || /\s/.test(cleanUser)) {
      setFormError('El usuario debe tener al menos 3 caracteres y no contener espacios.');
      return;
    }
    if (!editingUser && uPassword.length < 8) {
      setFormError('La contraseña inicial debe tener al menos 8 caracteres.');
      return;
    }
    if (editingUser && uPassword.trim() && uPassword.length < 8) {
      setFormError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (uPermissions.length === 0) {
      setFormError('Selecciona al menos un permiso para el usuario.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const res = await updateAdminUserRequest({
          id: editingUser.id,
          username: cleanUser,
          displayName: cleanName,
          email: uEmail.trim(),
          department: uDepartment.trim(),
          role: uRole,
          permissions: uPermissions,
          active: uActive,
          newPassword: uPassword.trim() || undefined,
        });
        if (!res.ok) {
          setFormError(res.error || 'No se pudo actualizar el usuario.');
          return;
        }
        if (res.users) setUsers(res.users);
        if (editingUser.id === adminSession?.id) {
          await refreshAdminSession();
        }
        setModalOpen(false);
        showToast(`Usuario "${cleanName}" actualizado correctamente.`);
      } else {
        const res = await createAdminUserRequest({
          username: cleanUser,
          displayName: cleanName,
          email: uEmail.trim() || undefined,
          department: uDepartment.trim() || undefined,
          password: uPassword,
          role: uRole,
          permissions: uPermissions,
          active: uActive,
        });
        if (!res.ok) {
          setFormError(res.error || 'No se pudo crear el usuario.');
          return;
        }
        if (res.users) setUsers(res.users);
        setModalOpen(false);
        showToast(
          `Usuario "${cleanName}" (@${cleanUser}) creado con nivel ${ADMIN_ROLE_MAP[uRole].label}.`,
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user: AdminUserAccount) => {
    const res = await updateAdminUserRequest({
      id: user.id,
      active: !user.active,
    });
    if (!res.ok) {
      showToast(res.error || 'No se pudo cambiar el estado del usuario.', 'err');
      return;
    }
    if (res.users) setUsers(res.users);
    showToast(
      user.active
        ? `Cuenta "${user.username}" suspendida (sesiones cerradas).`
        : `Cuenta "${user.username}" reactivada.`,
    );
  };

  const handleDeleteUser = async (user: AdminUserAccount) => {
    const ok = window.confirm(
      `¿Eliminar definitivamente la cuenta "${user.displayName}" (@${user.username})? Esta acción revocará su acceso de inmediato.`,
    );
    if (!ok) return;
    const res = await deleteAdminUserRequest(user.id);
    if (!res.ok) {
      showToast(res.error || 'No se pudo eliminar el usuario.', 'err');
      return;
    }
    if (res.users) setUsers(res.users);
    showToast(`Usuario "@${user.username}" eliminado del sistema.`);
  };

  return (
    <section className="flex flex-col gap-5 jac-fade-up">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-gray-200/80 p-4 shadow-xs">
          <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-gray-400 block">
            Usuarios Registrados
          </span>
          <span className="text-2xl font-extrabold text-[#11181C] font-mono mt-1 block">
            {users.length}
          </span>
        </div>
        <div className="rounded-2xl bg-white border border-gray-200/80 p-4 shadow-xs">
          <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-gray-400 block">
            Cuentas Activas
          </span>
          <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
            {activeCount}
          </span>
        </div>
        <div className="rounded-2xl bg-white border border-gray-200/80 p-4 shadow-xs">
          <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-gray-400 block">
            Super Administradores
          </span>
          <span className="text-2xl font-extrabold text-[#9A742B] dark:text-[#DFC48F] font-mono mt-1 block">
            {superAdminCount}
          </span>
        </div>
        <div className="rounded-2xl bg-white border border-gray-200/80 p-4 shadow-xs">
          <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-gray-400 block">
            Niveles de Acceso
          </span>
          <span className="text-2xl font-extrabold text-[#2898BA] font-mono mt-1 block">
            {ADMIN_ROLES.length} roles
          </span>
        </div>
      </div>

      {/* Role Reference Strip */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-5 sm:p-6 flex flex-col gap-3.5">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#2898BA]" />
          <h3 className="text-sm font-extrabold text-[#11181C]">
            Niveles de Acceso Disponibles (RBAC Corporativo)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
          {ADMIN_ROLES.map((role) => (
            <div
              key={role.id}
              className="rounded-2xl bg-[#f8fafc] border border-gray-200/80 p-3 flex flex-col gap-1.5"
            >
              <span
                className={`self-start inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${role.badgeClass}`}
              >
                {role.shortLabel}
              </span>
              <p className="text-[11px] text-gray-600 leading-snug">{role.description}</p>
              <span className="text-[10px] font-mono font-bold text-[#2898BA] mt-auto pt-1">
                {role.defaultPermissions.length} permisos base
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Users Directory Card */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-5 sm:p-7 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#11181C] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#2898BA]" />
              <span>Directorio de Usuarios Administrativos</span>
            </h2>
            <p className="text-xs text-gray-500">
              Crea cuentas para gerentes, editores de catálogo, coordinadores de citas o auditores
              con permisos a medida.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadUsers()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:border-[#2898BA] hover:text-[#2898BA] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Crear Usuario</span>
            </button>
          </div>
        </div>

        {/* Search & Role Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, usuario, correo o departamento..."
              className="w-full rounded-xl border border-gray-200 bg-[#f8fafc] pl-10 pr-4 py-2.5 text-xs text-[#11181C] focus:outline-none focus:border-[#2898BA]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                roleFilter === 'all'
                  ? 'bg-[#2898BA] text-white'
                  : 'bg-[#f8fafc] border border-gray-200 text-gray-600 hover:border-[#2898BA]'
              }`}
            >
              Todos
            </button>
            {ADMIN_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRoleFilter(r.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                  roleFilter === r.id
                    ? 'bg-[#2898BA] text-white'
                    : 'bg-[#f8fafc] border border-gray-200 text-gray-600 hover:border-[#2898BA]'
                }`}
              >
                {r.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {loadError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 dark:bg-red-500/15 dark:border-red-400/35 px-4 py-3 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-gray-200 text-[10.5px] font-extrabold uppercase tracking-wider text-gray-400">
                <th className="py-3 pr-3">Usuario / Departamento</th>
                <th className="py-3 px-3">Nivel de Acceso</th>
                <th className="py-3 px-3">Permisos Activos</th>
                <th className="py-3 px-3">Último Acceso</th>
                <th className="py-3 px-3 text-center">Estado</th>
                <th className="py-3 pl-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500 font-semibold">
                    Cargando usuarios administrativos...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-500 font-semibold">
                    No se encontraron usuarios con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const roleDef = ADMIN_ROLE_MAP[user.role] ?? ADMIN_ROLE_MAP.auditor;
                  const isSelf = user.id === adminSession?.id;
                  const isLastSuper =
                    user.role === 'superadmin' && user.active && superAdminCount <= 1;

                  return (
                    <tr key={user.id} className="hover:bg-[#f8fafc] transition-colors">
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0A1628] to-[#2898BA] text-white font-extrabold text-xs flex items-center justify-center shrink-0 dark-keep-light">
                            {getInitials(user.displayName)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-[#11181C] truncate">
                                {user.displayName}
                              </span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded-md bg-[#2898BA]/15 text-[#2898BA] text-[9.5px] font-extrabold">
                                  TÚ
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[11px] text-gray-500 block">
                              @{user.username}
                              {user.email ? ` · ${user.email}` : ''}
                            </span>
                            {user.department && (
                              <span className="text-[10.5px] text-gray-400 block">
                                {user.department}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold border ${roleDef.badgeClass}`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          <span>{roleDef.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1 max-w-[260px]">
                          {user.permissions.slice(0, 4).map((p) => {
                            const meta = ALL_ADMIN_PERMISSIONS.find((x) => x.id === p);
                            return (
                              <span
                                key={p}
                                className="px-2 py-0.5 rounded-md bg-[#f8fafc] border border-gray-200 text-[10px] font-bold text-gray-600"
                              >
                                {meta?.label ?? p}
                              </span>
                            );
                          })}
                          {user.permissions.length > 4 && (
                            <span className="px-2 py-0.5 rounded-md bg-[#2898BA]/12 text-[#2898BA] text-[10px] font-extrabold">
                              +{user.permissions.length - 4} más
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-[11px] text-gray-500 font-medium">
                        {formatShortDate(user.lastLoginAt)}
                      </td>

                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          disabled={isSelf || isLastSuper}
                          onClick={() => void handleToggleActive(user)}
                          title={
                            isSelf
                              ? 'No puedes suspender tu propia cuenta'
                              : isLastSuper
                                ? 'Debe quedar al menos un Super Administrador activo'
                                : user.active
                                  ? 'Suspender cuenta'
                                  : 'Reactivar cuenta'
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold border transition-colors ${
                            user.active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/35'
                              : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-400/35'
                          } ${isSelf || isLastSuper ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {user.active ? (
                            <UserCheck className="w-3 h-3" />
                          ) : (
                            <UserX className="w-3 h-3" />
                          )}
                          <span>{user.active ? 'Activo' : 'Suspendido'}</span>
                        </button>
                      </td>

                      <td className="py-3.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-gray-200 bg-[#f8fafc] hover:border-[#2898BA] hover:text-[#2898BA] font-bold text-[#11181C] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || isLastSuper}
                            onClick={() => void handleDeleteUser(user)}
                            title={
                              isSelf
                                ? 'No puedes eliminar tu propia sesión'
                                : isLastSuper
                                  ? 'No se puede eliminar al último Super Administrador'
                                  : 'Eliminar usuario'
                            }
                            className="p-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 dark:bg-red-500/15 dark:border-red-400/35 dark:text-red-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =================================================================== */}
      {/* MODAL CREAR / EDITAR USUARIO Y NIVEL DE ACCESO                      */}
      {/* =================================================================== */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#07101b]/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-3xl bg-white border border-gray-200 shadow-2xl overflow-hidden my-auto jac-fade-up"
          >
            <div className="bg-gradient-to-r from-[#0A1628] via-[#132B45] to-[#2898BA] px-6 py-4 text-white flex items-center justify-between gap-3 dark-keep-light">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#67d4f2] block">
                  CONTROL DE ACCESOS · RBAC JAC MOTORS
                </span>
                <h3 className="text-base font-extrabold">
                  {editingUser
                    ? `Modificar Usuario: ${editingUser.displayName}`
                    : 'Crear Nuevo Usuario Administrativo'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-200 hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveUser}
              className="p-6 flex flex-col gap-5 max-h-[82vh] overflow-y-auto"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/15 dark:border-red-400/35 px-3.5 py-2.5 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Datos de la cuenta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">Nombre Completo *</span>
                  <input
                    type="text"
                    required
                    value={uDisplayName}
                    onChange={(e) => setUDisplayName(e.target.value)}
                    placeholder="Ej. María Fernanda Gómez"
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs font-bold text-[#11181C]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">
                    Usuario de Inicio de Sesión *
                  </span>
                  <input
                    type="text"
                    required
                    value={uUsername}
                    onChange={(e) => setUUsername(e.target.value)}
                    placeholder="Ej. mgomez"
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs font-mono font-bold text-[#11181C]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">
                    Correo Corporativo (opcional)
                  </span>
                  <input
                    type="email"
                    value={uEmail}
                    onChange={(e) => setUEmail(e.target.value)}
                    placeholder="mgomez@jacvenezuela.com"
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs text-[#11181C]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">
                    Departamento / Sede (opcional)
                  </span>
                  <input
                    type="text"
                    value={uDepartment}
                    onChange={(e) => setUDepartment(e.target.value)}
                    placeholder="Ej. Ventas Caracas / Obelisco"
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs text-[#11181C]"
                  />
                </label>

                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-[11px] font-bold text-gray-600">
                    {editingUser
                      ? 'Restablecer Contraseña (déjalo vacío para mantener la actual)'
                      : 'Contraseña Inicial * (mínimo 8 caracteres)'}
                  </span>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required={!editingUser}
                      minLength={editingUser ? undefined : 8}
                      value={uPassword}
                      onChange={(e) => setUPassword(e.target.value)}
                      placeholder={
                        editingUser
                          ? 'Nueva contraseña opcional (mín. 8 caracteres)'
                          : 'Ej. JacVentas2027!'
                      }
                      className="w-full rounded-xl border border-gray-200 bg-[#f8fafc] pl-9 pr-10 py-2.5 text-xs font-mono text-[#11181C]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-[#2898BA] cursor-pointer"
                    >
                      {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>
              </div>

              {/* Selector de Nivel de Acceso */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-extrabold text-[#11181C]">
                  1. Selecciona el Nivel de Acceso (Rol)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ADMIN_ROLES.map((role) => {
                    const selected = uRole === role.id;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => handleSelectRole(role.id)}
                        className={`text-left rounded-2xl border p-3 transition-all cursor-pointer flex flex-col gap-1 ${
                          selected
                            ? 'border-[#2898BA] bg-[#E6F4F8] dark:bg-[#11314F] dark:border-[#67D4F2] shadow-xs'
                            : 'border-gray-200 bg-[#f8fafc] hover:border-[#2898BA]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#11181C]">
                            {role.label}
                          </span>
                          {selected && <Check className="w-4 h-4 text-[#2898BA] shrink-0" />}
                        </div>
                        <p className="text-[11px] text-gray-500 leading-snug">{role.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Permisos Granulares */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#11181C]">
                    2. Permisos Granulares del Usuario
                  </span>
                  {uRole === 'superadmin' ? (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#9A742B] dark:text-[#DFC48F]">
                      <Lock className="w-3 h-3" />
                      Super Admin incluye acceso total
                    </span>
                  ) : (
                    <span className="text-[10.5px] text-gray-500">
                      Puedes ajustar permisos individuales
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ALL_ADMIN_PERMISSIONS.map((perm) => {
                    const checked = uRole === 'superadmin' || uPermissions.includes(perm.id);
                    return (
                      <label
                        key={perm.id}
                        className={`flex items-start gap-2.5 rounded-xl border p-2.5 transition-colors ${
                          checked
                            ? 'border-[#2898BA]/40 bg-[#2898BA]/5'
                            : 'border-gray-200 bg-[#f8fafc]'
                        } ${uRole === 'superadmin' ? 'opacity-85 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={uRole === 'superadmin'}
                          onChange={() => togglePermission(perm.id)}
                          className="mt-0.5 w-4 h-4 accent-[#2898BA]"
                        />
                        <div className="min-w-0">
                          <span className="text-[11.5px] font-extrabold text-[#11181C] block">
                            {perm.label}
                          </span>
                          <span className="text-[10.5px] text-gray-500 leading-snug block">
                            {perm.description}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Estado Activo / Suspendido */}
              <label className="flex items-center justify-between gap-3 rounded-2xl bg-[#f8fafc] border border-gray-200 px-4 py-3 cursor-pointer">
                <div>
                  <span className="text-xs font-extrabold text-[#11181C] block">
                    Cuenta Activa (Acceso Habilitado)
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Si la desactivas, el usuario no podrá iniciar sesión en el Panel Admin.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={uActive}
                  onChange={(e) => setUActive(e.target.checked)}
                  className="w-4 h-4 accent-[#2898BA] cursor-pointer"
                />
              </label>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {saving
                      ? 'Guardando...'
                      : editingUser
                        ? 'Guardar Usuario'
                        : 'Crear Usuario'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
