/**
 * Definición compartida de Roles (Niveles de Acceso) y Permisos Granulares
 * para el Panel de Administrador de JAC Motors Venezuela.
 */

export type AdminRole =
  | 'superadmin'
  | 'gerente'
  | 'editor_catalogo'
  | 'coordinador_citas'
  | 'auditor';

export type AdminPermission =
  | 'catalog:view'
  | 'catalog:edit'
  | 'plans:view'
  | 'plans:edit'
  | 'config:edit'
  | 'citas:manage'
  | 'backup:manage'
  | 'users:manage';

export interface AdminRoleDefinition {
  id: AdminRole;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  defaultPermissions: AdminPermission[];
}

export const ALL_ADMIN_PERMISSIONS: {
  id: AdminPermission;
  label: string;
  group: string;
  description: string;
}[] = [
  {
    id: 'catalog:view',
    label: 'Ver Catálogo JAC',
    group: 'Catálogo',
    description: 'Consultar vehículos, fichas técnicas y estatus de visibilidad.',
  },
  {
    id: 'catalog:edit',
    label: 'Editar Catálogo JAC',
    group: 'Catálogo',
    description: 'Añadir, modificar, duplicar, ocultar, eliminar y restaurar modelos.',
  },
  {
    id: 'plans:view',
    label: 'Ver Planes y Tarifas',
    group: 'Finanzas',
    description: 'Visualizar la tasa BCV y montos de los 7 planes oficiales.',
  },
  {
    id: 'plans:edit',
    label: 'Editar Planes y Tasa BCV',
    group: 'Finanzas',
    description: 'Modificar montos de cuotas, activar/ocultar planes y ajustar tasa BCV.',
  },
  {
    id: 'config:edit',
    label: 'Configuración y Sedes',
    group: 'Portal',
    description: 'Cambiar WhatsApp, banner principal, textos, sedes y módulos visibles.',
  },
  {
    id: 'citas:manage',
    label: 'Gestionar Citas Test Drive',
    group: 'Operaciones',
    description: 'Crear citas manuales, confirmar/completar solicitudes y eliminarlas.',
  },
  {
    id: 'backup:manage',
    label: 'Respaldo JSON (Export/Import)',
    group: 'Sistema',
    description: 'Descargar e importar copias de seguridad completas del portal.',
  },
  {
    id: 'users:manage',
    label: 'Administrar Usuarios y Accesos',
    group: 'Seguridad',
    description: 'Crear cuentas administrativas, asignar roles, suspender o eliminar usuarios.',
  },
];

export const ADMIN_ROLES: AdminRoleDefinition[] = [
  {
    id: 'superadmin',
    label: 'Super Administrador',
    shortLabel: 'Super Admin',
    description: 'Control total del sistema, catálogo, finanzas, configuración y gestión de usuarios.',
    badgeClass:
      'bg-[#C5A467]/20 text-[#9A742B] border-[#C5A467]/45 dark:bg-[#C5A467]/20 dark:text-[#F7E8C8]',
    defaultPermissions: [
      'catalog:view',
      'catalog:edit',
      'plans:view',
      'plans:edit',
      'config:edit',
      'citas:manage',
      'backup:manage',
      'users:manage',
    ],
  },
  {
    id: 'gerente',
    label: 'Gerente Comercial',
    shortLabel: 'Gerente',
    description: 'Gestiona catálogo, los 7 planes, tasa BCV, sedes, citas y respaldos (sin gestión de usuarios).',
    badgeClass:
      'bg-[#2898BA]/15 text-[#1B7FA1] border-[#2898BA]/35 dark:bg-[#2898BA]/20 dark:text-[#67D4F2]',
    defaultPermissions: [
      'catalog:view',
      'catalog:edit',
      'plans:view',
      'plans:edit',
      'config:edit',
      'citas:manage',
      'backup:manage',
    ],
  },
  {
    id: 'editor_catalogo',
    label: 'Editor de Catálogo y Tarifas',
    shortLabel: 'Editor Catálogo',
    description: 'Añade y actualiza vehículos, fichas técnicas, colores y montos de planes.',
    badgeClass:
      'bg-emerald-500/15 text-emerald-700 border-emerald-500/35 dark:bg-emerald-500/20 dark:text-emerald-300',
    defaultPermissions: ['catalog:view', 'catalog:edit', 'plans:view', 'plans:edit'],
  },
  {
    id: 'coordinador_citas',
    label: 'Coordinador de Citas',
    shortLabel: 'Coord. Citas',
    description: 'Atiende y gestiona agenda de Test Drive y consulta el catálogo en solo lectura.',
    badgeClass:
      'bg-indigo-500/15 text-indigo-700 border-indigo-500/35 dark:bg-indigo-500/20 dark:text-indigo-300',
    defaultPermissions: ['catalog:view', 'citas:manage'],
  },
  {
    id: 'auditor',
    label: 'Auditor (Solo Lectura)',
    shortLabel: 'Solo Lectura',
    description: 'Consulta catálogo, fichas técnicas y tarifas vigentes sin permiso de edición.',
    badgeClass:
      'bg-slate-500/15 text-slate-700 border-slate-400/35 dark:bg-slate-500/25 dark:text-slate-200',
    defaultPermissions: ['catalog:view', 'plans:view'],
  },
];

export const ADMIN_ROLE_MAP: Record<AdminRole, AdminRoleDefinition> = ADMIN_ROLES.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<AdminRole, AdminRoleDefinition>,
);

export function getDefaultPermissionsForRole(role: AdminRole): AdminPermission[] {
  return [...(ADMIN_ROLE_MAP[role]?.defaultPermissions ?? ['catalog:view'])];
}

export function normalizePermissions(
  role: AdminRole,
  custom?: AdminPermission[],
): AdminPermission[] {
  const validSet = new Set<AdminPermission>(ALL_ADMIN_PERMISSIONS.map((p) => p.id));
  if (role === 'superadmin') {
    return [...ADMIN_ROLE_MAP.superadmin.defaultPermissions];
  }
  const source = Array.isArray(custom) && custom.length > 0 ? custom : getDefaultPermissionsForRole(role);
  const filtered = Array.from(new Set(source.filter((p) => validSet.has(p))));
  // Ensure edit permissions automatically imply corresponding view permission
  if (filtered.includes('catalog:edit') && !filtered.includes('catalog:view')) {
    filtered.push('catalog:view');
  }
  if (filtered.includes('plans:edit') && !filtered.includes('plans:view')) {
    filtered.push('plans:view');
  }
  return filtered.length > 0 ? filtered : ['catalog:view'];
}

export function hasAdminPermission(
  user: { role: AdminRole; permissions: AdminPermission[] } | null | undefined,
  permission: AdminPermission,
): boolean {
  if (!user) return false;
  if (user.role === 'superadmin') return true;
  return user.permissions.includes(permission);
}
