import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  AdminLoginResult,
  AdminSessionUser,
  changeAdminCredentialsRequest,
  loginAdminRequest,
  logoutAdminRequest,
  verifyAdminSession,
} from '../utils/adminAuth';
import {
  DEFAULT_APP_STATE,
  formatBs,
  formatPeriodLabel,
} from '../data/initialData';
import {
  AdminDictamen,
  AppRoute,
  ExpedienteFormData,
  PaymentFrequency,
  PersistedAppState,
  RegisterVipPayload,
  SiteConfig,
  TestDriveBooking,
  Vehicle,
  VehicleCategory,
  VehiclePlanNumbers,
  VipTokenRecord,
} from '../types';

const STORAGE_KEY = 'jac_catalogo_interno_v7';
const CATALOG_SCHEMA_VERSION = 7;
const VALID_JAC_CATEGORIES = new Set<VehicleCategory>(['SUVs', 'Sedanes', 'Pick-Ups', 'Camiones']);
const THEME_STORAGE_KEY = 'jac_portal_theme';
const CLIENT_TAB_ID = `tab-${Math.random().toString(36).slice(2, 10)}`;

export type SyncStatus = 'connected' | 'syncing' | 'offline';
export type ThemeMode = 'light' | 'dark';

type SharedPortalSlice = Pick<
  PersistedAppState,
  | 'siteConfig'
  | 'vehicles'
  | 'deletedVehicleIds'
  | 'planOverrides'
  | 'bcvRate'
  | 'pickupOffices'
  | 'adminExpedientes'
  | 'vipTokens'
  | 'payments'
  | 'activeDictamen'
  | 'testDrives'
> & {
  catalogSchemaVersion?: number;
};

function extractSharedSlice(s: PersistedAppState): SharedPortalSlice {
  return {
    catalogSchemaVersion: CATALOG_SCHEMA_VERSION,
    siteConfig: s.siteConfig,
    vehicles: s.vehicles,
    deletedVehicleIds: s.deletedVehicleIds ?? [],
    planOverrides: s.planOverrides ?? {},
    bcvRate: s.bcvRate,
    pickupOffices: s.pickupOffices,
    adminExpedientes: s.adminExpedientes,
    vipTokens: s.vipTokens,
    payments: s.payments,
    activeDictamen: s.activeDictamen,
    testDrives: s.testDrives,
  };
}

function mergeVehiclesWithDefaults(incoming: Vehicle[], deletedIds: string[] = []): Vehicle[] {
  const deletedSet = new Set(deletedIds);
  const incomingById = new Map(incoming.map((v) => [v.id, v]));
  // Keep authoritative JAC catalog models unless explicitly deleted by admin, preserving admin customizations
  const merged: Vehicle[] = [];
  for (const def of DEFAULT_APP_STATE.vehicles) {
    if (deletedSet.has(def.id)) continue;
    const saved = incomingById.get(def.id);
    if (!saved) {
      merged.push(def);
      continue;
    }
    merged.push({
      ...def,
      ...saved,
      marca: 'JAC Motors',
      brand: VALID_JAC_CATEGORIES.has(saved.brand) ? saved.brand : def.brand,
      llevateloPlan: saved.llevateloPlan
        ? { ...(def.llevateloPlan ?? saved.llevateloPlan), ...saved.llevateloPlan }
        : def.llevateloPlan,
    });
  }
  // Allow newly added custom JAC admin vehicles (id starting with "veh-") — never Bel Motos or removed legacy IDs
  for (const v of incoming) {
    if (
      !deletedSet.has(v.id) &&
      v.id.startsWith('veh-') &&
      (v.marca ?? 'JAC Motors') === 'JAC Motors' &&
      VALID_JAC_CATEGORIES.has(v.brand)
    ) {
      merged.push(v);
    }
  }
  return merged;
}

