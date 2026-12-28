import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calculator,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Copy,
  Database,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  HardDrive,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Palette,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import defaultHeroBannerImg from '../assets/images/jac-hero-banner.jpg';
import { AdminLoginGate } from '../components/AdminLoginGate';
import { AdminUsersTab } from '../components/AdminUsersTab';
import { PortalLayout } from '../components/PortalLayout';
import { VehicleImage } from '../components/VehicleImage';
import { useApp } from '../context/AppContext';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';
import {
  EXCHANGE_RATE_BS,
  formatUsdComma,
  HERO_BACKGROUND_PRESETS,
  PICKUP_OFFICES,
} from '../data/initialData';
import {
  countPlansForVehicle,
  getBasePdfPlanNumbers,
  JAC_OFFICIAL_PLANS_META,
  JacPlanId,
} from '../data/jacFinancingPlans';
import {
  AvailabilityStatus,
  FuelType,
  TransmissionType,
  Vehicle,
  VehicleCategory,
  VehicleColorOption,
  VehicleDetailedSpecs,
  VehiclePlanNumbers,
} from '../types';
import { readAndCompressImage } from '../utils/imageUpload';
import { ADMIN_ROLE_MAP, hasAdminPermission } from '../utils/adminRoles';

type AdminTab = 'catalogo' | 'planes' | 'config' | 'citas' | 'respaldo' | 'usuarios';
type ModalEditorTab = 'general' | 'colors' | 'specs';

const CATEGORIES: VehicleCategory[] = ['SUVs', 'Sedanes', 'Pick-Ups', 'Camiones'];