function sanitizeSiteConfig(incoming?: SiteConfig): SiteConfig {
  if (!incoming) return DEFAULT_APP_STATE.siteConfig;
  const merged = { ...DEFAULT_APP_STATE.siteConfig, ...incoming };
  const validIds = new Set(DEFAULT_APP_STATE.vehicles.map((v) => v.id));
  const [s1, s2] = merged.spotlightModelIds ?? DEFAULT_APP_STATE.siteConfig.spotlightModelIds;
  merged.spotlightModelIds = [
    validIds.has(s1) ? s1 : DEFAULT_APP_STATE.siteConfig.spotlightModelIds[0],
    validIds.has(s2) ? s2 : DEFAULT_APP_STATE.siteConfig.spotlightModelIds[1],
  ];
  // Never let stale Bel Motos copy come back from an old browser tab
  if (/bel\s*motos|aviadores/i.test(merged.promoBannerText || '')) {
    merged.promoBannerText = DEFAULT_APP_STATE.siteConfig.promoBannerText;
  }
  if (/bel\s*motos|aviadores/i.test(merged.spotlightTitle || '')) {
    merged.spotlightTitle = DEFAULT_APP_STATE.siteConfig.spotlightTitle;
  }
  if (/bel\s*motos|aviadores/i.test(merged.advisorName || '')) {
    merged.advisorName = DEFAULT_APP_STATE.siteConfig.advisorName;
  }
  if (/bel\s*motos|aviadores/i.test(merged.locationLabel || '')) {
    merged.locationLabel = DEFAULT_APP_STATE.siteConfig.locationLabel;
  }
  return merged;
}

function mergeSharedSlice(
  prev: PersistedAppState,
  incoming: Partial<SharedPortalSlice>,
): PersistedAppState {
  // Ignore outdated pre-v7 server snapshots (which contained Bel Motos & legacy IDs)
  if (incoming.catalogSchemaVersion !== CATALOG_SCHEMA_VERSION) {
    return prev;
  }
  const nextDeletedIds = Array.isArray(incoming.deletedVehicleIds)
    ? incoming.deletedVehicleIds
    : (prev.deletedVehicleIds ?? []);
  return {
    ...prev,
    siteConfig: incoming.siteConfig ? sanitizeSiteConfig(incoming.siteConfig) : prev.siteConfig,
    deletedVehicleIds: nextDeletedIds,
    planOverrides:
      incoming.planOverrides && typeof incoming.planOverrides === 'object'
        ? incoming.planOverrides
        : prev.planOverrides,
    bcvRate:
      typeof incoming.bcvRate === 'number' && incoming.bcvRate > 0
        ? incoming.bcvRate
        : prev.bcvRate,
    pickupOffices:
      Array.isArray(incoming.pickupOffices) && incoming.pickupOffices.length > 0
        ? incoming.pickupOffices
        : prev.pickupOffices,
    vehicles:
      Array.isArray(incoming.vehicles)
        ? mergeVehiclesWithDefaults(incoming.vehicles, nextDeletedIds)
        : prev.vehicles,
    adminExpedientes:
      Array.isArray(incoming.adminExpedientes) && incoming.adminExpedientes.length > 0
        ? incoming.adminExpedientes
        : prev.adminExpedientes,
    vipTokens:
      Array.isArray(incoming.vipTokens) && incoming.vipTokens.length > 0
        ? incoming.vipTokens
        : prev.vipTokens,
    payments:
      Array.isArray(incoming.payments) && incoming.payments.length > 0
        ? incoming.payments
        : prev.payments,
    testDrives: Array.isArray(incoming.testDrives) ? incoming.testDrives : prev.testDrives,
    activeDictamen: incoming.activeDictamen
      ? { ...prev.activeDictamen, ...incoming.activeDictamen }
      : prev.activeDictamen,
  };
}

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  state: PersistedAppState;
  syncStatus: SyncStatus;
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  validateVipToken: (rawToken: string, phone?: string) => string;
  logoutVip: () => void;
  registerVipAccount: (payload: RegisterVipPayload) => { ok: boolean; token: string; error?: string };
  selectPlan: (freq: PaymentFrequency, periods: number) => void;
  saveQuoteSelection: (payload: {
    model: string;
    brand: VehicleCategory;
    price: number;
    inicialPct: number;
    freq: PaymentFrequency;
    periods: number;
    quota: number;
    oficina: string;
    token: string;
  }) => void;
  reportPayment: (method: string, reference: string, amountUsd?: number) => void;
  approvePayment: (paymentId: string) => void;
  updateExpedienteForm: (patch: Partial<ExpedienteFormData>) => void;
  submitExpediente: () => void;
  saveAdminDictamen: (dictamen: AdminDictamen) => void;
  addVehicle: (vehicle: Omit<Vehicle, 'id' | 'active'>) => void;
  updateVehicle: (id: string, patch: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;
  duplicateVehicle: (id: string) => void;
  toggleVehicleActive: (id: string) => void;
  toggleFavorite: (vehicleId: string) => void;
  scheduleTestDrive: (payload: {
    vehicleId: string;
    vehicleName: string;
    oficina: string;
    date: string;
    timeSlot: string;
    notes?: string;
  }) => TestDriveBooking;
  updateTestDriveStatus: (id: string, status: TestDriveBooking['status']) => void;
  deleteTestDrive: (id: string) => void;
  updatePlanOverride: (vehicleId: string, patch: Partial<VehiclePlanNumbers>) => void;
  resetPlanOverride: (vehicleId: string) => void;
  setBcvRate: (rate: number) => void;
  addPickupOffice: (name: string) => void;
  updatePickupOffice: (index: number, name: string) => void;
  deletePickupOffice: (index: number) => void;
  addVipTokenBatch: (tokens: VipTokenRecord[]) => void;
  setAdminUser: (user: string | null) => void;
  adminSession: AdminSessionUser | null;
  adminAuthChecking: boolean;
  loginAdmin: (username: string, password: string, remember?: boolean) => Promise<AdminLoginResult>;
  logoutAdmin: () => Promise<void>;
  refreshAdminSession: () => Promise<void>;
  changeAdminCredentials: (payload: {
    currentPassword: string;
    newUsername?: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateSiteConfig: (patch: Partial<SiteConfig>) => void;
  resetSiteConfig: () => void;
  resetCatalogVehicles: () => void;
  importPortalBackup: (payload: {
    siteConfig?: Partial<SiteConfig>;
    vehicles?: Vehicle[];
    planOverrides?: Record<string, VehiclePlanNumbers>;
    bcvRate?: number;
    pickupOffices?: string[];
  }) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function parseRouteFromLocation(): AppRoute {
  const valid: AppRoute[] = [
    'shop',
    'pricing',
    'how-it-works',
    'account-statement',
    'profile',
    'login',
    'register',
    'admin',
    'admin-print',
  ];
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  if (valid.includes(hash as AppRoute)) {
    return hash as AppRoute;
  }
  const pathSegment = window.location.pathname.replace(/^\/+|\/+$/g, '');
  if (valid.includes(pathSegment as AppRoute)) {
    return pathSegment as AppRoute;
  }
  return 'shop';
}

function loadInitialState(): PersistedAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    return {
      ...DEFAULT_APP_STATE,
      ...parsed,
      expedienteForm: {
        ...DEFAULT_APP_STATE.expedienteForm,
        ...(parsed.expedienteForm ?? {}),
      },
      activeDictamen: {
        ...DEFAULT_APP_STATE.activeDictamen,
        ...(parsed.activeDictamen ?? {}),
      },
      siteConfig: sanitizeSiteConfig(parsed.siteConfig),
      vehicles: Array.isArray(parsed.vehicles)
        ? mergeVehiclesWithDefaults(parsed.vehicles, parsed.deletedVehicleIds ?? [])
        : DEFAULT_APP_STATE.vehicles,
      deletedVehicleIds: Array.isArray(parsed.deletedVehicleIds) ? parsed.deletedVehicleIds : [],
      planOverrides:
        parsed.planOverrides && typeof parsed.planOverrides === 'object'
          ? parsed.planOverrides
          : {},
      bcvRate:
        typeof parsed.bcvRate === 'number' && parsed.bcvRate > 0
          ? parsed.bcvRate
          : DEFAULT_APP_STATE.bcvRate,
      pickupOffices:
        Array.isArray(parsed.pickupOffices) && parsed.pickupOffices.length > 0
          ? parsed.pickupOffices
          : DEFAULT_APP_STATE.pickupOffices,
      favoriteIds: Array.isArray(parsed.favoriteIds)
        ? parsed.favoriteIds
        : DEFAULT_APP_STATE.favoriteIds,
      testDrives:
        Array.isArray(parsed.testDrives) && parsed.testDrives.length > 0
          ? parsed.testDrives
          : DEFAULT_APP_STATE.testDrives,
      payments:
        parsed.payments && parsed.payments.length > 0
          ? parsed.payments
          : DEFAULT_APP_STATE.payments,
      adminExpedientes:
        parsed.adminExpedientes && parsed.adminExpedientes.length > 0
          ? parsed.adminExpedientes
          : DEFAULT_APP_STATE.adminExpedientes,
      vipTokens:
        parsed.vipTokens && parsed.vipTokens.length > 0
          ? parsed.vipTokens
          : DEFAULT_APP_STATE.vipTokens,
      // Never auto-authenticate admin from localStorage snapshot
      adminUser: null,
    };
  } catch {
    return DEFAULT_APP_STATE;
  }
}

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => loadInitialTheme());
  const [state, setState] = useState<PersistedAppState>(() => loadInitialState());
  const [adminSession, setAdminSession] = useState<AdminSessionUser | null>(null);
  const [adminAuthChecking, setAdminAuthChecking] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    verifyAdminSession()
      .then((user) => {
        if (!mounted) return;
        setAdminSession(user);
        setState((prev) => ({ ...prev, adminUser: user?.username ?? null }));
      })
      .finally(() => {
        if (mounted) setAdminAuthChecking(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loginAdmin = async (
    username: string,
    password: string,
    remember = false,
  ): Promise<AdminLoginResult> => {
    const res = await loginAdminRequest(username, password, remember);
    if (res.ok && res.user) {
      setAdminSession(res.user);
      setState((prev) => ({ ...prev, adminUser: res.user!.username }));
    }
    return res;
  };

  const logoutAdmin = async () => {
    await logoutAdminRequest();
    setAdminSession(null);
    setState((prev) => ({ ...prev, adminUser: null }));
  };

  const refreshAdminSession = async () => {
    const user = await verifyAdminSession();
    setAdminSession(user);
    setState((prev) => ({ ...prev, adminUser: user?.username ?? null }));
  };

  const changeAdminCredentials = async (payload: {
    currentPassword: string;
    newUsername?: string;
    newPassword: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    const res = await changeAdminCredentialsRequest(payload);
    if (res.ok && res.user) {
      setAdminSession(res.user);
      setState((prev) => ({ ...prev, adminUser: res.user!.username }));
      return { ok: true };
    }
    return { ok: false, error: res.error };
  };

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const setTheme = (next: ThemeMode) => setThemeState(next);
  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));

  // Acceso libre inmediato al catálogo interno (sin redirección a login)
  const [route, setRoute] = useState<AppRoute>(() => {
    const parsed = parseRouteFromLocation();
    return parsed === 'login' || parsed === 'register' || parsed === 'profile' || parsed === 'account-statement'
      ? 'shop'
      : parsed;
  });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('syncing');
  const hydratedFromServerRef = useRef(false);
  const lastSyncedJsonRef = useRef<string>(JSON.stringify(extractSharedSlice(state)));
  const lastServerUpdatedAtRef = useRef<number>(0);

  useEffect(() => {
    const onRouteChange = () => {
      const parsed = parseRouteFromLocation();
      if (parsed === 'login' || parsed === 'register' || parsed === 'profile' || parsed === 'account-statement') {
        setRoute('shop');
        return;
      }
      setRoute(parsed);
    };
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  useEffect(() => {
    let active = true;
    let eventSource: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const applyRemotePayload = (payload: {
      updatedAt?: number;
      updatedBy?: string;
      data?: Partial<SharedPortalSlice> | null;
    }) => {
      if (!active || !payload?.data) return;
      if (payload.updatedBy === CLIENT_TAB_ID) return;
      if (payload.updatedAt && payload.updatedAt <= lastServerUpdatedAtRef.current) return;
      if (payload.updatedAt) {
        lastServerUpdatedAtRef.current = payload.updatedAt;
      }
      setState((prev) => {
        const merged = mergeSharedSlice(prev, payload.data ?? {});
        lastSyncedJsonRef.current = JSON.stringify(extractSharedSlice(merged));
        return merged;
      });
    };

    let sseSupported = false;

    const fetchLatestState = async (allowSeed = false) => {
      try {
        const res = await fetch(`/api/portal-state?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok || !active) {
          if (active) {
            hydratedFromServerRef.current = true;
            setSyncStatus('offline');
          }
          return;
        }
        if (res.headers.get('X-Portal-SSE') === '1') {
          sseSupported = true;
        }
        const payload = (await res.json()) as {
          updatedAt?: number;
          updatedBy?: string;
          data?: Partial<SharedPortalSlice> | null;
        };
        if (payload?.data) {
          applyRemotePayload(payload);
        } else if (allowSeed) {
          const initialShared = extractSharedSlice(state);
          lastSyncedJsonRef.current = JSON.stringify(initialShared);
          const seedRes = await fetch('/api/portal-state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ updatedBy: CLIENT_TAB_ID, data: initialShared }),
          });
          if (seedRes.ok) {
            const seedData = (await seedRes.json()) as { updatedAt?: number };
            if (seedData.updatedAt) lastServerUpdatedAtRef.current = seedData.updatedAt;
          }
        }
        if (active) {
          hydratedFromServerRef.current = true;
          setSyncStatus('connected');
        }
      } catch {
        if (active) {
          hydratedFromServerRef.current = true;
          setSyncStatus('offline');
        }
      }
    };

    const initSync = async () => {
      await fetchLatestState(true);
      if (!active) return;

      if (sseSupported) {
        try {
          eventSource = new EventSource('/api/portal-events');
          eventSource.addEventListener('connected', () => {
            if (active) setSyncStatus('connected');
          });
          eventSource.addEventListener('state-update', (evt) => {
            if (!active) return;
            try {
              const payload = JSON.parse((evt as MessageEvent).data) as {
                updatedAt?: number;
                updatedBy?: string;
                data?: Partial<SharedPortalSlice>;
              };
              applyRemotePayload(payload);
            } catch {
              // Ignore malformed SSE payload
            }
          });
          eventSource.onerror = () => {
            // Keep polling active
          };
        } catch {
          // Fallback polling handles sync
        }
      }

      pollTimer = setInterval(() => {
        if (document.visibilityState === 'visible') {
          void fetchLatestState(false);
        }
      }, 3000);
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchLatestState(false);
      }
    };

    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    void initSync();

    return () => {
      active = false;
      if (pollTimer) clearInterval(pollTimer);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      eventSource?.close();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }

    if (!hydratedFromServerRef.current) return;
    const shared = extractSharedSlice(state);
    const sharedJson = JSON.stringify(shared);
    if (sharedJson === lastSyncedJsonRef.current) return;

    lastSyncedJsonRef.current = sharedJson;
    setSyncStatus('syncing');
    fetch('/api/portal-state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updatedBy: CLIENT_TAB_ID, data: shared }),
    })
      .then(async (res) => {
        if (res.ok) {
          const data = (await res.json()) as { updatedAt?: number };
          if (data.updatedAt) lastServerUpdatedAtRef.current = data.updatedAt;
          setSyncStatus('connected');
        } else {
          setSyncStatus('offline');
        }
      })
      .catch(() => {
        setSyncStatus('offline');
      });
  }, [state]);

  const navigate = (next: AppRoute) => {
    const target: AppRoute =
      next === 'login' || next === 'register' || next === 'profile' || next === 'account-statement'
        ? 'shop'
        : next;
    setRoute(target);
    try {
      const targetPath = `/${target}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    } catch {
      if (window.location.hash !== `#/${target}`) {
        window.location.hash = `#/${target}`;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const validateVipToken = (rawToken: string, phone?: string): string => {
    const clean = rawToken.trim() || 'INTER-VIP-84920';
    const normalizeDoc = (value: string) => value.replace(/[\s.-]/g, '').toLowerCase();
    const normalizedInput = normalizeDoc(clean);
    const looksLikeCedula = /^[VEJP]-?[\d.]+(?:-\d)?$/i.test(clean);

    setState((prev) => {
      const matched = prev.vipTokens.find(
        (t) =>
          t.token.toLowerCase() === clean.toLowerCase() ||
          t.cedula.toLowerCase() === clean.toLowerCase() ||
          normalizeDoc(t.cedula) === normalizedInput,
      );
      const nextName = matched ? matched.holderName : prev.clientName;
      const nextCedula = matched
        ? matched.cedula
        : looksLikeCedula
          ? clean.toUpperCase()
          : prev.clientCedula;
      const nextPhone = phone?.trim() || matched?.phone || prev.clientPhone;
      const nextOficina = matched?.oficina || prev.selectedOficina;
      return {
        ...prev,
        vipToken: matched ? matched.token : clean.toUpperCase(),
        vipVerified: true,
        clientName: nextName,
        clientCedula: nextCedula,
        clientPhone: nextPhone,
        selectedOficina: nextOficina,
        expedienteForm: {
          ...prev.expedienteForm,
          fullName: nextName,
          cedula: nextCedula,
          phone: nextPhone,
        },
      };
    });
    return clean;
  };

  const logoutVip = () => {
    setState((prev) => ({
      ...prev,
      vipVerified: false,
      adminUser: null,
    }));
  };

  const registerVipAccount = (
    payload: RegisterVipPayload,
  ): { ok: boolean; token: string; error?: string } => {
    const cleanName = payload.fullName.trim();
    const cleanPhone = payload.phone.trim();
    const normalizedPhoneDigits = cleanPhone.replace(/\D/g, '');
    const generatedToken = `INTER-VIP-${Math.floor(10000 + Math.random() * 89999)}`;

    const duplicate = state.vipTokens.find(
      (t) => t.phone && t.phone.replace(/\D/g, '') === normalizedPhoneDigits,
    );
    if (duplicate) {
      return {
        ok: false,
        token: duplicate.token,
        error: `Ya existe una cuenta registrada con este número de teléfono (${duplicate.token}). Puedes iniciar sesión directamente.`,
      };
    }

    const newTokenRecord: VipTokenRecord = {
      token: generatedToken,
      holderName: cleanName,
      cedula: 'Por completar',
      phone: cleanPhone,
      status: 'Activo',
      batch: 'REGISTRO_WEB_VIP',
    };

    setState((prev) => ({
      ...prev,
      vipToken: generatedToken,
      vipVerified: true,
      clientName: cleanName,
      clientCedula: 'Por completar',
      clientPhone: cleanPhone,
      expedienteSubmitted: false,
      expedienteStatus: 'En revisión',
      vipTokens: [newTokenRecord, ...prev.vipTokens],
      expedienteForm: {
        ...prev.expedienteForm,
        fullName: cleanName,
        phone: cleanPhone,
        signatureDataUrl: null,
      },
    }));

    return { ok: true, token: generatedToken };
  };

  const selectPlan = (freq: PaymentFrequency, periods: number) => {
    setState((prev) => {
      const balance = prev.selectedPrice * (1 - prev.selectedInicialPct / 100);
      const quota = Number((balance / periods).toFixed(2));
      return {
        ...prev,
        selectedFreq: freq,
        selectedPeriods: periods,
        selectedQuota: quota,
      };
    });
  };

  const saveQuoteSelection = (payload: {
    model: string;
    brand: VehicleCategory;
    price: number;
    inicialPct: number;
    freq: PaymentFrequency;
    periods: number;
    quota: number;
    oficina: string;
    token: string;
  }) => {
    setState((prev) => {
      const planLabel = formatPeriodLabel(payload.freq, payload.periods);
      const formattedAmount =
        '$' +
        payload.price.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });

      const updatedExpedientes = prev.adminExpedientes.map((exp) =>
        exp.id === 'exp-84920'
          ? {
              ...exp,
              vipToken: payload.token || prev.vipToken,
              model: payload.model,
              price: payload.price,
              planLabel,
              approvedAmount: formattedAmount,
              approvedTerm: planLabel,
              oficina: payload.oficina,
            }
          : exp,
      );

      return {
        ...prev,
        vipToken: payload.token || prev.vipToken,
        vipVerified: true,
        selectedModel: payload.model,
        selectedBrand: payload.brand,
        selectedPrice: payload.price,
        selectedInicialPct: payload.inicialPct,
        selectedFreq: payload.freq,
        selectedPeriods: payload.periods,
        selectedQuota: payload.quota,
        selectedOficina: payload.oficina,
        adminExpedientes: updatedExpedientes,
        activeDictamen:
          prev.activeDictamen.expedienteId === 'exp-84920'
            ? {
                ...prev.activeDictamen,
                monto: formattedAmount,
                plazo: planLabel,
              }
            : prev.activeDictamen,
      };
    });
  };

  const reportPayment = (method: string, reference: string, amountUsd?: number) => {
    const refClean = reference.trim() || '00482910';
    setState((prev) => {
      const amount = amountUsd ?? prev.selectedQuota;
      const newRecord = {
        id: 'pay-' + Date.now(),
        installmentLabel: 'Abono Reportado',
        date: 'Hoy',
        amountUsd: amount,
        amountBs: formatBs(amount),
        method,
        status: 'En revisión' as const,
        reference: refClean,
      };
      return {
        ...prev,
        payments: [...prev.payments, newRecord],
      };
    });
  };

  const approvePayment = (paymentId: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p, idx) =>
        p.id === paymentId
          ? {
              ...p,
              status: 'Pagada',
              receiptCode: `REC-JAC-00${idx + 1}`,
            }
          : p,
      ),
    }));
  };

  const updateExpedienteForm = (patch: Partial<ExpedienteFormData>) => {
    setState((prev) => ({
      ...prev,
      expedienteForm: {
        ...prev.expedienteForm,
        ...patch,
      },
    }));
  };

  const submitExpediente = () => {
    setState((prev) => {
      const planLabel = formatPeriodLabel(prev.selectedFreq, prev.selectedPeriods);
      const isJuridica = prev.expedienteForm.applicantType === 'juridica';
      const updatedExpedientes = prev.adminExpedientes.map((exp) =>
        exp.id === 'exp-84920'
          ? {
              ...exp,
              clientName: prev.expedienteForm.fullName || prev.clientName,
              documentId: prev.expedienteForm.cedula || prev.clientCedula,
              vipToken: prev.vipToken,
              model: prev.selectedModel,
              price: prev.selectedPrice,
              planLabel,
              applicantType: prev.expedienteForm.applicantType,
              formsLabel: isJuridica ? 'COLCFO001 + PJ' : 'COLCFO001 + PN',
              status: 'En revisión' as const,
              updatedAt: '24/12/2026',
            }
          : exp,
      );
      return {
        ...prev,
        expedienteSubmitted: true,
        expedienteStatus: 'En revisión',
        adminExpedientes: updatedExpedientes,
      };
    });
  };

  const saveAdminDictamen = (dictamen: AdminDictamen) => {
    setState((prev) => ({
      ...prev,
      activeDictamen: dictamen,
      expedienteStatus:
        dictamen.expedienteId === 'exp-84920'
          ? dictamen.estatus
          : prev.expedienteStatus,
      adminExpedientes: prev.adminExpedientes.map((exp) =>
        exp.id === dictamen.expedienteId
          ? {
              ...exp,
              status: dictamen.estatus,
              approvedAmount: dictamen.monto,
              approvedTerm: dictamen.plazo,
              observations: dictamen.obs,
            }
          : exp,
      ),
    }));
  };

  const addVehicle = (vehicle: Omit<Vehicle, 'id' | 'active'>) => {
    const slug = vehicle.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28);
    const id = `veh-${slug}-${Date.now().toString(36)}`;
    setState((prev) => ({
      ...prev,
      vehicles: [{ ...vehicle, id, active: true }, ...prev.vehicles],
    }));
  };

  const updateVehicle = (id: string, patch: Partial<Vehicle>) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  };

  const toggleVehicleActive = (id: string) => {
    setState((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === id ? { ...v, active: !v.active } : v,
      ),
    }));
  };

  const toggleFavorite = (vehicleId: string) => {
    setState((prev) => {
      const exists = prev.favoriteIds.includes(vehicleId);
      return {
        ...prev,
        favoriteIds: exists
          ? prev.favoriteIds.filter((id) => id !== vehicleId)
          : [vehicleId, ...prev.favoriteIds],
      };
    });
  };

  const scheduleTestDrive = (payload: {
    vehicleId: string;
    vehicleName: string;
    oficina: string;
    date: string;
    timeSlot: string;
    notes?: string;
  }): TestDriveBooking => {
    const booking: TestDriveBooking = {
      id: 'td-' + Date.now(),
      folio: `TD-JAC-${Math.floor(1000 + Math.random() * 8999)}`,
      vehicleId: payload.vehicleId,
      vehicleName: payload.vehicleName,
      clientName: state.clientName,
      clientPhone: state.clientPhone,
      vipToken: state.vipToken,
      oficina: payload.oficina,
      date: payload.date,
      timeSlot: payload.timeSlot,
      notes: payload.notes?.trim() || undefined,
      status: 'Pendiente',
      createdAt: new Date().toLocaleDateString('es-VE'),
    };
    setState((prev) => ({
      ...prev,
      testDrives: [booking, ...prev.testDrives],
    }));
    return booking;
  };

  const updateTestDriveStatus = (id: string, status: TestDriveBooking['status']) => {
    setState((prev) => ({
      ...prev,
      testDrives: prev.testDrives.map((td) => (td.id === id ? { ...td, status } : td)),
    }));
  };

  const addVipTokenBatch = (tokens: VipTokenRecord[]) => {
    setState((prev) => ({
      ...prev,
      vipTokens: [...tokens, ...prev.vipTokens],
    }));
  };

  const setAdminUser = (user: string | null) => {
    setState((prev) => ({
      ...prev,
      adminUser: user,
    }));
  };

  const updateSiteConfig = (patch: Partial<SiteConfig>) => {
    setState((prev) => ({
      ...prev,
      siteConfig: {
        ...prev.siteConfig,
        ...patch,
      },
    }));
  };

  const resetSiteConfig = () => {
    setState((prev) => ({
      ...prev,
      siteConfig: DEFAULT_SITE_CONFIG_FALLBACK,
    }));
  };

  const resetCatalogVehicles = () => {
    setState((prev) => ({
      ...prev,
      vehicles: DEFAULT_APP_STATE.vehicles,
      deletedVehicleIds: [],
    }));
  };

  const deleteVehicle = (id: string) => {
    setState((prev) => {
      const nextDeleted = new Set(prev.deletedVehicleIds ?? []);
      nextDeleted.add(id);
      return {
        ...prev,
        vehicles: prev.vehicles.filter((v) => v.id !== id),
        deletedVehicleIds: Array.from(nextDeleted),
        favoriteIds: prev.favoriteIds.filter((fid) => fid !== id),
      };
    });
  };

  const duplicateVehicle = (id: string) => {
    setState((prev) => {
      const source = prev.vehicles.find((v) => v.id === id);
      if (!source) return prev;
      const clone: Vehicle = {
        ...source,
        id: `veh-${Date.now().toString(36)}`,
        name: `${source.name} (COPIA)`,
        brochureCode: source.brochureCode ? `${source.brochureCode}-C` : undefined,
        active: true,
      };
      return {
        ...prev,
        vehicles: [clone, ...prev.vehicles],
      };
    });
  };

  const deleteTestDrive = (id: string) => {
    setState((prev) => ({
      ...prev,
      testDrives: prev.testDrives.filter((td) => td.id !== id),
    }));
  };

  const updatePlanOverride = (vehicleId: string, patch: Partial<VehiclePlanNumbers>) => {
    setState((prev) => ({
      ...prev,
      planOverrides: {
        ...(prev.planOverrides ?? {}),
        [vehicleId]: {
          ...(prev.planOverrides?.[vehicleId] ?? {}),
          ...patch,
        },
      },
    }));
  };

  const resetPlanOverride = (vehicleId: string) => {
    setState((prev) => {
      const next = { ...(prev.planOverrides ?? {}) };
      delete next[vehicleId];
      return {
        ...prev,
        planOverrides: next,
      };
    });
  };

  const setBcvRate = (rate: number) => {
    if (!Number.isFinite(rate) || rate <= 0) return;
    setState((prev) => ({
      ...prev,
      bcvRate: Number(rate.toFixed(2)),
    }));
  };

  const addPickupOffice = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      pickupOffices: [...(prev.pickupOffices ?? DEFAULT_APP_STATE.pickupOffices ?? []), clean],
    }));
  };

  const updatePickupOffice = (index: number, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => {
      const list = [...(prev.pickupOffices ?? DEFAULT_APP_STATE.pickupOffices ?? [])];
      if (index < 0 || index >= list.length) return prev;
      list[index] = clean;
      return { ...prev, pickupOffices: list };
    });
  };

  const deletePickupOffice = (index: number) => {
    setState((prev) => {
      const list = [...(prev.pickupOffices ?? DEFAULT_APP_STATE.pickupOffices ?? [])];
      if (list.length <= 1) return prev;
      list.splice(index, 1);
      return { ...prev, pickupOffices: list };
    });
  };

  const importPortalBackup = (payload: {
    siteConfig?: Partial<SiteConfig>;
    vehicles?: Vehicle[];
    planOverrides?: Record<string, VehiclePlanNumbers>;
    bcvRate?: number;
    pickupOffices?: string[];
  }) => {
    setState((prev) => ({
      ...prev,
      siteConfig: payload.siteConfig
        ? sanitizeSiteConfig({ ...prev.siteConfig, ...payload.siteConfig })
        : prev.siteConfig,
      vehicles:
        Array.isArray(payload.vehicles) && payload.vehicles.length > 0
          ? mergeVehiclesWithDefaults(payload.vehicles, [])
          : prev.vehicles,
      deletedVehicleIds: [],
      planOverrides: payload.planOverrides ?? prev.planOverrides,
      bcvRate:
        typeof payload.bcvRate === 'number' && payload.bcvRate > 0 ? payload.bcvRate : prev.bcvRate,
      pickupOffices:
        Array.isArray(payload.pickupOffices) && payload.pickupOffices.length > 0
          ? payload.pickupOffices
          : prev.pickupOffices,
    }));
  };

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        state,
        syncStatus,
        theme,
        setTheme,
        toggleTheme,
        validateVipToken,
        logoutVip,
        registerVipAccount,
        selectPlan,
        saveQuoteSelection,
        reportPayment,
        approvePayment,
        updateExpedienteForm,
        submitExpediente,
        saveAdminDictamen,
        addVehicle,
        updateVehicle,
        deleteVehicle,
        duplicateVehicle,
        toggleVehicleActive,
        toggleFavorite,
        scheduleTestDrive,
        updateTestDriveStatus,
        deleteTestDrive,
        updatePlanOverride,
        resetPlanOverride,
        setBcvRate,
        addPickupOffice,
        updatePickupOffice,
        deletePickupOffice,
        addVipTokenBatch,
        setAdminUser,
        adminSession,
        adminAuthChecking,
        loginAdmin,
        logoutAdmin,
        refreshAdminSession,
        changeAdminCredentials,
        updateSiteConfig,
        resetSiteConfig,
        resetCatalogVehicles,
        importPortalBackup,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

const DEFAULT_SITE_CONFIG_FALLBACK = DEFAULT_APP_STATE.siteConfig;

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