function formatBsWithRate(usd: number, rate: number): string {
  const bs = usd * rate;
  return (
    'Bs. ' +
    bs.toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function AdminDashboardPage() {
  const {
    state,
    syncStatus,
    navigate,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    duplicateVehicle,
    toggleVehicleActive,
    scheduleTestDrive,
    updateTestDriveStatus,
    deleteTestDrive,
    updatePlanOverride,
    resetPlanOverride,
    setBcvRate,
    addPickupOffice,
    updatePickupOffice,
    deletePickupOffice,
    updateSiteConfig,
    resetSiteConfig,
    resetCatalogVehicles,
    importPortalBackup,
    adminSession,
    adminAuthChecking,
    logoutAdmin,
    changeAdminCredentials,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('catalogo');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Permisos efectivos del usuario autenticado (RBAC)
  const canViewCatalog = hasAdminPermission(adminSession, 'catalog:view');
  const canEditCatalog = hasAdminPermission(adminSession, 'catalog:edit');
  const canViewPlans = hasAdminPermission(adminSession, 'plans:view');
  const canEditPlans = hasAdminPermission(adminSession, 'plans:edit');
  const canEditConfig = hasAdminPermission(adminSession, 'config:edit');
  const canManageCitas = hasAdminPermission(adminSession, 'citas:manage');
  const canManageBackup = hasAdminPermission(adminSession, 'backup:manage');
  const canManageUsers = hasAdminPermission(adminSession, 'users:manage');

  const allowedTabs = useMemo<AdminTab[]>(() => {
    const tabs: AdminTab[] = [];
    if (canViewCatalog || canEditCatalog) tabs.push('catalogo');
    if (canViewPlans || canEditPlans) tabs.push('planes');
    if (canEditConfig) tabs.push('config');
    if (canManageCitas) tabs.push('citas');
    if (canManageBackup) tabs.push('respaldo');
    if (canManageUsers) tabs.push('usuarios');
    return tabs;
  }, [
    canViewCatalog,
    canEditCatalog,
    canViewPlans,
    canEditPlans,
    canEditConfig,
    canManageCitas,
    canManageBackup,
    canManageUsers,
  ]);

  useEffect(() => {
    if (allowedTabs.length > 0 && !allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs[0]);
    }
  }, [allowedTabs, activeTab]);

  // Security / Change Password Modal state
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [secCurrentPassword, setSecCurrentPassword] = useState('');
  const [secNewUsername, setSecNewUsername] = useState('');
  const [secNewPassword, setSecNewPassword] = useState('');
  const [secConfirmPassword, setSecConfirmPassword] = useState('');
  const [secError, setSecError] = useState<string | null>(null);
  const [secSaving, setSecSaving] = useState(false);

  const openSecurityModal = () => {
    setSecCurrentPassword('');
    setSecNewUsername(adminSession?.username ?? 'admin');
    setSecNewPassword('');
    setSecConfirmPassword('');
    setSecError(null);
    setSecurityModalOpen(true);
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecError(null);
    if (secNewPassword.length < 8) {
      setSecError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (secNewPassword !== secConfirmPassword) {
      setSecError('La confirmación de contraseña no coincide.');
      return;
    }
    setSecSaving(true);
    try {
      const res = await changeAdminCredentials({
        currentPassword: secCurrentPassword,
        newUsername: secNewUsername.trim() || undefined,
        newPassword: secNewPassword,
      });
      if (!res.ok) {
        setSecError(res.error || 'No se pudieron actualizar las credenciales.');
        return;
      }
      setSecurityModalOpen(false);
      showToast('Credenciales de administrador actualizadas correctamente.');
    } finally {
      setSecSaving(false);
    }
  };

  const handleLogoutAdmin = async () => {
    await logoutAdmin();
  };

  const showToast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const bcvRate = state.bcvRate ?? EXCHANGE_RATE_BS;
  const offices =
    state.pickupOffices && state.pickupOffices.length > 0 ? state.pickupOffices : PICKUP_OFFICES;

  // =========================================================================
  // TAB 1: CATÁLOGO JAC (AÑADIR, MODIFICAR, DUPLICAR, OCULTAR, ELIMINAR)
  // =========================================================================
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<'all' | VehicleCategory>('all');
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<ModalEditorTab>('general');
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  const [vName, setVName] = useState('');
  const [vBrand, setVBrand] = useState<VehicleCategory>('SUVs');
  const [vYear, setVYear] = useState('2027');
  const [vCode, setVCode] = useState('');
  const [vTransmission, setVTransmission] = useState<TransmissionType>('Automática');
  const [vFuel, setVFuel] = useState<FuelType>('Gasolina');
  const [vHp, setVHp] = useState('150');
  const [vWarranty, setVWarranty] = useState('5 años o 150.000 km');
  const [vAvail, setVAvail] = useState<AvailabilityStatus>('Entrega Inmediata');
  const [vEntrada, setVEntrada] = useState('3500');
  const [vPartes, setVPartes] = useState('5');
  const [vCuota30, setVCuota30] = useState('950');
  const [vSegment, setVSegment] = useState<'Vehículos Personales' | 'Comerciales'>(
    'Vehículos Personales',
  );
  const [vSpecs, setVSpecs] = useState('');
  const [vImageUrl, setVImageUrl] = useState('');
  const [vHeroImageUrl, setVHeroImageUrl] = useState('');
  const [vHighlights, setVHighlights] = useState<string[]>([]);
  const [newHighlightDraft, setNewHighlightDraft] = useState('');
  const [vColors, setVColors] = useState<VehicleColorOption[]>([]);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#2898BA');
  const [vDetailedSpecs, setVDetailedSpecs] = useState<VehicleDetailedSpecs>({
    motor: [],
    chasis: [],
    dimensiones: [],
    equipamiento: [],
  });

  const filteredVehicles = useMemo(() => {
    const q = catalogSearch.toLowerCase().trim();
    return state.vehicles.filter((v) => {
      const catOk = catalogCategory === 'all' || v.brand === catalogCategory;
      const qOk =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        (v.brochureCode?.toLowerCase().includes(q) ?? false);
      return catOk && qOk;
    });
  }, [state.vehicles, catalogSearch, catalogCategory]);

  const openNewVehicleModal = () => {
    setEditingVehicle(null);
    setModalTab('general');
    setVName('');
    setVBrand('SUVs');
    setVYear('2027');
    setVCode('LDU27-NUEVO');
    setVTransmission('Automática');
    setVFuel('Gasolina');
    setVHp('150');
    setVWarranty('5 años o 150.000 km');
    setVAvail('Entrega Inmediata');
    setVEntrada('3500');
    setVPartes('5');
    setVCuota30('950');
    setVSegment('Vehículos Personales');
    setVSpecs('Plan Llévatelo de Una 2027 • Motor 1.5L Turbo • Pantalla táctil y cámara 360°');
    setVImageUrl('/models/arena-pro.jpg');
    setVHeroImageUrl('');
    setVHighlights(['Pagas $3.500', 'Inicial en 5 partes', '30 cuotas de $950/mes']);
    setVColors([
      { name: 'BLANCO PERLA', hex: '#F3F4F6', darkCheck: true },
      { name: 'AZUL OCEÁNICO', hex: '#2898BA' },
      { name: 'NEGRO OBSIDIANA', hex: '#141414' },
    ]);
    setVDetailedSpecs({
      motor: [
        ['Motor', '1.5L Turbo 4 Cilindros'],
        ['Transmisión', 'Automática'],
      ],
      chasis: [['Frenos', '4 discos + ABS + EBD + ESP']],
      dimensiones: [['Capacidad', '5 pasajeros']],
      equipamiento: [['Multimedia', 'Pantalla táctil + cámara de retroceso']],
    });
    setVehicleModalOpen(true);
  };

  const openEditVehicleModal = (v: Vehicle) => {
    setEditingVehicle(v);
    setModalTab('general');
    setVName(v.name);
    setVBrand(v.brand);
    setVYear(String(v.year ?? 2027));
    setVCode(v.brochureCode ?? '');
    setVTransmission(v.transmission ?? 'Sincrónica');
    setVFuel(v.fuelType ?? 'Gasolina');
    setVHp(String(v.powerHp ?? 120));
    setVWarranty(v.warranty ?? '5 años o 150.000 km');
    setVAvail(v.availability ?? 'Entrega Inmediata');
    setVEntrada(String(v.llevateloPlan?.pagoInicial ?? v.inicial ?? 3500));
    setVPartes(String(v.llevateloPlan?.partesInicial ?? 5));
    setVCuota30(String(v.llevateloPlan?.montoCuota ?? v.cuotasPrimeras24 ?? 950));
    setVSegment(
      v.llevateloPlan?.segment ?? (v.brand === 'Camiones' ? 'Comerciales' : 'Vehículos Personales'),
    );
    setVSpecs(v.specs);
    setVImageUrl(v.imageUrl);
    setVHeroImageUrl(v.heroImageUrl ?? '');
    setVHighlights(v.highlights ? [...v.highlights] : []);
    setVColors(v.colors ? v.colors.map((c) => ({ ...c })) : []);
    setVDetailedSpecs(
      v.detailedSpecs
        ? {
            motor: v.detailedSpecs.motor.map(([k, val]) => [k, val]),
            chasis: v.detailedSpecs.chasis.map(([k, val]) => [k, val]),
            dimensiones: v.detailedSpecs.dimensiones.map(([k, val]) => [k, val]),
            equipamiento: v.detailedSpecs.equipamiento.map(([k, val]) => [k, val]),
          }
        : { motor: [], chasis: [], dimensiones: [], equipamiento: [] },
    );
    setVehicleModalOpen(true);
  };

  const handleVehicleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'main' | 'hero',
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, 1000, 0.85);
      if (target === 'main') setVImageUrl(dataUrl);
      else setVHeroImageUrl(dataUrl);
    } catch {
      showToast('No se pudo cargar la imagen.', 'err');
    }
    e.target.value = '';
  };

  const handleAddSpecRow = (section: keyof VehicleDetailedSpecs) => {
    setVDetailedSpecs((prev) => ({
      ...prev,
      [section]: [...prev[section], ['', '']],
    }));
  };

  const handleChangeSpecRow = (
    section: keyof VehicleDetailedSpecs,
    idx: number,
    col: 0 | 1,
    val: string,
  ) => {
    setVDetailedSpecs((prev) => {
      const next = prev[section].map((pair, i) =>
        i === idx ? (col === 0 ? [val, pair[1]] : [pair[0], val]) as [string, string] : pair,
      );
      return { ...prev, [section]: next };
    });
  };

  const handleRemoveSpecRow = (section: keyof VehicleDetailedSpecs, idx: number) => {
    setVDetailedSpecs((prev) => ({
      ...prev,
      [section]: prev[section].filter((_, i) => i !== idx),
    }));
  };

  const handleSaveVehicleForm = (e: React.FormEvent) => {
    e.preventDefault();
    const entrada = Math.max(0, Number(vEntrada) || 0);
    const partes = Math.max(1, Number(vPartes) || 5);
    const cuota = Math.max(0, Number(vCuota30) || 0);
    const total = Number((entrada + 30 * cuota).toFixed(2));
    const finalImg = vImageUrl.trim() || '/models/arena-sport.jpg';

    const cleanDetailedSpecs: VehicleDetailedSpecs = {
      motor: vDetailedSpecs.motor.filter(([k, val]) => k.trim() || val.trim()),
      chasis: vDetailedSpecs.chasis.filter(([k, val]) => k.trim() || val.trim()),
      dimensiones: vDetailedSpecs.dimensiones.filter(([k, val]) => k.trim() || val.trim()),
      equipamiento: vDetailedSpecs.equipamiento.filter(([k, val]) => k.trim() || val.trim()),
    };

    const patch: Omit<Vehicle, 'id' | 'active'> = {
      name: vName.trim().toUpperCase(),
      marca: 'JAC Motors',
      brand: vBrand,
      catalogLine: vBrand === 'Camiones' ? 'COMERCIALES' : 'PASAJEROS',
      brochureCode: vCode.trim() || undefined,
      subtitle: `${vSegment === 'Comerciales' ? 'Comercial' : 'Vehículo Personal'} • ${vBrand} · Llévatelo de Una ${vYear}`,
      year: Number(vYear) || 2027,
      transmission: vTransmission,
      fuelType: vFuel,
      powerHp: Number(vHp) || undefined,
      warranty: vWarranty.trim() || '5 años o 150.000 km',
      availability: vAvail,
      highlights: vHighlights.filter((h) => h.trim()),
      colors: vColors.length > 0 ? vColors : undefined,
      detailedSpecs: cleanDetailedSpecs,
      inicial: entrada,
      cuotasPrimeras24: cuota,
      cuotasUltimas6: cuota,
      totalCuotasMensuales: 30,
      price: total,
      refQuotaLabel: `30 cuotas de $${cuota.toLocaleString('es-VE')}/mes · Inicial en ${partes} partes`,
      imageUrl: finalImg,
      heroImageUrl: vHeroImageUrl.trim() || undefined,
      isFullSceneImage: true,
      specs: vSpecs.trim(),
      llevateloPlan: {
        planName: `Plan Llévatelo de Una ${vYear}`,
        segment: vSegment,
        pagoInicial: entrada,
        partesInicial: partes,
        cuotasMensuales: 30,
        montoCuota: cuota,
        flyerImageUrl: finalImg,
        concesionario: 'JAC Obelisco · RIF J506349353',
      },
    };

    if (editingVehicle) {
      updateVehicle(editingVehicle.id, patch);
      showToast(`Vehículo "${patch.name}" modificado correctamente.`);
    } else {
      addVehicle(patch);
      showToast(`Nuevo vehículo "${patch.name}" añadido al catálogo JAC.`);
    }
    setVehicleModalOpen(false);
  };

  const handleDeleteVehicle = (v: Vehicle) => {
    const ok = window.confirm(
      `¿Eliminar definitivamente "${v.name}" del catálogo JAC? Puedes recuperarlo luego con "Restablecer 20 Oficiales".`,
    );
    if (!ok) return;
    deleteVehicle(v.id);
    showToast(`Vehículo "${v.name}" eliminado del catálogo.`);
  };

  // =========================================================================
  // TAB 2: GESTOR VISUAL DE PLANES Y TARIFAS (7 PLANES POR VEHÍCULO + BCV)
  // =========================================================================
  const [planVehicleId, setPlanVehicleId] = useState<string>(
    state.vehicles[0]?.id || 'jac-js2-arena-sport-mt',
  );
  const planVehicle =
    state.vehicles.find((v) => v.id === planVehicleId) || state.vehicles[0];

  const [bcvDraft, setBcvDraft] = useState<string>(bcvRate.toFixed(2));
  useEffect(() => {
    setBcvDraft(bcvRate.toFixed(2));
  }, [bcvRate]);

  // Editable draft for the selected vehicle's 7 plans
  const [planDraft, setPlanDraft] = useState<{
    lduEntrada: string;
    lduPartes: string;
    lduCuota: string;
    cd: [string, string, string];
    pf: [string, string, string];
    trav: [string, string];
    trav3: [string, string, string];
    fac: [string, string, string, string];
    fiao: [string, string, string, string];
    disabled: Set<JacPlanId>;
  }>({
    lduEntrada: '2999',
    lduPartes: '5',
    lduCuota: '799',
    cd: ['999.99', '2943.13', '2943.13'],
    pf: ['999.99', '1322.70', '3092.57'],
    trav: ['16779.30', '3077.70'],
    trav3: ['6986.70', '6986.70', '6986.70'],
    fac: ['799.18', '799.18', '2887.92', '799.18'],
    fiao: ['993.95', '993.95', '3621.00', '927.67'],
    disabled: new Set(),
  });

  useEffect(() => {
    if (!planVehicle) return;
    const base = getBasePdfPlanNumbers(planVehicle);
    const ov = state.planOverrides?.[planVehicle.id];
    const merged: VehiclePlanNumbers = ov ? { ...base, ...ov } : base;
    setPlanDraft({
      lduEntrada: String(planVehicle.llevateloPlan?.pagoInicial ?? planVehicle.inicial ?? 3000),
      lduPartes: String(planVehicle.llevateloPlan?.partesInicial ?? 5),
      lduCuota: String(planVehicle.llevateloPlan?.montoCuota ?? planVehicle.cuotasPrimeras24 ?? 800),
      cd: [
        String(merged.compraDirecta?.[0] ?? 999.99),
        String(merged.compraDirecta?.[1] ?? 3000),
        String(merged.compraDirecta?.[2] ?? 3000),
      ],
      pf: [
        String(merged.pagoFacil?.[0] ?? 999.99),
        String(merged.pagoFacil?.[1] ?? 1500),
        String(merged.pagoFacil?.[2] ?? 3200),
      ],
      trav: [String(merged.travesia?.[0] ?? 18000), String(merged.travesia?.[1] ?? 3200)],
      trav3: [
        String(merged.travesia3?.[0] ?? 7200),
        String(merged.travesia3?.[1] ?? 7200),
        String(merged.travesia3?.[2] ?? 7200),
      ],
      fac: [
        String(merged.facilito?.[0] ?? 850),
        String(merged.facilito?.[1] ?? 850),
        String(merged.facilito?.[2] ?? 3000),
        String(merged.facilito?.[3] ?? 850),
      ],
      fiao: [
        String(merged.llevateloFiao?.[0] ?? 1000),
        String(merged.llevateloFiao?.[1] ?? 1000),
        String(merged.llevateloFiao?.[2] ?? 3800),
        String(merged.llevateloFiao?.[3] ?? 950),
      ],
      disabled: new Set((ov?.disabledPlans ?? []) as JacPlanId[]),
    });
  }, [planVehicle, state.planOverrides]);

  const togglePlanDisabled = (pid: JacPlanId) => {
    setPlanDraft((prev) => {
      const next = new Set(prev.disabled);
      if (next.has(pid)) next.delete(pid);
      else next.add(pid);
      return { ...prev, disabled: next };
    });
  };

  const num = (s: string) => Math.max(0, Number(s.replace(',', '.')) || 0);

  const handleSavePlansForVehicle = () => {
    if (!planVehicle) return;
    const entrada = num(planDraft.lduEntrada);
    const partes = Math.max(1, Math.round(num(planDraft.lduPartes)));
    const cuota = num(planDraft.lduCuota);

    // Update Llévatelo 2027 directly on the vehicle
    updateVehicle(planVehicle.id, {
      inicial: entrada,
      cuotasPrimeras24: cuota,
      cuotasUltimas6: cuota,
      price: Number((entrada + 30 * cuota).toFixed(2)),
      refQuotaLabel: `30 cuotas de $${cuota.toLocaleString('es-VE')}/mes · Inicial en ${partes} partes`,
      llevateloPlan: {
        planName: planVehicle.llevateloPlan?.planName ?? 'Plan Llévatelo de Una 2027',
        segment:
          planVehicle.llevateloPlan?.segment ??
          (planVehicle.brand === 'Camiones' ? 'Comerciales' : 'Vehículos Personales'),
        pagoInicial: entrada,
        partesInicial: partes,
        cuotasMensuales: 30,
        montoCuota: cuota,
        flyerImageUrl: planVehicle.llevateloPlan?.flyerImageUrl ?? planVehicle.imageUrl,
        concesionario: planVehicle.llevateloPlan?.concesionario ?? 'JAC Obelisco · RIF J506349353',
      },
    });

    // Update the 6 PDF plan schedules + disabled flags
    updatePlanOverride(planVehicle.id, {
      compraDirecta: [num(planDraft.cd[0]), num(planDraft.cd[1]), num(planDraft.cd[2])],
      pagoFacil: [num(planDraft.pf[0]), num(planDraft.pf[1]), num(planDraft.pf[2])],
      travesia: [num(planDraft.trav[0]), num(planDraft.trav[1])],
      travesia3: [num(planDraft.trav3[0]), num(planDraft.trav3[1]), num(planDraft.trav3[2])],
      facilito: [
        num(planDraft.fac[0]),
        num(planDraft.fac[1]),
        num(planDraft.fac[2]),
        num(planDraft.fac[3]),
      ],
      llevateloFiao: [
        num(planDraft.fiao[0]),
        num(planDraft.fiao[1]),
        num(planDraft.fiao[2]),
        num(planDraft.fiao[3]),
      ],
      disabledPlans: Array.from(planDraft.disabled),
    });

    showToast(`Tarifas y planes de "${planVehicle.name}" actualizados en el catálogo y simulador.`);
  };

  // =========================================================================
  // TAB 3: CONFIGURACIÓN GENERAL + SEDES / CONCESIONARIOS
  // =========================================================================
  const [heroUrlDraft, setHeroUrlDraft] = useState(state.siteConfig.heroImageUrl || '');
  const [waCountryCode, setWaCountryCode] = useState('58');
  const [waLocalDraft, setWaLocalDraft] = useState(() => {
    const raw = state.siteConfig.whatsappNumber || '584120000001';
    return raw.startsWith('58') ? raw.slice(2) : raw;
  });
  const [newOfficeName, setNewOfficeName] = useState('');
  const [editingOfficeIdx, setEditingOfficeIdx] = useState<number | null>(null);
  const [editingOfficeVal, setEditingOfficeVal] = useState('');

  useEffect(() => {
    const raw = state.siteConfig.whatsappNumber || '584120000001';
    const matchedCode = ['58', '57', '34', '1'].find((c) => raw.startsWith(c)) || '58';
    setWaCountryCode(matchedCode);
    setWaLocalDraft(raw.startsWith(matchedCode) ? raw.slice(matchedCode.length) : raw);
  }, [state.siteConfig.whatsappNumber]);

  const handleSaveWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = waLocalDraft.replace(/\D/g, '');
    if (digits.length < 7) {
      showToast('Ingresa un número de WhatsApp válido (mínimo 7 dígitos).', 'err');
      return;
    }
    const fullNumber = `${waCountryCode}${digits}`;
    updateSiteConfig({ whatsappNumber: fullNumber });
    showToast(`WhatsApp interno actualizado a +${fullNumber} en todo el portal.`);
  };

  const handleHeroFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, 1600, 0.84);
      updateSiteConfig({ heroImageUrl: dataUrl });
      setHeroUrlDraft('');
      showToast('Banner principal actualizado en vivo.');
    } catch {
      showToast('No se pudo procesar la imagen seleccionada.', 'err');
    }
    e.target.value = '';
  };

  // =========================================================================
  // TAB 4: CITAS TEST DRIVE (AÑADIR, CAMBIAR ESTADO, ELIMINAR)
  // =========================================================================
  const [newCitaOpen, setNewCitaOpen] = useState(false);
  const [cVehicleId, setCVehicleId] = useState(state.vehicles[0]?.id || 'jac-js2-arena-sport-mt');
  const [cOffice, setCOffice] = useState(offices[0]);
  const [cDate, setCDate] = useState('2026-12-29');
  const [cSlot, setCSlot] = useState('10:30 AM');
  const [cNotes, setCNotes] = useState('');

  const handleAddManualCita = (e: React.FormEvent) => {
    e.preventDefault();
    const targetV = state.vehicles.find((v) => v.id === cVehicleId) || state.vehicles[0];
    if (!targetV) return;
    scheduleTestDrive({
      vehicleId: targetV.id,
      vehicleName: targetV.name,
      oficina: cOffice,
      date: cDate,
      timeSlot: cSlot,
      notes: cNotes.trim() || 'Registrada desde Panel Admin',
    });
    setCNotes('');
    setNewCitaOpen(false);
    showToast(`Cita creada para ${targetV.name}.`);
  };

  // =========================================================================
  // TAB 5: RESPALDO JSON (EXPORT / IMPORT)
  // =========================================================================
  const handleExportJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      schemaVersion: 7,
      siteConfig: state.siteConfig,
      vehicles: state.vehicles,
      planOverrides: state.planOverrides ?? {},
      bcvRate,
      pickupOffices: offices,
      testDrives: state.testDrives,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JAC_Motors_Respaldo_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Respaldo JSON descargado correctamente.');
  };

  const handleImportJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          siteConfig?: Partial<typeof state.siteConfig>;
          vehicles?: Vehicle[];
          planOverrides?: Record<string, VehiclePlanNumbers>;
          bcvRate?: number;
          pickupOffices?: string[];
        };
        if (!parsed.siteConfig && !parsed.vehicles && !parsed.planOverrides) {
          throw new Error('Estructura JSON inválida.');
        }
        importPortalBackup(parsed);
        showToast('Respaldo JSON importado y sincronizado en vivo.');
      } catch {
        showToast('El archivo seleccionado no es un respaldo JSON válido.', 'err');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const activeVehiclesCount = state.vehicles.filter((v) => v.active).length;

  if (adminAuthChecking) {
    return (
      <PortalLayout activeRoute="admin" bgClass="jac-atmosphere-bg" maxWidthClass="max-w-5xl">
        <div className="min-h-[55vh] flex items-center justify-center">
          <div className="rounded-2xl bg-white border border-gray-200/80 px-6 py-5 shadow-sm flex items-center gap-3 text-sm font-bold text-[#11181C]">
            <Lock className="w-4 h-4 text-[#2898BA] animate-pulse" />
            <span>Verificando sesión administrativa...</span>
          </div>
        </div>
      </PortalLayout>
    );
  }

  if (!adminSession) {
    return <AdminLoginGate />;
  }

  return (
    <PortalLayout activeRoute="admin" bgClass="jac-atmosphere-bg" maxWidthClass="max-w-7xl">
      {/* Executive Admin Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0A1628] via-[#122943] to-[#1A4361] text-white border border-white/10 shadow-[0_22px_50px_-24px_rgba(10,22,40,0.65)] p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4 dark-keep-light">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C5A467]/20 border border-[#C5A467]/45 text-[#F7E8C8] text-[10.5px] font-extrabold uppercase tracking-wider">
              <Settings className="w-3.5 h-3.5" />
              CENTRO DE CONTROL · ADMINISTRADOR JAC
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-sky-100 text-[10.5px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#67d4f2]" />
              <span>
                {adminSession.displayName} (@{adminSession.username})
              </span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2898BA]/25 border border-[#67d4f2]/45 text-[#E6F8FD] text-[10.5px] font-extrabold uppercase tracking-wider">
              {ADMIN_ROLE_MAP[adminSession.role]?.shortLabel ?? adminSession.role}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-bold border ${
                syncStatus === 'connected'
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  syncStatus === 'connected' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              {syncStatus === 'connected' ? 'Sincronización en vivo activa' : 'Modo local'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Panel de Administración <span className="text-[#67d4f2]">JAC Motors Venezuela</span>
          </h1>
          <p className="text-xs sm:text-sm text-sky-100/80 max-w-2xl">
            Añade, modifica, duplica o elimina vehículos, fichas técnicas, colores, tarifas de los
            7 planes oficiales, tasa BCV, sedes y citas de Test Drive desde una interfaz visual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
          <button
            type="button"
            onClick={() => navigate('shop')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-extrabold transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Ver Catálogo</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('pricing')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold shadow-md transition-colors cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Simulador</span>
          </button>
          <button
            type="button"
            onClick={openSecurityModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#C5A467]/20 hover:bg-[#C5A467]/30 border border-[#C5A467]/45 text-[#F7E8C8] text-xs font-extrabold transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Cambiar Clave</span>
          </button>
          <button
            type="button"
            onClick={handleLogoutAdmin}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/35 border border-red-400/40 text-red-100 text-xs font-extrabold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </section>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-bold shadow-sm jac-fade-up ${
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-500/15 dark:border-emerald-400/35 dark:text-emerald-300'
              : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-500/15 dark:border-red-400/35 dark:text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {toast.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-black/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Admin Navigation Tabs filtradas por Nivel de Acceso (RBAC) */}
      <nav
        aria-label="Secciones de administración"
        className="flex flex-wrap items-center gap-2 bg-white rounded-2xl border border-gray-200/80 p-2 shadow-xs"
      >
        {(
          [
            {
              id: 'catalogo' as AdminTab,
              label: `Catálogo JAC (${activeVehiclesCount}/${state.vehicles.length})`,
              icon: Car,
              allowed: canViewCatalog || canEditCatalog,
            },
            {
              id: 'planes' as AdminTab,
              label: 'Planes y Tarifas',
              icon: Layers,
              allowed: canViewPlans || canEditPlans,
            },
            {
              id: 'config' as AdminTab,
              label: 'Configuración y Sedes',
              icon: SlidersHorizontal,
              allowed: canEditConfig,
            },
            {
              id: 'citas' as AdminTab,
              label: `Citas Test Drive (${state.testDrives.length})`,
              icon: Calendar,
              allowed: canManageCitas,
            },
            {
              id: 'respaldo' as AdminTab,
              label: 'Respaldo JSON',
              icon: Database,
              allowed: canManageBackup,
            },
            {
              id: 'usuarios' as AdminTab,
              label: 'Usuarios y Accesos',
              icon: Users,
              allowed: canManageUsers,
            },
          ] as const
        )
          .filter((tab) => tab.allowed)
          .map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#2898BA] text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-[#11181C]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
      </nav>

      {/* ===================================================================
          TAB 1: CATÁLOGO JAC (AÑADIR, MODIFICAR, DUPLICAR, OCULTAR, ELIMINAR)
          =================================================================== */}
      {activeTab === 'catalogo' && (canViewCatalog || canEditCatalog) && (
        <section className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-5 sm:p-7 flex flex-col gap-5 jac-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#11181C]">
                Gestión Total del Catálogo JAC ({state.vehicles.length} vehículos)
              </h2>
              <p className="text-xs text-gray-500">
                {canEditCatalog
                  ? 'Añade nuevos modelos, modifica precios, colores y ficha técnica completa, duplica versiones o elimina unidades en 1 clic.'
                  : 'Vista de consulta de solo lectura según tu nivel de acceso asignado.'}
              </p>
            </div>
            {canEditCatalog ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const ok = window.confirm(
                      '¿Restablecer los 20 modelos oficiales JAC con los datos del brochure original?',
                    );
                    if (!ok) return;
                    resetCatalogVehicles();
                    showToast('Catálogo oficial de 20 vehículos JAC restablecido.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:border-[#2898BA] hover:text-[#2898BA] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restablecer Oficiales</span>
                </button>
                <button
                  type="button"
                  onClick={openNewVehicleModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Añadir Vehículo</span>
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f8fafc] border border-gray-200 text-[11px] font-extrabold text-gray-500">
                <Lock className="w-3.5 h-3.5 text-[#2898BA]" />
                <span>Modo Solo Lectura</span>
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Buscar vehículo por nombre, línea o código..."
                className="w-full rounded-xl border border-gray-200 bg-[#f8fafc] pl-10 pr-4 py-2.5 text-xs text-[#11181C] focus:outline-none focus:border-[#2898BA]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', ...CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatalogCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                    catalogCategory === cat
                      ? 'bg-[#2898BA] text-white'
                      : 'bg-[#f8fafc] border border-gray-200 text-gray-600 hover:border-[#2898BA]'
                  }`}
                >
                  {cat === 'all' ? 'Todos' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-gray-200 text-[10.5px] font-extrabold uppercase tracking-wider text-gray-400">
                  <th className="py-3 pr-3">Vehículo JAC</th>
                  <th className="py-3 px-3">Categoría / Planes</th>
                  <th className="py-3 px-3 text-right">Entrada 2027</th>
                  <th className="py-3 px-3 text-right">30 Cuotas</th>
                  <th className="py-3 px-3 text-center">Estado</th>
                  <th className="py-3 pl-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {filteredVehicles.map((v) => {
                  const pCount = countPlansForVehicle(v, state.planOverrides);
                  return (
                    <tr key={v.id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-14 rounded-xl bg-[#08121d] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                            <VehicleImage
                              src={v.imageUrl}
                              alt={v.name}
                              modelName={v.name}
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div>
                            <p className="font-extrabold text-[#11181C] text-sm">{v.name}</p>
                            <p className="text-[11px] text-gray-500">
                              {v.brochureCode || v.id} · {v.transmission} · {v.fuelType}
                              {v.powerHp ? ` · ${v.powerHp} HP` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-[#11181C] block">{v.brand}</span>
                        {(canViewPlans || canEditPlans) && (
                          <button
                            type="button"
                            onClick={() => {
                              setPlanVehicleId(v.id);
                              setActiveTab('planes');
                            }}
                            className="text-[10.5px] font-extrabold text-[#2898BA] hover:underline cursor-pointer"
                          >
                            {canEditPlans ? `Editar ${pCount} planes →` : `Ver ${pCount} planes →`}
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-extrabold text-[#2898BA] tabular-nums">
                        {formatUsdComma(v.llevateloPlan?.pagoInicial ?? v.inicial ?? 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-[#11181C] tabular-nums">
                        {formatUsdComma(v.llevateloPlan?.montoCuota ?? v.cuotasPrimeras24 ?? 0)}/mes
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          disabled={!canEditCatalog}
                          onClick={() => canEditCatalog && toggleVehicleActive(v.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-extrabold ${
                            v.active
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/35'
                              : 'bg-gray-100 text-gray-500 border border-gray-200'
                          } ${canEditCatalog ? 'cursor-pointer' : 'opacity-75 cursor-default'}`}
                        >
                          {v.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{v.active ? 'Visible' : 'Oculto'}</span>
                        </button>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        {canEditCatalog ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditVehicleModal(v)}
                              title="Modificar vehículo, colores y ficha"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-gray-200 bg-[#f8fafc] hover:border-[#2898BA] hover:text-[#2898BA] font-bold text-[#11181C] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                duplicateVehicle(v.id);
                                showToast(`Copia de "${v.name}" creada al inicio del catálogo.`);
                              }}
                              title="Duplicar vehículo"
                              className="p-1.5 rounded-xl border border-gray-200 bg-[#f8fafc] hover:border-[#2898BA] hover:text-[#2898BA] text-gray-600 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteVehicle(v)}
                              title="Eliminar vehículo"
                              className="p-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 dark:bg-red-500/15 dark:border-red-400/35 dark:text-red-300 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10.5px] font-semibold text-gray-400">Solo lectura</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ===================================================================
          TAB 2: PLANES Y TARIFAS (CONTROL VISUAL DE LOS 7 PLANES + BCV)
          =================================================================== */}
      {activeTab === 'planes' && (canViewPlans || canEditPlans) && planVehicle && (
        <section className="flex flex-col gap-5 jac-fade-up">
          {!canEditPlans && (
            <div className="rounded-2xl border border-[#2898BA]/30 bg-[#E6F4F8] dark:bg-[#11314F] px-4 py-3 flex items-center gap-2.5 text-xs font-bold text-[#1B4E63] dark:text-[#67D4F2]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                Modo Solo Lectura: puedes consultar los 7 planes oficiales y la tasa BCV vigente, pero tu nivel de acceso no permite guardar cambios.
              </span>
            </div>
          )}
          {/* Top Selector + Global BCV Rate */}
          <div className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-5 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2898BA]" />
                <h2 className="text-base sm:text-lg font-extrabold text-[#11181C]">
                  Editor Visual de los 7 Planes Oficiales JAC
                </h2>
              </div>
              <p className="text-xs text-gray-500">
                Selecciona un vehículo para modificar los montos o activar/desactivar cualquiera de
                sus 7 planes en el Simulador y el Catálogo.
              </p>
              <select
                value={planVehicle.id}
                onChange={(e) => setPlanVehicleId(e.target.value)}
                className="mt-1 w-full max-w-xl rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm font-extrabold text-[#11181C] focus:outline-none focus:border-[#2898BA]"
              >
                {state.vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.brand})
                  </option>
                ))}
              </select>
            </div>

            {/* Global BCV Rate Control */}
            <div className="flex flex-wrap items-end gap-2 rounded-2xl bg-[#f8fafc] border border-gray-200/80 p-3.5">
              <label className="flex flex-col gap-1">
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider text-gray-500">
                  <DollarSign className="w-3 h-3 text-[#2898BA]" />
                  Tasa BCV Global (Bs/$)
                </span>
                <input
                  type="number"
                  step="0.1"
                  min="1"
                  disabled={!canEditPlans}
                  value={bcvDraft}
                  onChange={(e) => setBcvDraft(e.target.value)}
                  className="w-32 rounded-xl border border-gray-200 bg-white px-3 py-2 font-mono text-sm font-extrabold text-[#2898BA] disabled:opacity-65"
                />
              </label>
              {canEditPlans && (
                <button
                  type="button"
                  onClick={() => {
                    const val = num(bcvDraft);
                    if (val <= 0) return;
                    setBcvRate(val);
                    showToast(`Tasa BCV global actualizada a Bs. ${val.toFixed(2)} / $.`);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold cursor-pointer"
                >
                  Aplicar BCV
                </button>
              )}
            </div>
          </div>

          {/* 7 Editable Plan Cards */}
          <fieldset
            disabled={!canEditPlans}
            className="grid grid-cols-1 md:grid-cols-2 gap-4 border-0 p-0 m-0"
          >
            {/* 1. Llévatelo de Una 2027 */}
            {(() => {
              const disabled = planDraft.disabled.has('llevatelo-2027');
              const total = num(planDraft.lduEntrada) + 30 * num(planDraft.lduCuota);
              return (
                <div
                  className={`rounded-3xl bg-white border p-5 flex flex-col gap-3.5 shadow-xs ${
                    disabled ? 'opacity-60 border-gray-200' : 'border-[#2898BA]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A5D28] dark:text-[#DFC48F]">
                        Plan 2027 · {JAC_OFFICIAL_PLANS_META['llevatelo-2027'].name}
                      </span>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Total ref.: <strong className="font-mono text-[#11181C]">{formatUsdComma(total)}</strong>{' '}
                        ({formatBsWithRate(total, bcvRate)})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePlanDisabled('llevatelo-2027')}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${
                        disabled
                          ? 'bg-gray-100 text-gray-500'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      }`}
                    >
                      {disabled ? 'Oculto' : 'Activo'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="flex flex-col gap-1">
                      <span className="text-[10.5px] font-bold text-gray-600">Entrada ($)</span>
                      <input
                        type="number"
                        step="0.01"
                        value={planDraft.lduEntrada}
                        onChange={(e) => setPlanDraft((p) => ({ ...p, lduEntrada: e.target.value }))}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10.5px] font-bold text-gray-600">Partes Inicial</span>
                      <input
                        type="number"
                        min={1}
                        value={planDraft.lduPartes}
                        onChange={(e) => setPlanDraft((p) => ({ ...p, lduPartes: e.target.value }))}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[10.5px] font-bold text-gray-600">30 Cuotas ($)</span>
                      <input
                        type="number"
                        step="0.01"
                        value={planDraft.lduCuota}
                        onChange={(e) => setPlanDraft((p) => ({ ...p, lduCuota: e.target.value }))}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                      />
                    </label>
                  </div>
                </div>
              );
            })()}

            {/* 2. CrediJAC Facilito de JAC */}
            {(() => {
              const disabled = planDraft.disabled.has('facilito');
              const total =
                num(planDraft.fac[0]) +
                6 * num(planDraft.fac[1]) +
                num(planDraft.fac[2]) +
                20 * num(planDraft.fac[3]);
              return (
                <div
                  className={`rounded-3xl bg-white border p-5 flex flex-col gap-3.5 shadow-xs ${
                    disabled ? 'opacity-60 border-gray-200' : 'border-gray-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2898BA]">
                        CrediJAC · Facilito de JAC
                      </span>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Total ref.: <strong className="font-mono text-[#11181C]">{formatUsdComma(total)}</strong>{' '}
                        ({formatBsWithRate(total, bcvRate)})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePlanDisabled('facilito')}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${
                        disabled
                          ? 'bg-gray-100 text-gray-500'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      }`}
                    >
                      {disabled ? 'Oculto' : 'Activo'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['Firma ($)', '6 Pagos ($)', 'Especial ($)', '20 Cuotas ($)'] as const).map(
                      (lbl, i) => (
                        <label key={lbl} className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-gray-600">{lbl}</span>
                          <input
                            type="number"
                            step="0.01"
                            value={planDraft.fac[i]}
                            onChange={(e) =>
                              setPlanDraft((p) => {
                                const next = [...p.fac] as [string, string, string, string];
                                next[i] = e.target.value;
                                return { ...p, fac: next };
                              })
                            }
                            className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                          />
                        </label>
                      ),
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 3. CrediJAC Llévatelo Fiao */}
            {(() => {
              const disabled = planDraft.disabled.has('llevatelo-fiao');
              const total =
                num(planDraft.fiao[0]) +
                5 * num(planDraft.fiao[1]) +
                num(planDraft.fiao[2]) +
                15 * num(planDraft.fiao[3]);
              return (
                <div
                  className={`rounded-3xl bg-white border p-5 flex flex-col gap-3.5 shadow-xs ${
                    disabled ? 'opacity-60 border-gray-200' : 'border-gray-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2898BA]">
                        CrediJAC · Llévatelo Fiao
                      </span>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Total ref.: <strong className="font-mono text-[#11181C]">{formatUsdComma(total)}</strong>{' '}
                        ({formatBsWithRate(total, bcvRate)})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePlanDisabled('llevatelo-fiao')}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${
                        disabled
                          ? 'bg-gray-100 text-gray-500'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      }`}
                    >
                      {disabled ? 'Oculto' : 'Activo'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['Firma ($)', '5 Pagos 30%', 'Especial ($)', '15 Cuotas ($)'] as const).map(
                      (lbl, i) => (
                        <label key={lbl} className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-gray-600">{lbl}</span>
                          <input
                            type="number"
                            step="0.01"
                            value={planDraft.fiao[i]}
                            onChange={(e) =>
                              setPlanDraft((p) => {
                                const next = [...p.fiao] as [string, string, string, string];
                                next[i] = e.target.value;
                                return { ...p, fiao: next };
                              })
                            }
                            className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                          />
                        </label>
                      ),
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 4. Compra Directa (5 cuotas) */}
            {(() => {
              const disabled = planDraft.disabled.has('compra-directa');
              const total =
                num(planDraft.cd[0]) + 5 * num(planDraft.cd[1]) + num(planDraft.cd[2]);
              return (
                <div
                  className={`rounded-3xl bg-white border p-5 flex flex-col gap-3.5 shadow-xs ${
                    disabled ? 'opacity-60 border-gray-200' : 'border-gray-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                        Compra Directa (5 Cuotas)
                      </span>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Total ref.: <strong className="font-mono text-[#11181C]">{formatUsdComma(total)}</strong>{' '}
                        ({formatBsWithRate(total, bcvRate)})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePlanDisabled('compra-directa')}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${
                        disabled
                          ? 'bg-gray-100 text-gray-500'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      }`}
                    >
                      {disabled ? 'Oculto' : 'Activo'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Día 1 ($)', '5 Cuotas ($)', 'Previo Entrega ($)'] as const).map((lbl, i) => (
                      <label key={lbl} className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-gray-600">{lbl}</span>
                        <input
                          type="number"
                          step="0.01"
                          value={planDraft.cd[i]}
                          onChange={(e) =>
                            setPlanDraft((p) => {
                              const next = [...p.cd] as [string, string, string];
                              next[i] = e.target.value;
                              return { ...p, cd: next };
                            })
                          }
                          className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* 5. Pago Fácil (12 cuotas) */}
            {(() => {
              const disabled = planDraft.disabled.has('pago-facil');
              const total =
                num(planDraft.pf[0]) + 12 * num(planDraft.pf[1]) + num(planDraft.pf[2]);
              return (
                <div
                  className={`rounded-3xl bg-white border p-5 flex flex-col gap-3.5 shadow-xs ${
                    disabled ? 'opacity-60 border-gray-200' : 'border-gray-200/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                        Compra Directa · Pago Fácil (12 Cuotas)
                      </span>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Total ref.: <strong className="font-mono text-[#11181C]">{formatUsdComma(total)}</strong>{' '}
                        ({formatBsWithRate(total, bcvRate)})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePlanDisabled('pago-facil')}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${
                        disabled
                          ? 'bg-gray-100 text-gray-500'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                      }`}
                    >
                      {disabled ? 'Oculto' : 'Activo'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Empátate ($)', '12 Cuotas ($)', 'Previo Entrega ($)'] as const).map(
                      (lbl, i) => (
                        <label key={lbl} className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-gray-600">{lbl}</span>
                          <input
                            type="number"
                            step="0.01"
                            value={planDraft.pf[i]}
                            onChange={(e) =>
                              setPlanDraft((p) => {
                                const next = [...p.pf] as [string, string, string];
                                next[i] = e.target.value;
                                return { ...p, pf: next };
                              })
                            }
                            className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                          />
                        </label>
                      ),
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 6. Travesía (2 pagos) + 7. Travesía 3 Pagos */}
            <div className="grid grid-cols-1 gap-4">
              {(() => {
                const disabled = planDraft.disabled.has('travesia');
                const total = num(planDraft.trav[0]) + num(planDraft.trav[1]);
                return (
                  <div
                    className={`rounded-3xl bg-white border p-5 flex flex-col gap-3 shadow-xs ${
                      disabled ? 'opacity-60 border-gray-200' : 'border-gray-200/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                          Compra Directa · Travesía (2 Pagos)
                        </span>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Total: <strong className="font-mono text-[#11181C]">{formatUsdComma(total)}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePlanDisabled('travesia')}
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${
                          disabled
                            ? 'bg-gray-100 text-gray-500'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        }`}
                      >
                        {disabled ? 'Oculto' : 'Activo'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-gray-600">Cuota 1 Firma ($)</span>
                        <input
                          type="number"
                          step="0.01"
                          value={planDraft.trav[0]}
                          onChange={(e) =>
                            setPlanDraft((p) => ({ ...p, trav: [e.target.value, p.trav[1]] }))
                          }
                          className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-gray-600">Cuota 2 Entrega ($)</span>
                        <input
                          type="number"
                          step="0.01"
                          value={planDraft.trav[1]}
                          onChange={(e) =>
                            setPlanDraft((p) => ({ ...p, trav: [p.trav[0], e.target.value] }))
                          }
                          className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                        />
                      </label>
                    </div>
                  </div>
                );
              })()}

              {(() => {
                const disabled = planDraft.disabled.has('travesia-3-pagos');
                const total =
                  num(planDraft.trav3[0]) + num(planDraft.trav3[1]) + num(planDraft.trav3[2]);
                return (
                  <div
                    className={`rounded-3xl bg-white border p-5 flex flex-col gap-3 shadow-xs ${
                      disabled ? 'opacity-60 border-gray-200' : 'border-gray-200/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                          Compra Directa · Travesía 3 Pagos
                        </span>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Total: <strong className="font-mono text-[#11181C]">{formatUsdComma(total)}</strong>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePlanDisabled('travesia-3-pagos')}
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${
                          disabled
                            ? 'bg-gray-100 text-gray-500'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                        }`}
                      >
                        {disabled ? 'Oculto' : 'Activo'}
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Cuota 1 ($)', 'Cuota 2 ($)', 'Cuota 3 ($)'] as const).map((lbl, i) => (
                        <label key={lbl} className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-gray-600">{lbl}</span>
                          <input
                            type="number"
                            step="0.01"
                            value={planDraft.trav3[i]}
                            onChange={(e) =>
                              setPlanDraft((p) => {
                                const next = [...p.trav3] as [string, string, string];
                                next[i] = e.target.value;
                                return { ...p, trav3: next };
                              })
                            }
                            className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 font-mono text-xs font-bold text-[#11181C]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </fieldset>

          {/* Save / Reset Plan Actions */}
          {canEditPlans && (
            <div className="bg-white rounded-2xl border border-gray-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  resetPlanOverride(planVehicle.id);
                  showToast(`Tarifas PDF originales restauradas para ${planVehicle.name}.`);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:border-[#2898BA] hover:text-[#2898BA] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar Tarifas Originales</span>
              </button>

              <button
                type="button"
                onClick={handleSavePlansForVehicle}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs sm:text-sm font-extrabold shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Guardar los 7 Planes de {planVehicle.name}</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* ===================================================================
          TAB 3: CONFIGURACIÓN GENERAL Y SEDES / CONCESIONARIOS
          =================================================================== */}
      {activeTab === 'config' && canEditConfig && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start jac-fade-up">
          {/* Left Column: WhatsApp, Sedes CRUD, Modules */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            {/* WhatsApp & Contact Card */}
            <section className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                <span className="w-9 h-9 rounded-xl bg-[#25d366]/15 text-[#16a34a] dark:text-[#4ade80] flex items-center justify-center">
                  <Phone className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#11181C]">
                    Canal WhatsApp y Mesa Interna
                  </h2>
                  <p className="text-xs text-gray-500">
                    Actualiza el número de destino para tarjetas, simulador, Test Drive y Concierge.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveWhatsApp} className="flex items-end gap-2">
                <label className="w-24 flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">Código</span>
                  <select
                    value={waCountryCode}
                    onChange={(e) => setWaCountryCode(e.target.value)}
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2.5 text-xs font-mono font-bold text-[#11181C]"
                  >
                    <option value="58">+58 (VE)</option>
                    <option value="57">+57 (CO)</option>
                    <option value="1">+1 (US)</option>
                    <option value="34">+34 (ES)</option>
                  </select>
                </label>
                <label className="flex-1 flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">
                    Número WhatsApp (sin 0 inicial)
                  </span>
                  <input
                    type="tel"
                    value={waLocalDraft}
                    onChange={(e) => setWaLocalDraft(e.target.value)}
                    placeholder="4121234567"
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-sm font-mono font-bold text-[#11181C] focus:outline-none focus:border-[#2898BA]"
                  />
                </label>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#25d366] hover:bg-[#1ebe5b] text-white text-xs font-extrabold shadow-xs cursor-pointer shrink-0"
                >
                  Aplicar
                </button>
              </form>

              <div className="grid grid-cols-1 gap-3 pt-2 border-t border-gray-100">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">Nombre de Mesa / Canal</span>
                  <input
                    type="text"
                    value={state.siteConfig.advisorName}
                    onChange={(e) => updateSiteConfig({ advisorName: e.target.value })}
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2 text-xs font-semibold text-[#11181C]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">Ubicación / Sedes (Pie)</span>
                  <input
                    type="text"
                    value={state.siteConfig.locationLabel}
                    onChange={(e) => updateSiteConfig({ locationLabel: e.target.value })}
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2 text-xs font-semibold text-[#11181C]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">Horario de Atención</span>
                  <input
                    type="text"
                    value={state.siteConfig.businessHours}
                    onChange={(e) => updateSiteConfig({ businessHours: e.target.value })}
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2 text-xs font-semibold text-[#11181C]"
                  />
                </label>
              </div>
            </section>

            {/* Dealerships / Sedes CRUD Manager */}
            <section className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                <span className="w-9 h-9 rounded-xl bg-[#2898BA]/15 text-[#2898BA] flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#11181C]">
                    Sedes y Concesionarios ({offices.length})
                  </h2>
                  <p className="text-xs text-gray-500">
                    Añade, renombra o elimina sedes disponibles para Test Drive y retiros.
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newOfficeName}
                  onChange={(e) => setNewOfficeName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newOfficeName.trim()) {
                      e.preventDefault();
                      addPickupOffice(newOfficeName);
                      setNewOfficeName('');
                      showToast('Nueva sede añadida.');
                    }
                  }}
                  placeholder="Ej. JAC Maracay — Av. Bolívar"
                  className="flex-1 rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2 text-xs font-semibold text-[#11181C]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newOfficeName.trim()) return;
                    addPickupOffice(newOfficeName);
                    setNewOfficeName('');
                    showToast('Nueva sede añadida.');
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir</span>
                </button>
              </div>

              <ul className="flex flex-col gap-2">
                {offices.map((office, idx) => (
                  <li
                    key={`${office}-${idx}`}
                    className="rounded-xl bg-[#f8fafc] border border-gray-200/80 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    {editingOfficeIdx === idx ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editingOfficeVal}
                          onChange={(e) => setEditingOfficeVal(e.target.value)}
                          className="flex-1 rounded-lg border border-[#2898BA] bg-white px-2.5 py-1 text-xs font-semibold text-[#11181C]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editingOfficeVal.trim()) {
                              updatePickupOffice(idx, editingOfficeVal);
                              showToast('Sede actualizada.');
                            }
                            setEditingOfficeIdx(null);
                          }}
                          className="p-1.5 rounded-lg bg-[#2898BA] text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="text-xs font-bold text-[#11181C] flex items-center gap-2 min-w-0 truncate">
                          <Building2 className="w-3.5 h-3.5 text-[#2898BA] shrink-0" />
                          <span className="truncate">{office}</span>
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOfficeIdx(idx);
                              setEditingOfficeVal(office);
                            }}
                            title="Editar sede"
                            className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={offices.length <= 1}
                            onClick={() => {
                              deletePickupOffice(idx);
                              showToast('Sede eliminada.');
                            }}
                            title="Eliminar sede"
                            className="p-1.5 rounded-lg hover:bg-red-100 text-red-500 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Right Column: Hero Banner, Spotlight & Feature Switches */}
          <div className="lg:col-span-6 flex flex-col gap-6">
            <section className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
                <span className="w-9 h-9 rounded-xl bg-[#2898BA]/15 text-[#2898BA] flex items-center justify-center">
                  <ImageIcon className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#11181C]">
                    Banner Principal, Anuncio y Destacados
                  </h2>
                  <p className="text-xs text-gray-500">
                    Personaliza la portada, anuncio superior y modelos Spotlight.
                  </p>
                </div>
              </div>

              <div className="relative h-36 rounded-2xl overflow-hidden bg-[#0A1628] border border-gray-200/70">
                <img
                  src={state.siteConfig.heroImageUrl || defaultHeroBannerImg}
                  alt="Vista previa banner principal"
                  className="w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 bg-[#0A1628]"
                  style={{ opacity: state.siteConfig.heroOverlayOpacity / 100 }}
                />
                <div className="absolute inset-0 p-4 flex flex-col justify-end text-white dark-keep-light">
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#67d4f2]">
                    {state.siteConfig.heroEyebrow}
                  </span>
                  <p className="text-lg font-extrabold tracking-tight">
                    {state.siteConfig.heroTitleLight}
                    {state.siteConfig.heroTitleBold}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {HERO_BACKGROUND_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      updateSiteConfig({ heroImageUrl: preset.url });
                      showToast(`Portada cambiada a "${preset.label}".`);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      (state.siteConfig.heroImageUrl || '') === preset.url
                        ? 'bg-[#2898BA] border-[#2898BA] text-white'
                        : 'bg-[#f8fafc] border-gray-200 text-gray-600 hover:border-[#2898BA]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="url"
                  value={heroUrlDraft}
                  onChange={(e) => setHeroUrlDraft(e.target.value)}
                  placeholder="O pega URL de imagen externa..."
                  className="flex-1 min-w-[180px] rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs text-[#11181C]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!heroUrlDraft.trim()) return;
                    updateSiteConfig({ heroImageUrl: heroUrlDraft.trim() });
                    showToast('URL de portada aplicada.');
                  }}
                  className="px-3 py-2 rounded-xl bg-[#2898BA] text-white text-xs font-bold cursor-pointer"
                >
                  Usar URL
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 bg-[#f8fafc] hover:border-[#2898BA] text-xs font-bold text-[#11181C] cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#2898BA]" />
                  <span>Subir JPG</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs font-bold text-gray-600">
                  <span>Oscurecimiento del Banner (Overlay)</span>
                  <span className="font-mono text-[#2898BA]">
                    {state.siteConfig.heroOverlayOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={85}
                  value={state.siteConfig.heroOverlayOpacity}
                  onChange={(e) =>
                    updateSiteConfig({ heroOverlayOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-[#2898BA] cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">
                  Texto del Banner de Anuncio Superior
                </span>
                <textarea
                  rows={2}
                  value={state.siteConfig.promoBannerText}
                  onChange={(e) => updateSiteConfig({ promoBannerText: e.target.value })}
                  className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2 text-xs text-[#11181C]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">
                    Modelo Destacado #1 (Spotlight)
                  </span>
                  <select
                    value={state.siteConfig.spotlightModelIds[0]}
                    onChange={(e) =>
                      updateSiteConfig({
                        spotlightModelIds: [e.target.value, state.siteConfig.spotlightModelIds[1]],
                      })
                    }
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs font-bold text-[#11181C]"
                  >
                    {state.vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold text-gray-600">
                    Modelo Destacado #2 (Spotlight)
                  </span>
                  <select
                    value={state.siteConfig.spotlightModelIds[1]}
                    onChange={(e) =>
                      updateSiteConfig({
                        spotlightModelIds: [state.siteConfig.spotlightModelIds[0], e.target.value],
                      })
                    }
                    className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs font-bold text-[#11181C]"
                  >
                    {state.vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            {/* Modules & Visibility Switches */}
            <section className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#11181C]">
                    Módulos Activos del Portal
                  </h2>
                  <p className="text-xs text-gray-500">
                    Enciende o apaga secciones en tiempo real.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetSiteConfig();
                    showToast('Configuración visual restablecida a valores de fábrica.');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-gray-200 text-[11px] font-bold text-gray-600 hover:border-[#2898BA] hover:text-[#2898BA] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restablecer</span>
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {(
                  [
                    { key: 'promoBannerEnabled', label: 'Barra superior de anuncios internos' },
                    { key: 'trustPillarsEnabled', label: 'Pilares ejecutivos bajo el hero' },
                    { key: 'spotlightEnabled', label: 'Unidades Destacadas (Spotlight)' },
                    { key: 'advisorSectionEnabled', label: 'Mesa de Coordinación al pie' },
                    { key: 'floatingWhatsappEnabled', label: 'Concierge Ejecutivo Flotante' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#f8fafc] border border-gray-200/75 px-4 py-2.5 cursor-pointer"
                  >
                    <span className="text-xs font-extrabold text-[#11181C]">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={state.siteConfig[item.key]}
                      onChange={(e) => updateSiteConfig({ [item.key]: e.target.checked })}
                      className="w-4 h-4 accent-[#2898BA] cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 4: CITAS TEST DRIVE (AÑADIR, CAMBIAR ESTADO, ELIMINAR)
          =================================================================== */}
      {activeTab === 'citas' && canManageCitas && (
        <section className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-5 sm:p-7 flex flex-col gap-5 jac-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#11181C]">
                Agenda de Test Drive y Visitas Ejecutivas ({state.testDrives.length})
              </h2>
              <p className="text-xs text-gray-500">
                Crea nuevas citas manualmente, actualiza su estado o elimina registros antiguos.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNewCitaOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{newCitaOpen ? 'Cerrar Formulario' : 'Añadir Cita Manual'}</span>
            </button>
          </div>

          {newCitaOpen && (
            <form
              onSubmit={handleAddManualCita}
              className="rounded-2xl bg-[#f8fafc] border border-[#2898BA]/35 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end jac-fade-up"
            >
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">Vehículo JAC</span>
                <select
                  value={cVehicleId}
                  onChange={(e) => setCVehicleId(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-[#11181C]"
                >
                  {state.vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">Sede</span>
                <select
                  value={cOffice}
                  onChange={(e) => setCOffice(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-[#11181C]"
                >
                  {offices.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">Fecha</span>
                <input
                  type="date"
                  required
                  value={cDate}
                  onChange={(e) => setCDate(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 font-mono text-xs font-bold text-[#11181C]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">Bloque horario</span>
                <select
                  value={cSlot}
                  onChange={(e) => setCSlot(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 font-mono text-xs font-bold text-[#11181C]"
                >
                  {['09:00 AM', '10:30 AM', '12:00 PM', '02:00 PM', '03:30 PM', '04:30 PM'].map(
                    (slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2 lg:col-span-4">
                <span className="text-[11px] font-bold text-gray-600">Nota / Nombre de contacto</span>
                <input
                  type="text"
                  value={cNotes}
                  onChange={(e) => setCNotes(e.target.value)}
                  placeholder="Ej. Cliente corporativo · Evaluación Trade-In"
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-[#11181C]"
                />
              </label>

              <button
                type="submit"
                className="py-2 px-4 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold cursor-pointer"
              >
                Guardar Cita
              </button>
            </form>
          )}

          {state.testDrives.length === 0 ? (
            <div className="rounded-2xl bg-[#f8fafc] border border-gray-200 p-8 text-center text-sm text-gray-500">
              No hay citas de Test Drive registradas.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.testDrives.map((td) => {
                const waConfirm = buildInternalWhatsAppUrl(
                  {
                    marca: 'JAC Motors',
                    model: td.vehicleName,
                    category: 'Seguimiento Test Drive',
                    extraNote: `Folio #${td.folio} · Sede: ${td.oficina} · Fecha: ${td.date} ${td.timeSlot} · Estatus: ${td.status}`,
                  },
                  state.siteConfig.whatsappNumber,
                );
                return (
                  <article
                    key={td.id}
                    className="rounded-2xl border border-gray-200/80 bg-[#f8fafc] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] font-extrabold text-[#2898BA]">
                          #{td.folio}
                        </span>
                        <h3 className="text-sm font-extrabold text-[#11181C] mt-0.5">
                          {td.vehicleName}
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">{td.oficina}</p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                          td.status === 'Confirmada'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : td.status === 'Completada'
                              ? 'bg-[#E6F4F8] text-[#1B4E63]'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                        }`}
                      >
                        {td.status}
                      </span>
                    </div>

                    <div className="text-xs text-gray-600 flex flex-col gap-1 border-y border-gray-200/70 py-2.5">
                      <p>
                        <strong>Fecha y hora:</strong>{' '}
                        <span className="font-mono">
                          {td.date} · {td.timeSlot}
                        </span>
                      </p>
                      {td.notes && (
                        <p>
                          <strong>Detalle:</strong> {td.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {(['Pendiente', 'Confirmada', 'Completada'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              updateTestDriveStatus(td.id, st);
                              showToast(`Cita #${td.folio} marcada como "${st}".`);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold border cursor-pointer transition-colors ${
                              td.status === st
                                ? 'bg-[#2898BA] border-[#2898BA] text-white'
                                : 'bg-white border-gray-200 text-gray-600 hover:border-[#2898BA]'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <a
                          href={waConfirm}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#25d366] hover:bg-[#1ebe5b] text-white text-[11px] font-extrabold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            deleteTestDrive(td.id);
                            showToast(`Cita #${td.folio} eliminada.`);
                          }}
                          title="Eliminar cita"
                          className="p-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-600 hover:text-white text-red-600 dark:bg-red-500/15 dark:border-red-400/35 dark:text-red-300 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================
          TAB 5: RESPALDO JSON Y ESTADO DEL SISTEMA
          =================================================================== */}
      {activeTab === 'respaldo' && canManageBackup && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 jac-fade-up">
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200/80 shadow-sm p-6 flex flex-col gap-5">
            <div className="flex items-center gap-2.5 border-b border-gray-100 pb-3">
              <span className="w-9 h-9 rounded-xl bg-[#2898BA]/15 text-[#2898BA] flex items-center justify-center">
                <HardDrive className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#11181C]">
                  Exportar e Importar Respaldo del Portal (.JSON)
                </h2>
                <p className="text-xs text-gray-500">
                  Guarda o restaura una copia completa con configuración, vehículos, tarifas de los
                  7 planes, tasa BCV y sedes.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#f8fafc] border border-gray-200/80 p-4 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold text-[#11181C]">Exportar Respaldo JSON</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Descarga un `.json` con todo el catálogo, planes y configuración actual.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportJsonBackup}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar Respaldo</span>
                </button>
              </div>

              <div className="rounded-2xl bg-[#f8fafc] border border-gray-200/80 p-4 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold text-[#11181C]">Importar Respaldo JSON</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Restaura configuración, vehículos, tarifas y sedes desde un respaldo previo.
                  </p>
                </div>
                <label className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#2898BA] bg-[#E6F4F8] hover:bg-[#2898BA] hover:text-white text-[#1B4E63] text-xs font-extrabold cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>Seleccionar Archivo .JSON</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportJsonBackup}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 jac-spotlight-dark text-white rounded-3xl p-6 border border-white/10 shadow-md flex flex-col justify-between gap-4 dark-keep-light">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#67d4f2]">
                DIAGNÓSTICO DEL SISTEMA
              </span>
              <h3 className="text-lg font-extrabold text-white mt-1">Estado del Portal JAC</h3>
            </div>

            <div className="flex flex-col gap-2.5 text-xs border-y border-white/15 py-4">
              <div className="flex justify-between">
                <span className="text-sky-100/75">Vehículos visibles</span>
                <span className="font-mono font-bold text-white">
                  {activeVehiclesCount} / {state.vehicles.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sky-100/75">Tasa BCV configurada</span>
                <span className="font-mono font-bold text-[#67d4f2]">
                  Bs. {bcvRate.toFixed(2)} / $
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sky-100/75">Sedes / Concesionarios</span>
                <span className="font-mono font-bold text-white">{offices.length} sedes</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sky-100/75">WhatsApp configurado</span>
                <span className="font-mono font-bold text-[#4ade80]">
                  +{state.siteConfig.whatsappNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sky-100/75">Sincronización en vivo</span>
                <span className="font-bold text-emerald-300">
                  {syncStatus === 'connected' ? 'Conectado (SSE)' : 'Local'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-sky-100/70">
              Todos los cambios hechos en Catálogo, Planes, Sedes y Configuración se sincronizan al
              instante en todas las pestañas abiertas.
            </p>
          </div>
        </section>
      )}

      {/* ===================================================================
          TAB 6: USUARIOS Y NIVELES DE ACCESO (SOLO SUPER ADMIN)
          =================================================================== */}
      {activeTab === 'usuarios' && canManageUsers && (
        <AdminUsersTab showToast={showToast} />
      )}

      {/* ===================================================================
          MODAL COMPLETO AÑADIR / MODIFICAR VEHÍCULO JAC (3 PESTAÑAS)
          =================================================================== */}
      {vehicleModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setVehicleModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#07101b]/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-3xl bg-white border border-gray-200 shadow-2xl overflow-hidden my-auto jac-fade-up"
          >
            <div className="bg-gradient-to-r from-[#0A1628] via-[#132B45] to-[#2898BA] px-6 py-4 text-white flex items-center justify-between gap-2 dark-keep-light">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#67d4f2] block">
                  EDITOR COMPLETO DE UNIDAD JAC
                </span>
                <h3 className="text-base font-extrabold">
                  {editingVehicle ? `Modificar ${editingVehicle.name}` : 'Añadir Nuevo Vehículo JAC'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVehicleModalOpen(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Internal Tabs */}
            <div className="px-6 pt-3 pb-2 bg-[#f8fafc] border-b border-gray-200/80 flex flex-wrap gap-2">
              {(
                [
                  { id: 'general' as ModalEditorTab, label: '1. Datos, Imágenes y Plan 2027', icon: Car },
                  { id: 'colors' as ModalEditorTab, label: `2. Colores (${vColors.length}) y Destacados`, icon: Palette },
                  { id: 'specs' as ModalEditorTab, label: '3. Ficha Técnica Detallada', icon: Sparkles },
                ] as const
              ).map((mt) => {
                const Icon = mt.icon;
                const active = modalTab === mt.id;
                return (
                  <button
                    key={mt.id}
                    type="button"
                    onClick={() => setModalTab(mt.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#2898BA] text-white'
                        : 'bg-white border border-gray-200 text-gray-600 hover:border-[#2898BA]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{mt.label}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSaveVehicleForm}
              className="p-6 flex flex-col gap-4 max-h-[75vh] overflow-y-auto"
            >
              {modalTab === 'general' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-gray-700">Nombre del Modelo</span>
                      <input
                        type="text"
                        required
                        value={vName}
                        onChange={(e) => setVName(e.target.value)}
                        placeholder="Ej. JAC JS6 TEPUY PRO"
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2 text-sm font-bold text-[#11181C]"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-gray-700">Categoría</span>
                      <select
                        value={vBrand}
                        onChange={(e) => setVBrand(e.target.value as VehicleCategory)}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2 text-sm font-bold text-[#11181C]"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-gray-700">Segmento 2027</span>
                      <select
                        value={vSegment}
                        onChange={(e) =>
                          setVSegment(e.target.value as 'Vehículos Personales' | 'Comerciales')
                        }
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs font-bold text-[#11181C]"
                      >
                        <option value="Vehículos Personales">Vehículos Personales</option>
                        <option value="Comerciales">Comerciales</option>
                      </select>
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-bold text-gray-700">Código Brochure</span>
                      <input
                        type="text"
                        value={vCode}
                        onChange={(e) => setVCode(e.target.value)}
                        placeholder="LDU27-JS6-PRO"
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs font-mono font-bold text-[#11181C]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-gray-700">Año</span>
                      <input
                        type="number"
                        value={vYear}
                        onChange={(e) => setVYear(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 text-xs font-mono font-bold text-[#11181C]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-gray-700">Potencia (HP)</span>
                      <input
                        type="number"
                        value={vHp}
                        onChange={(e) => setVHp(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 text-xs font-mono font-bold text-[#11181C]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-gray-700">Caja</span>
                      <select
                        value={vTransmission}
                        onChange={(e) => setVTransmission(e.target.value as TransmissionType)}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2 py-2 text-xs font-bold text-[#11181C]"
                      >
                        <option value="Automática">Automática</option>
                        <option value="Sincrónica">Sincrónica</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-gray-700">Combustible</span>
                      <select
                        value={vFuel}
                        onChange={(e) => setVFuel(e.target.value as FuelType)}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2 py-2 text-xs font-bold text-[#11181C]"
                      >
                        <option value="Gasolina">Gasolina</option>
                        <option value="Diésel">Diésel</option>
                        <option value="Eléctrico">Eléctrico</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-gray-700">Garantía</span>
                      <input
                        type="text"
                        value={vWarranty}
                        onChange={(e) => setVWarranty(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-[#f8fafc] px-2.5 py-2 text-xs font-semibold text-[#11181C]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-2xl bg-[#2898BA]/[0.06] border border-[#2898BA]/25 p-3.5">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-[#1B4E63]">Entrada 2027 ($)</span>
                      <input
                        type="number"
                        required
                        value={vEntrada}
                        onChange={(e) => setVEntrada(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-mono font-extrabold text-[#11181C]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-[#1B4E63]">Partes Inicial</span>
                      <input
                        type="number"
                        min={1}
                        value={vPartes}
                        onChange={(e) => setVPartes(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-mono font-extrabold text-[#11181C]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-[#1B4E63]">30 Cuotas ($/mes)</span>
                      <input
                        type="number"
                        required
                        value={vCuota30}
                        onChange={(e) => setVCuota30(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-mono font-extrabold text-[#11181C]"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-[#1B4E63]">Disponibilidad</span>
                      <select
                        value={vAvail}
                        onChange={(e) => setVAvail(e.target.value as AvailabilityStatus)}
                        className="rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-xs font-bold text-[#11181C]"
                      >
                        <option value="Entrega Inmediata">Entrega Inmediata</option>
                        <option value="Reserva VIP">Consultar Stock</option>
                        <option value="Bajo Pedido">Bajo Pedido</option>
                      </select>
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-gray-700">Resumen de Especificaciones</span>
                    <textarea
                      rows={2}
                      required
                      value={vSpecs}
                      onChange={(e) => setVSpecs(e.target.value)}
                      className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2 text-xs text-[#11181C]"
                    />
                  </label>

                  <div className="grid grid-cols-1 gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={vImageUrl}
                        onChange={(e) => setVImageUrl(e.target.value)}
                        placeholder="Imagen / Flyer principal (/models/...)"
                        className="flex-1 min-w-[200px] rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs font-mono text-[#11181C]"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 bg-[#f8fafc] hover:border-[#2898BA] text-xs font-bold text-[#11181C] cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#2898BA]" />
                        <span>Subir Flyer/Foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleVehicleImageUpload(e, 'main')}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={vHeroImageUrl}
                        onChange={(e) => setVHeroImageUrl(e.target.value)}
                        placeholder="Foto alternativa de vehículo (opcional)"
                        className="flex-1 min-w-[200px] rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs font-mono text-[#11181C]"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 bg-[#f8fafc] hover:border-[#2898BA] text-xs font-bold text-[#11181C] cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#2898BA]" />
                        <span>Subir Vista Extra</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleVehicleImageUpload(e, 'hero')}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </>
              )}

              {modalTab === 'colors' && (
                <div className="flex flex-col gap-5">
                  {/* Colors CRUD */}
                  <div className="flex flex-col gap-3">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2898BA]">
                      Colores Disponibles del Vehículo
                    </h4>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="color"
                        value={newColorHex}
                        onChange={(e) => setNewColorHex(e.target.value)}
                        className="w-10 h-9 rounded-lg border border-gray-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={newColorName}
                        onChange={(e) => setNewColorName(e.target.value)}
                        placeholder="Ej. AZUL MARINO METÁLICO"
                        className="flex-1 min-w-[180px] rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs font-bold text-[#11181C]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newColorName.trim()) return;
                          setVColors((prev) => [
                            ...prev,
                            { name: newColorName.trim().toUpperCase(), hex: newColorHex },
                          ]);
                          setNewColorName('');
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#2898BA] text-white text-xs font-extrabold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Añadir Color</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {vColors.map((c, idx) => (
                        <span
                          key={`${c.name}-${idx}`}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#f8fafc] border border-gray-200 text-xs font-bold text-[#11181C]"
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.name}</span>
                          <button
                            type="button"
                            onClick={() => setVColors((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-red-500 hover:text-red-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Highlights CRUD */}
                  <div className="flex flex-col gap-3 pt-4 border-t border-gray-100">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#2898BA]">
                      Etiquetas Destacadas (Highlights)
                    </h4>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newHighlightDraft}
                        onChange={(e) => setNewHighlightDraft(e.target.value)}
                        placeholder="Ej. Techo Panorámico, Cámara 360°..."
                        className="flex-1 rounded-xl border border-gray-200 bg-[#f8fafc] px-3 py-2 text-xs font-semibold text-[#11181C]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newHighlightDraft.trim()) return;
                          setVHighlights((prev) => [...prev, newHighlightDraft.trim()]);
                          setNewHighlightDraft('');
                        }}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#2898BA] text-white text-xs font-extrabold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Añadir</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {vHighlights.map((h, idx) => (
                        <span
                          key={`${h}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F4F8] text-[#1B4E63] text-xs font-bold"
                        >
                          <span>{h}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setVHighlights((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-red-500 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {modalTab === 'specs' && (
                <div className="flex flex-col gap-4">
                  {(
                    [
                      ['motor', '01 · Motor y Tren Motriz'],
                      ['chasis', '02 · Chasis y Seguridad'],
                      ['dimensiones', '03 · Dimensiones y Capacidad'],
                      ['equipamiento', '04 · Equipamiento'],
                    ] as [keyof VehicleDetailedSpecs, string][]
                  ).map(([secKey, secTitle]) => (
                    <div
                      key={secKey}
                      className="rounded-2xl bg-[#f8fafc] border border-gray-200/80 p-3.5 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#11181C]">{secTitle}</span>
                        <button
                          type="button"
                          onClick={() => handleAddSpecRow(secKey)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2898BA]/15 text-[#2898BA] text-[11px] font-extrabold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Añadir fila</span>
                        </button>
                      </div>
                      {vDetailedSpecs[secKey].map(([k, val], idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={k}
                            onChange={(e) => handleChangeSpecRow(secKey, idx, 0, e.target.value)}
                            placeholder="Característica (ej. Cilindrada)"
                            className="w-2/5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#11181C]"
                          />
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => handleChangeSpecRow(secKey, idx, 1, e.target.value)}
                            placeholder="Valor (ej. 1.5L Turbo 181 HP)"
                            className="flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-[#11181C]"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSpecRow(secKey, idx)}
                            className="p-1.5 rounded-lg hover:bg-red-100 text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setVehicleModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold shadow-sm cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingVehicle ? 'Guardar Cambios' : 'Añadir Vehículo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: SEGURIDAD Y CAMBIO DE CREDENCIALES ADMIN                     */}
      {/* =================================================================== */}
      {securityModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cambiar credenciales de administrador"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl border border-gray-200 max-w-md w-full shadow-2xl overflow-hidden jac-fade-up">
            <div className="bg-gradient-to-r from-[#0A1628] to-[#183855] text-white px-6 py-4 flex items-center justify-between gap-3 dark-keep-light">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#C5A467]/20 border border-[#C5A467]/45 flex items-center justify-center text-[#F7E8C8]">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Credenciales del Panel Admin
                  </h3>
                  <p className="text-[11px] text-sky-100/75">
                    Actualiza el usuario y contraseña de acceso administrativo
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSecurityModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCredentials} className="p-6 flex flex-col gap-3.5">
              {secError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-500/15 dark:border-red-400/35 px-3.5 py-2.5 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{secError}</span>
                </div>
              )}

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">
                  Usuario Administrador
                </span>
                <input
                  type="text"
                  required
                  value={secNewUsername}
                  onChange={(e) => setSecNewUsername(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs font-bold text-[#11181C]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">
                  Contraseña Actual *
                </span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={secCurrentPassword}
                  onChange={(e) => setSecCurrentPassword(e.target.value)}
                  placeholder="Ingresa tu clave actual"
                  className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs font-medium text-[#11181C]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">
                  Nueva Contraseña * (mínimo 8 caracteres)
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={secNewPassword}
                  onChange={(e) => setSecNewPassword(e.target.value)}
                  placeholder="Ej. JacMotores2027*"
                  className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs font-medium text-[#11181C]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-bold text-gray-600">
                  Confirmar Nueva Contraseña *
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={secConfirmPassword}
                  onChange={(e) => setSecConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  className="rounded-xl border border-gray-200 bg-[#f8fafc] px-3.5 py-2.5 text-xs font-medium text-[#11181C]"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setSecurityModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={secSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-xs font-extrabold shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{secSaving ? 'Guardando...' : 'Actualizar Clave'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
