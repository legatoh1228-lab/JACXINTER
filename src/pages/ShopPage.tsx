import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bookmark,
  Building2,
  Calculator,
  Calendar,
  Car,
  Check,
  Clock,
  Compass,
  DollarSign,
  Download,
  FileText,
  Fuel,
  Gauge,
  Heart,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  List,
  MapPin,
  MessageCircle,
  Scale,
  Search,
  Settings2,
  Sparkles,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import heroBannerImg from '../assets/images/jac-hero-banner.jpg';
import { CompareVehiclesModal } from '../components/CompareVehiclesModal';
import { CreditRequirementsSection } from '../components/CreditRequirementsSection';
import { ExecutiveConciergeWidget } from '../components/ExecutiveConciergeWidget';
import { ExecutiveVehicleFinder } from '../components/ExecutiveVehicleFinder';
import {
  CamionesPillLogo,
  JacLogo,
  PickupsPillLogo,
  SedanesPillLogo,
  SuvsPillLogo,
} from '../components/JacLogo';
import { PortalLayout } from '../components/PortalLayout';
import { TestDriveModal } from '../components/TestDriveModal';
import { VehicleImage } from '../components/VehicleImage';
import { useApp } from '../context/AppContext';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';
import {
  countPlansForVehicle,
  getOfficialPlansForVehicle,
  JacPlanId,
} from '../data/jacFinancingPlans';
import { formatBs, formatUsdComma } from '../data/initialData';
import {
  FuelType,
  TransmissionType,
  Vehicle,
  VehicleCategory,
  VehicleColorOption,
} from '../types';

type JacSegmentTab = 'all' | 'Vehículos Personales' | 'Comerciales';
type FilterCategory = 'all' | 'favorites' | VehicleCategory;
type SpecTab = '01' | '02' | '03' | '04' | '05';
type SortOption = 'official' | 'inicial-asc' | 'inicial-desc' | 'price-asc' | 'hp-desc';

const FALLBACK_COLORS: VehicleColorOption[] = [
  { name: 'AZUL OCEÁNICO', hex: '#2898BA' },
  { name: 'NEGRO OBSIDIANA', hex: '#141414' },
  { name: 'BLANCO PERLA', hex: '#F3F4F6', darkCheck: true },
];

function getSpecsForVehicle(
  vehicle: Vehicle,
): Record<Exclude<SpecTab, '05'>, { label: string; rows: [string, string][] }> {
  if (vehicle.detailedSpecs) {
    return {
      '01': { label: 'Motor', rows: vehicle.detailedSpecs.motor },
      '02': { label: 'Chasis', rows: vehicle.detailedSpecs.chasis },
      '03': { label: 'Dimensiones y Pesos', rows: vehicle.detailedSpecs.dimensiones },
      '04': { label: 'Equipamiento', rows: vehicle.detailedSpecs.equipamiento },
    };
  }

  return {
    '01': {
      label: 'Motor',
      rows: [
        ['Especificación', vehicle.specs],
        ['Categoría', vehicle.brand],
      ],
    },
    '02': {
      label: 'Chasis',
      rows: [['Configuración', 'Especificación de fábrica según brochure oficial']],
    },
    '03': {
      label: 'Dimensiones y Pesos',
      rows: [['Modelo', vehicle.name]],
    },
    '04': {
      label: 'Equipamiento',
      rows: [['Dotación', 'Equipamiento original de fábrica']],
    },
  };
}

const ALL_CATEGORIES: VehicleCategory[] = ['SUVs', 'Sedanes', 'Pick-Ups', 'Camiones'];

const HERO_SLIDES: {
  id: JacSegmentTab;
  image: string;
  alt: string;
  eyebrow: string;
  titleLight: string;
  titleBold: string;
}[] = [
  {
    id: 'all',
    image: heroBannerImg,
    alt: 'Catálogo Interno JAC Motors Venezuela — 7 Planes Oficiales',
    eyebrow: 'CATÁLOGO INTERNO B2B · EMPLEADOS Y AGENTES JAC',
    titleLight: 'JAC MOTORS ',
    titleBold: 'VENEZUELA',
  },
  {
    id: 'Vehículos Personales',
    image: '/models/aventura-t9.png',
    alt: 'Vehículos Personales JAC Motors — Plan Llévatelo de Una 2027',
    eyebrow: 'VEHÍCULOS PERSONALES · SUVs, SEDÁN Y PICK-UPS',
    titleLight: 'LLÉVATELO ',
    titleBold: 'DE UNA 2027',
  },
  {
    id: 'Comerciales',
    image: '/models/bufalo-12t.png',
    alt: 'Línea Comercial JAC Motors — Camiones 1.6T a 6T',
    eyebrow: 'LÍNEA COMERCIAL · FLOTAS Y CARGA JAC',
    titleLight: 'CAMIONES ',
    titleBold: 'COMERCIALES',
  },
];

const CATEGORY_META: Record<
  VehicleCategory,
  { title: string; badge: string; description: string; highlight: string }
> = {
  SUVs: {
    title: 'SUVs JAC Motors · Plan Llévatelo de Una 2027',
    badge: 'JS2 Arena · JS4 Nevado · JS6 Tepuy Pro · JS8 Savanna',
    description:
      'Vehículos Personales 2027 con entrada desde $2.999, inicial fraccionable en 5 partes y 7 planes oficiales disponibles.',
    highlight: '7 modelos JAC 2027',
  },
  Sedanes: {
    title: 'Sedán JAC · Plan Llévatelo de Una 2027',
    badge: 'Sedán Elite Automático',
    description:
      'Vehículo Personal 2027: pagas $4.140, fracciona tu inicial en 5 partes y resto en 30 cuotas mensuales de $1.232.',
    highlight: '1 modelo JAC 2027',
  },
  'Pick-Ups': {
    title: 'Pick-Ups JAC · Plan Llévatelo de Una 2027',
    badge: 'T6 La Venezolana · T8 Pro · T9 Limited · T9 Aventura',
    description:
      'Vehículos Personales 2027 doble cabina gasolina y diésel, 4×2 y 4×4, disponibles en los 7 planes oficiales JAC.',
    highlight: '6 modelos JAC 2027',
  },
  Camiones: {
    title: 'Camiones Comerciales JAC · Plan Llévatelo de Una 2027',
    badge: 'X100 1.6T · Urban 3T · Doble Cabina 3T · 6T Chasis y Ferretero',
    description:
      'Línea comercial 2027 con entrada desde $3.323, inicial fraccionable en 5 partes y 7 planes oficiales JAC.',
    highlight: '6 camiones JAC 2027',
  },
};

export function ShopPage() {
  const { state, navigate, toggleFavorite } = useApp();

  const [jacSegmentFilter, setJacSegmentFilter] = useState<JacSegmentTab>('all');
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [transmissionFilter, setTransmissionFilter] = useState<'all' | TransmissionType>('all');
  const [fuelFilter, setFuelFilter] = useState<'all' | FuelType>('all');
  const [onlyImmediate, setOnlyImmediate] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<SortOption>(
    state.siteConfig.defaultCatalogSort || 'official',
  );

  // Comparador rápido (hasta 3 unidades)
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // Toast ejecutivo para feedback interactivo inmediato
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2400);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Moneda interactiva (USD ↔ Bs BCV) y Modal de Test Drive / Cita Ejecutiva
  const [currency, setCurrency] = useState<'USD' | 'BS'>('USD');
  const [testDriveOpen, setTestDriveOpen] = useState(false);
  const [testDriveVehicle, setTestDriveVehicle] = useState<Vehicle | null>(null);

  // Lightbox para ver el flyer oficial Llévatelo de Una 2027 en pantalla completa
  const [flyerLightboxVehicle, setFlyerLightboxVehicle] = useState<Vehicle | null>(null);

  // Vista rápida / Ficha técnica de brochure + selector interactivo de los 7 planes
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [detailPlanId, setDetailPlanId] = useState<JacPlanId>('llevatelo-2027');
  const [activeColor, setActiveColor] = useState<VehicleColorOption>(FALLBACK_COLORS[0]);
  const [activeSpecTab, setActiveSpecTab] = useState<SpecTab>('01');
  const [stageMode, setStageMode] = useState<'studio' | 'catalog'>('studio');

  const openTestDrive = (vehicle?: Vehicle | null) => {
    setTestDriveVehicle(vehicle ?? null);
    setTestDriveOpen(true);
  };

  const scrollToFinder = () => {
    const el = document.getElementById('executive-vehicle-finder');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const formatCatalogMoney = (usd: number) =>
    currency === 'BS' ? formatBs(usd) : formatUsdComma(usd);

  useEffect(() => {
    setSortBy(state.siteConfig.defaultCatalogSort || 'official');
  }, [state.siteConfig.defaultCatalogSort]);

  const activeVehicles = useMemo(
    () => state.vehicles.filter((v) => v.active),
    [state.vehicles],
  );

  const compareVehicles = useMemo(
    () =>
      compareIds
        .map((id) => activeVehicles.find((v) => v.id === id))
        .filter((v): v is Vehicle => Boolean(v)),
    [compareIds, activeVehicles],
  );

  const spotlightModels = useMemo(() => {
    const picks = state.siteConfig.spotlightModelIds ?? [
      'jac-js2-arena-sport-mt',
      'jac-js6-tepuy-pro',
    ];
    const resolved = picks
      .map((id) => activeVehicles.find((v) => v.id === id))
      .filter((v): v is Vehicle => Boolean(v));
    if (resolved.length > 0) return resolved;
    return activeVehicles.slice(0, 2);
  }, [activeVehicles, state.siteConfig.spotlightModelIds]);

  const counts = useMemo(
    () => ({
      all: activeVehicles.length,
      jac: activeVehicles.length,
      jacPersonales: activeVehicles.filter(
        (v) => v.llevateloPlan?.segment === 'Vehículos Personales',
      ).length,
      jacComerciales: activeVehicles.filter((v) => v.llevateloPlan?.segment === 'Comerciales')
        .length,
      favorites: activeVehicles.filter((v) => state.favoriteIds.includes(v.id)).length,
    }),
    [activeVehicles, state.favoriteIds],
  );

  const visibleCategoryPills = useMemo(() => {
    if (jacSegmentFilter === 'Vehículos Personales') {
      return ['SUVs', 'Sedanes', 'Pick-Ups'] as VehicleCategory[];
    }
    if (jacSegmentFilter === 'Comerciales') {
      return ['Camiones'] as VehicleCategory[];
    }
    return ALL_CATEGORIES;
  }, [jacSegmentFilter]);

  const handleSelectSegment = (nextSeg: JacSegmentTab) => {
    setJacSegmentFilter(nextSeg);
    setActiveCategory('all');
  };

  const openSimulatorForVehicle = (vehicle: Vehicle) => {
    try {
      sessionStorage.setItem('jac_simulator_vehicle_id', vehicle.id);
    } catch {
      // ignore storage errors
    }
    navigate('pricing');
  };

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = activeVehicles.filter((vehicle) => {
      const segmentMatch =
        jacSegmentFilter === 'all' || vehicle.llevateloPlan?.segment === jacSegmentFilter;
      const catMatch =
        activeCategory === 'all'
          ? true
          : activeCategory === 'favorites'
            ? state.favoriteIds.includes(vehicle.id)
            : vehicle.brand === activeCategory;
      const transMatch =
        transmissionFilter === 'all' || vehicle.transmission === transmissionFilter;
      const fuelMatch = fuelFilter === 'all' || vehicle.fuelType === fuelFilter;
      const availMatch = !onlyImmediate || vehicle.availability === 'Entrega Inmediata';
      const queryMatch =
        !q ||
        vehicle.name.toLowerCase().includes(q) ||
        vehicle.brand.toLowerCase().includes(q) ||
        (vehicle.llevateloPlan?.planName.toLowerCase().includes(q) ?? false) ||
        (vehicle.llevateloPlan?.segment.toLowerCase().includes(q) ?? false) ||
        (vehicle.brochureCode?.toLowerCase().includes(q) ?? false) ||
        vehicle.subtitle.toLowerCase().includes(q) ||
        vehicle.specs.toLowerCase().includes(q);
      return segmentMatch && catMatch && transMatch && fuelMatch && availMatch && queryMatch;
    });

    if (sortBy === 'inicial-asc') {
      return [...list].sort((a, b) => (a.inicial ?? a.price) - (b.inicial ?? b.price));
    }
    if (sortBy === 'inicial-desc') {
      return [...list].sort((a, b) => (b.inicial ?? b.price) - (a.inicial ?? a.price));
    }
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'hp-desc') {
      return [...list].sort((a, b) => (b.powerHp ?? 0) - (a.powerHp ?? 0));
    }
    return list;
  }, [
    activeVehicles,
    jacSegmentFilter,
    activeCategory,
    state.favoriteIds,
    transmissionFilter,
    fuelFilter,
    onlyImmediate,
    searchQuery,
    sortBy,
  ]);

  const toggleCompare = (vehicleId: string) => {
    const target = activeVehicles.find((v) => v.id === vehicleId);
    setCompareIds((prev) => {
      if (prev.includes(vehicleId)) {
        showToast(target ? `${target.name} retirado del comparador` : 'Retirado del comparador');
        return prev.filter((id) => id !== vehicleId);
      }
      const next = prev.length >= 3 ? [...prev.slice(1), vehicleId] : [...prev, vehicleId];
      showToast(
        target
          ? `${target.name} en comparador (${next.length}/3)`
          : `Añadido al comparador (${next.length}/3)`,
      );
      return next;
    });
  };

  const handleToggleFavorite = (vehicle: Vehicle) => {
    const wasFav = state.favoriteIds.includes(vehicle.id);
    toggleFavorite(vehicle.id);
    showToast(wasFav ? `${vehicle.name} quitado de guardados` : `${vehicle.name} guardado en favoritos`);
  };

  const openVehicleDetail = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setDetailPlanId('llevatelo-2027');
    const palette = vehicle.colors && vehicle.colors.length > 0 ? vehicle.colors : FALLBACK_COLORS;
    setActiveColor(palette[0]);
    setActiveSpecTab('01');
    setStageMode('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const siteConfig = state.siteConfig;
  const waPhone = siteConfig.whatsappNumber;
  const generalWhatsappUrl = buildInternalWhatsAppUrl(undefined, waPhone);

  const getVehicleWhatsAppUrl = (vehicle: Vehicle, colorName?: string) => {
    const ldu = vehicle.llevateloPlan;
    const planSummary = ldu
      ? `${ldu.planName} (${ldu.segment}) — Pagas $${ldu.pagoInicial.toLocaleString('es-VE')} (inicial en ${ldu.partesInicial} partes) + ${ldu.cuotasMensuales} cuotas mensuales de $${ldu.montoCuota.toLocaleString('es-VE')}`
      : vehicle.refQuotaLabel;

    return buildInternalWhatsAppUrl(
      {
        marca: vehicle.marca ?? 'JAC Motors',
        model: vehicle.name,
        category: vehicle.brand,
        version: vehicle.subtitle,
        color: colorName,
        planSummary,
        extraNote: vehicle.brochureCode ? `Código Brochure: ${vehicle.brochureCode}` : undefined,
      },
      waPhone,
    );
  };

  const handleDownloadBrochureSpec = (vehicle: Vehicle, colorName: string) => {
    const lines = [
      'CATÁLOGO INTERNO B2B — JAC MOTORS VENEZUELA',
      'FICHA DE REFERENCIA INTERNA PARA EMPLEADOS Y AGENTES',
      '===============================================================',
      `Marca: JAC Motors Venezuela`,
      `Modelo: ${vehicle.name} (${vehicle.brand} · ${vehicle.year ?? 2026})`,
      ...(vehicle.brochureCode ? [`Código Brochure: ${vehicle.brochureCode}`] : []),
      `Versión: ${vehicle.subtitle}`,
      `Color de referencia: ${colorName}`,
      '---------------------------------------------------------------',
      `Precio Referencial Total: ${formatUsdComma(vehicle.price)}`,
      `Inicial Referencial: ${formatUsdComma(vehicle.inicial ?? vehicle.price * 0.3)}`,
      `Plan Referencial: ${vehicle.refQuotaLabel}`,
      `Motor / Specs: ${vehicle.specs}`,
      `Garantía: ${vehicle.warranty ?? 'Garantía oficial Corporación BEL'}`,
      '===============================================================',
      'Documento de consulta interna — no constituye oferta pública.',
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ficha_Interna_${vehicle.id.toUpperCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const hasActiveSubFilters =
    transmissionFilter !== 'all' ||
    fuelFilter !== 'all' ||
    onlyImmediate ||
    jacSegmentFilter !== 'all' ||
    Boolean(searchQuery);

  const resetAllFilters = () => {
    setJacSegmentFilter('all');
    setActiveCategory('all');
    setSearchQuery('');
    setTransmissionFilter('all');
    setFuelFilter('all');
    setOnlyImmediate(false);
    setSortBy('official');
  };

  // =========================================================================
  // VIEW 2: VISTA RÁPIDA DE FICHA TÉCNICA / BROCHURE + SOLICITUD WHATSAPP
  // =========================================================================
  if (selectedVehicle) {
    const specsByTab = getSpecsForVehicle(selectedVehicle);
    const palette =
      selectedVehicle.colors && selectedVehicle.colors.length > 0
        ? selectedVehicle.colors
        : FALLBACK_COLORS;
    const activeImageSrc =
      stageMode === 'catalog' && selectedVehicle.heroImageUrl
        ? selectedVehicle.heroImageUrl
        : selectedVehicle.imageUrl;
    const isFav = state.favoriteIds.includes(selectedVehicle.id);
    const isCompared = compareIds.includes(selectedVehicle.id);
    const detailPlans = getOfficialPlansForVehicle(selectedVehicle, state.planOverrides);
    const activeDetailPlan =
      detailPlans.find((p) => p.planId === detailPlanId) || detailPlans[0];
    const unitWhatsappUrl = activeDetailPlan
      ? buildInternalWhatsAppUrl(
          {
            marca: 'JAC Motors',
            model: selectedVehicle.name,
            category: selectedVehicle.brand,
            version: selectedVehicle.brochureCode || selectedVehicle.subtitle,
            color: activeColor.name,
            planSummary: activeDetailPlan.summaryText,
          },
          waPhone,
        )
      : getVehicleWhatsAppUrl(selectedVehicle, activeColor.name);
    const plansCount = detailPlans.length;

    return (
      <PortalLayout activeRoute="shop" bgClass="jac-atmosphere-bg" maxWidthClass="max-w-7xl">
        {/* Back Breadcrumb + Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedVehicle(null)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#2898BA] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al Catálogo Interno</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleFavorite(selectedVehicle)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isFav
                  ? 'border-[#2898BA] bg-[#2898BA]/10 text-[#2898BA]'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-[#2898BA]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#2898BA]' : ''}`} />
              <span>{isFav ? 'Guardado' : 'Guardar'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(selectedVehicle.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                isCompared
                  ? 'border-[#2F4E6E] bg-[#2F4E6E] text-white'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-[#2898BA]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{isCompared ? 'En Comparador' : 'Comparar'}</span>
            </button>

            <a
              href={unitWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white text-xs font-extrabold shadow-xs transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Solicitar por WhatsApp</span>
            </a>
          </div>
        </div>

        {/* 2-Column Brochure Spec Detail Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Vehicle Stage + Specs */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
            <section className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-5 sm:p-7 relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-[#E6F4F8] text-[#1B4E63] border border-[#2898BA]/25">
                    <Car className="w-3.5 h-3.5" />
                    <span>JAC Motors Venezuela</span>
                  </span>
                  {selectedVehicle.brochureCode && (
                    <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                      Ref: {selectedVehicle.brochureCode}
                    </span>
                  )}
                  {selectedVehicle.heroImageUrl &&
                    selectedVehicle.heroImageUrl !== selectedVehicle.imageUrl && (
                      <div className="inline-flex items-center rounded-xl bg-gray-100 p-1">
                        <button
                          type="button"
                          onClick={() => setStageMode('studio')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            stageMode === 'studio'
                              ? 'bg-white text-[#2898BA] shadow-xs'
                              : 'text-gray-500 hover:text-gray-800'
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>
                            {selectedVehicle.llevateloPlan ? 'Flyer Llévatelo 2027' : 'Estudio'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageMode('catalog')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            stageMode === 'catalog'
                              ? 'bg-white text-[#2898BA] shadow-xs'
                              : 'text-gray-500 hover:text-gray-800'
                          }`}
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>
                            {selectedVehicle.llevateloPlan ? 'Foto Referencial' : 'Ruta'}
                          </span>
                        </button>
                      </div>
                    )}
                </div>

                <div className="opacity-95 pointer-events-none">
                  <JacLogo size="xs" />
                </div>
              </div>

              <div
                className={`relative w-full flex items-center justify-center rounded-2xl overflow-hidden ${
                  selectedVehicle.llevateloPlan && stageMode === 'studio'
                    ? 'h-[420px] sm:h-[520px] bg-gradient-to-b from-[#08121d] to-[#0f2236] p-2'
                    : stageMode === 'catalog' || selectedVehicle.isFullSceneImage
                      ? 'h-64 sm:h-96 bg-[#0d1926]'
                      : 'h-64 sm:h-96 jac-card-stage py-2'
                }`}
              >
                {selectedVehicle.llevateloPlan && stageMode === 'studio' && (
                  <button
                    type="button"
                    onClick={() => setFlyerLightboxVehicle(selectedVehicle)}
                    className="absolute top-3 right-3 z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 hover:bg-black/80 text-white text-xs font-bold backdrop-blur-md border border-white/20 transition-colors cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Ampliar Flyer</span>
                  </button>
                )}
                <VehicleImage
                  src={activeImageSrc}
                  alt={`${selectedVehicle.marca ?? 'JAC Motors'} ${selectedVehicle.name}`}
                  modelName={selectedVehicle.name}
                  className={
                    selectedVehicle.llevateloPlan && stageMode === 'studio'
                      ? 'max-h-full max-w-full object-contain rounded-xl shadow-2xl transition-transform duration-300'
                      : stageMode === 'catalog' || selectedVehicle.isFullSceneImage
                        ? 'w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]'
                        : 'max-h-full max-w-full object-contain mix-blend-multiply transition-transform duration-500 hover:scale-105'
                  }
                />
              </div>

              {/* Key Technical Strip */}
              <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#f2f5f8] border border-gray-200/70 px-3.5 py-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                    Potencia
                  </span>
                  <span className="text-sm font-extrabold text-[#11181C] tabular-nums">
                    {selectedVehicle.powerHp ? `${selectedVehicle.powerHp} HP` : 'Según brochure'}
                  </span>
                </div>
                <div className="rounded-xl bg-[#f2f5f8] border border-gray-200/70 px-3.5 py-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                    Transmisión
                  </span>
                  <span className="text-sm font-extrabold text-[#11181C]">
                    {selectedVehicle.transmission ?? 'Sincrónica'}
                  </span>
                </div>
                <div className="rounded-xl bg-[#f2f5f8] border border-gray-200/70 px-3.5 py-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                    Combustible
                  </span>
                  <span className="text-sm font-extrabold text-[#11181C]">
                    {selectedVehicle.fuelType ?? 'Gasolina'}
                  </span>
                </div>
                <div className="rounded-xl bg-[#f2f5f8] border border-gray-200/70 px-3.5 py-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                    Disponibilidad
                  </span>
                  <span className="text-sm font-extrabold text-[#2898BA] truncate block">
                    {selectedVehicle.availability ?? 'Consultar'}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#0D1926] text-white px-3.5 py-1.5 text-xs font-semibold shadow-xs dark-keep-light">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/70"
                    style={{ backgroundColor: activeColor.hex }}
                  />
                  Color seleccionado: {activeColor.name}
                </span>
                <span className="text-xs font-semibold text-gray-400">
                  {selectedVehicle.subtitle}
                </span>
              </div>
            </section>

            {/* Brochure Summary Card */}
            <section className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 sm:p-7 flex flex-col gap-4">
              <p className="text-[15px] leading-relaxed text-gray-600">
                Unidad <strong className="font-bold text-[#11181C]">{selectedVehicle.name}</strong>{' '}
                del portafolio interno{' '}
                <strong className="font-semibold text-[#2898BA]">
                  JAC Motors Venezuela — Corporación BEL
                </strong>
                . {selectedVehicle.specs}. Consulta disponibilidad de inventario y condiciones
                internas directamente por WhatsApp.
              </p>
              {selectedVehicle.highlights && selectedVehicle.highlights.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedVehicle.highlights.map((h) => (
                    <span
                      key={h}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F4F8] text-[#1B4E63] text-xs font-bold"
                    >
                      <Check className="w-3.5 h-3.5 text-[#2898BA]" />
                      <span>{h}</span>
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* FICHA TÉCNICA DEL BROCHURE */}
            <section
              id="vehicle-specs-section"
              className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 sm:p-8 flex flex-col gap-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold uppercase tracking-tight text-[#11181C]">
                  ESPECIFICACIONES DEL BROCHURE
                </h2>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2898BA] bg-[#2898BA]/10 px-2.5 py-1 rounded-full">
                  {selectedVehicle.marca ?? 'JAC Motors'} · {selectedVehicle.brand}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div
                  role="tablist"
                  aria-label="Categorías de ficha técnica"
                  className="md:col-span-4 flex md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0"
                >
                  {(
                    [
                      ['01', specsByTab['01'].label],
                      ['02', specsByTab['02'].label],
                      ['03', specsByTab['03'].label],
                      ['04', specsByTab['04'].label],
                      ['05', 'Requisitos Internos'],
                    ] as [SpecTab, string][]
                  ).map(([key, label]) => {
                    const active = activeSpecTab === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveSpecTab(key)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors cursor-pointer shrink-0 text-left ${
                          active
                            ? 'bg-[#2898BA]/12 text-[#2086A4] font-bold'
                            : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50 font-medium'
                        }`}
                      >
                        <span className="text-xs font-mono opacity-80">{key}</span>
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="md:col-span-8">
                  {activeSpecTab === '05' ? (
                    <CreditRequirementsSection compact showHeader={false} />
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {specsByTab[activeSpecTab].rows.map(([label, value]) => (
                        <div
                          key={label}
                          className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4 text-sm"
                        >
                          <span className="text-gray-500 font-medium">{label}</span>
                          <span className="text-[#11181C] font-bold text-right max-w-[60%]">
                            {value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (sticky): Reference Summary + Direct WhatsApp Request */}
          <aside className="lg:col-span-5 xl:col-span-4 flex flex-col gap-5 lg:sticky lg:top-20">
            {/* Unit Header & Color Swatches */}
            <section className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#4F759E] block">
                    {selectedVehicle.marca ?? 'JAC Motors'} · {selectedVehicle.brand}
                  </span>
                  <h1 className="text-2xl font-extrabold text-[#11181C] tracking-tight mt-0.5">
                    {selectedVehicle.name}
                  </h1>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-[#F7F2E7] border border-[#C5A467]/45 text-[#7A5D28] dark:bg-[#C5A467]/20 dark:text-[#DFC48F] text-[9.5px] font-extrabold uppercase tracking-wider mb-1">
                    REF. INTERNA
                  </span>
                  <span className="block text-xl sm:text-2xl font-extrabold text-[#11181C] tabular-nums leading-none">
                    {formatUsdComma(selectedVehicle.price)}
                  </span>
                </div>
              </div>

              {/* Factory Color Swatches */}
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-gray-100">
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  {palette.map((color) => {
                    const isSelected = activeColor.name === color.name;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => setActiveColor(color)}
                        aria-label={`Color ${color.name}`}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-offset-2 ring-[#2898BA] scale-105'
                            : 'hover:scale-105 border border-gray-200'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      >
                        {isSelected && (
                          <Check
                            className={`w-4 h-4 dark-keep-light ${
                              color.darkCheck ? 'text-[#11181C]' : 'text-white'
                            }`}
                            strokeWidth={2.8}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-bold uppercase tracking-wide text-gray-500 text-right leading-tight max-w-[125px] pt-2">
                  {activeColor.name}
                </span>
              </div>
            </section>

            {/* Interactive 7-Plan Quick Switcher + Primary WhatsApp & Test Drive CTAs */}
            <section className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#2898BA]">
                    <Building2 className="w-3.5 h-3.5" />
                    {plansCount} PLANES OFICIALES DISPONIBLES
                  </span>
                  <h2 className="text-base font-extrabold text-[#11181C] mt-0.5">
                    {activeDetailPlan ? activeDetailPlan.meta.name : 'Resumen del Brochure'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrency((c) => (c === 'USD' ? 'BS' : 'USD'))}
                  className="px-2.5 py-1 rounded-lg bg-[#f2f5f8] border border-gray-200 text-[10.5px] font-extrabold text-[#2898BA] cursor-pointer shrink-0"
                >
                  {currency === 'USD' ? 'USD $' : 'Bs BCV'}
                </button>
              </div>

              {/* Interactive Plan Switcher Pills */}
              {detailPlans.length > 0 && (
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Elegir plan oficial">
                  {detailPlans.map((plan) => {
                    const isPicked = activeDetailPlan?.planId === plan.planId;
                    return (
                      <button
                        key={plan.planId}
                        type="button"
                        role="tab"
                        aria-selected={isPicked}
                        onClick={() => setDetailPlanId(plan.planId)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold border transition-all cursor-pointer ${
                          isPicked
                            ? 'bg-[#2898BA] border-[#2898BA] text-white shadow-xs'
                            : 'bg-[#f8fafc] border-gray-200 text-gray-600 hover:border-[#2898BA]/60'
                        }`}
                      >
                        {plan.meta.shortName}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeDetailPlan && (
                <div className="rounded-2xl bg-gradient-to-br from-[#0A1628] to-[#173654] text-white p-4 flex flex-col gap-2.5 dark-keep-light">
                  <div className="flex items-center justify-between text-xs text-sky-100/85">
                    <span>Firma / Entrada</span>
                    <span className="font-mono text-lg font-extrabold text-[#67d4f2] tabular-nums">
                      {formatCatalogMoney(activeDetailPlan.upfrontUsd)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-sky-100/85">
                    <span>Modalidad</span>
                    <span className="font-bold text-white text-right max-w-[60%]">
                      {activeDetailPlan.monthlyQuotaLabel}
                    </span>
                  </div>
                  {activeDetailPlan.preDeliveryUsd > 0 && (
                    <div className="flex items-center justify-between text-xs text-sky-100/85">
                      <span>Previo entrega / Especial</span>
                      <span className="font-mono font-bold text-[#DFC48F] tabular-nums">
                        {formatCatalogMoney(activeDetailPlan.preDeliveryUsd)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-sky-100/85 pt-2 border-t border-white/15">
                    <span>Total Referencial</span>
                    <span className="font-mono text-sm font-extrabold text-white tabular-nums">
                      {formatCatalogMoney(activeDetailPlan.totalUsd)}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-sky-200/75 leading-snug">
                    {activeDetailPlan.meta.tagline}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                {/* Primary WhatsApp Internal Request CTA */}
                <a
                  href={unitWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white text-sm font-extrabold tracking-wide shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Solicitar este Plan por WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => openTestDrive(selectedVehicle)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0A1628] hover:bg-[#132B45] dark:bg-[#163452] dark:hover:bg-[#1D4369] border border-[#C5A467]/40 text-[#F7E8C8] text-xs font-extrabold tracking-wide shadow-xs transition-all cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#DFC48F]" />
                  <span>Agendar Test Drive / Visita Ejecutiva</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  {selectedVehicle.llevateloPlan ? (
                    <a
                      href={selectedVehicle.llevateloPlan.flyerImageUrl}
                      download={`${selectedVehicle.id}-llevatelo-2027.jpg`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2898BA]/35 bg-[#E6F4F8] hover:bg-[#2898BA] hover:text-white px-3 py-2.5 text-[11px] font-extrabold text-[#1B4E63] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar Flyer</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDownloadBrochureSpec(selectedVehicle, activeColor.name)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 hover:border-[#2898BA] hover:text-[#2898BA] px-3 py-2.5 text-[11px] font-bold text-gray-700 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar Ficha</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openSimulatorForVehicle(selectedVehicle)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#2898BA]/25 bg-[#2898BA]/[0.05] hover:bg-[#2898BA]/[0.1] px-3 py-2.5 text-[11px] font-bold text-[#2898BA] transition-colors cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Simular ({plansCount} planes)</span>
                  </button>
                </div>
              </div>

              <p className="flex items-start gap-1.5 text-[11px] text-gray-400 leading-relaxed">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  El enlace de WhatsApp incluye automáticamente marca, modelo, categoría, color y
                  etiqueta de solicitud interna de empleado/agente.
                </span>
              </p>
            </section>
          </aside>
        </div>

        {compareOpen && (
          <CompareVehiclesModal
            vehicles={compareVehicles}
            onClose={() => setCompareOpen(false)}
            onRemove={(id) => toggleCompare(id)}
            onSelectVehicle={(v) => openVehicleDetail(v)}
          />
        )}

        {testDriveOpen && (
          <TestDriveModal
            initialVehicle={testDriveVehicle ?? selectedVehicle}
            onClose={() => setTestDriveOpen(false)}
          />
        )}

        {flyerLightboxVehicle?.llevateloPlan && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Flyer ${flyerLightboxVehicle.name}`}
            onClick={() => setFlyerLightboxVehicle(null)}
            className="fixed inset-0 z-50 bg-[#0b1623]/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-lg w-full bg-[#0d1926] rounded-3xl border border-white/15 overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-white/10 text-white">
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#67d4f2] block">
                    {flyerLightboxVehicle.llevateloPlan.planName} ·{' '}
                    {flyerLightboxVehicle.llevateloPlan.segment}
                  </span>
                  <h3 className="text-sm font-extrabold truncate">{flyerLightboxVehicle.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setFlyerLightboxVehicle(null)}
                  aria-label="Cerrar flyer"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-3 bg-[#08121d] flex items-center justify-center max-h-[72vh] overflow-auto">
                <img
                  src={flyerLightboxVehicle.llevateloPlan.flyerImageUrl}
                  alt={`Flyer oficial ${flyerLightboxVehicle.name}`}
                  className="max-h-[68vh] w-auto object-contain rounded-xl"
                />
              </div>
              <div className="px-4 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <a
                  href={flyerLightboxVehicle.llevateloPlan.flyerImageUrl}
                  download={`${flyerLightboxVehicle.id}-llevatelo-2027.jpg`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar Flyer JPG</span>
                </a>
                <a
                  href={getVehicleWhatsAppUrl(flyerLightboxVehicle)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white text-xs font-extrabold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Solicitar por WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </PortalLayout>
    );
  }

  // =========================================================================
  // VIEW 1: CATÁLOGO INTERNO JAC MOTORS VENEZUELA
  // =========================================================================
  const activeHeroIndex = Math.max(
    0,
    HERO_SLIDES.findIndex((s) => s.id === jacSegmentFilter),
  );
  const heroBgSrc = siteConfig.heroImageUrl || heroBannerImg;
  const pageBgClass =
    siteConfig.pageBgStyle === 'white'
      ? 'bg-white'
      : siteConfig.pageBgStyle === 'soft-gray'
        ? 'bg-[#f4f6f8]'
        : siteConfig.pageBgStyle === 'soft-blue'
          ? 'bg-[#E6F4F8]'
          : siteConfig.pageBgStyle === 'custom'
            ? 'bg-[#f4f5f7]'
            : 'jac-atmosphere-bg';

  const getAvailabilityPill = (v: Vehicle) => {
    const avail = v.availability ?? 'Entrega Inmediata';
    if (avail === 'Entrega Inmediata') {
      return {
        label: avail,
        classes:
          'bg-emerald-50/95 text-emerald-800 border-emerald-200/80 dark:bg-[#09241f]/90 dark:text-emerald-300 dark:border-emerald-400/35',
        dot: 'bg-emerald-500',
      };
    }
    if (avail === 'Reserva VIP') {
      return {
        label: 'Consultar Stock',
        classes:
          'bg-[#E6F4F8]/95 text-[#1B4E63] border-[#2898BA]/30 dark:bg-[#0d2438]/90 dark:text-[#67d4f2] dark:border-[#5CC4E0]/35',
        dot: 'bg-[#2898BA]',
      };
    }
    return {
      label: avail,
      classes:
        'bg-slate-100/95 text-slate-700 border-slate-200 dark:bg-[#14253b]/90 dark:text-slate-200 dark:border-slate-500/35',
      dot: 'bg-slate-400',
    };
  };

  return (
    <PortalLayout activeRoute="shop" fullBleed bgClass={pageBgClass}>
      {/* Internal B2B Announcement Bar */}
      {siteConfig.promoBannerEnabled && siteConfig.promoBannerText && (
        <div className="bg-[#0b1623] border-b border-white/10 px-4 py-2">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[11px] sm:text-xs font-medium text-white/90">
            <span className="inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DFC48F] shrink-0" />
              <span>{siteConfig.promoBannerText}</span>
            </span>
            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#4ade80] font-bold hover:underline"
            >
              <span>Consulta rápida WhatsApp</span>
              <ArrowRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}

      {/* Executive Hero Carousel (All JAC / Vehículos Personales / Comerciales) */}
      <section className="relative w-full h-[270px] sm:h-[360px] md:h-[420px] lg:h-[460px] overflow-hidden bg-[#0b1623]">
        <div
          className="flex h-full w-full transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${activeHeroIndex * 100}%)` }}
        >
          {HERO_SLIDES.map((slide) => {
            const slideImg = slide.id === 'all' ? heroBgSrc : slide.image;
            return (
              <div key={slide.id} className="relative w-full h-full shrink-0 overflow-hidden">
                <img
                  src={slideImg}
                  alt={slide.alt}
                  className="w-full h-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(90deg, rgba(11,22,35,${Math.min(
                      0.88,
                      siteConfig.heroOverlayOpacity / 100 + 0.16,
                    )}) 0%, rgba(11,22,35,${Math.max(
                      0.2,
                      siteConfig.heroOverlayOpacity / 210,
                    )}) 52%, rgba(11,22,35,${siteConfig.heroOverlayOpacity / 100}) 100%)`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0b1623]/92 via-[#0b1623]/35 to-transparent"
                />

                <div className="absolute inset-0 flex items-center justify-between px-5 sm:px-10 md:px-14 lg:px-16 pb-16 sm:pb-20 pointer-events-none">
                  <div className="drop-shadow-[0_4px_18px_rgba(0,0,0,0.75)] flex flex-col items-start gap-2">
                    <JacLogo variant="white" size="hero" />
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C5A467]/25 backdrop-blur-md border border-[#C5A467]/50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#F7E8C8]">
                      Uso Interno · JAC Motors Venezuela
                    </span>
                  </div>

                  <div className="text-right drop-shadow-[0_4px_18px_rgba(0,0,0,0.75)]">
                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.22em] text-[#67d4f2] mb-1">
                      {slide.eyebrow}
                    </p>
                    <p
                      className="uppercase text-white tracking-tight leading-none text-lg sm:text-3xl md:text-5xl whitespace-nowrap"
                      style={{ fontFamily: 'var(--font-condensed)' }}
                    >
                      <span className="font-normal opacity-95">{slide.titleLight}</span>
                      <span className="font-extrabold">{slide.titleBold}</span>
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Interactive Executive Quick Actions inside Hero */}
        <div className="absolute inset-x-0 bottom-10 sm:bottom-12 px-5 sm:px-10 md:px-14 lg:px-16 flex flex-wrap items-center justify-between gap-3 z-10">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={generalWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25d366] hover:bg-[#1fb857] text-white px-4 py-2 text-xs font-extrabold shadow-lg transition-all active:scale-95"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Asesoría WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('pricing')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white px-4 py-2 text-xs font-bold transition-all cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 text-[#67d4f2]" />
              <span>Simulador (7 Planes)</span>
            </button>
            <button
              type="button"
              onClick={() => openTestDrive(null)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C5A467]/25 hover:bg-[#C5A467]/40 backdrop-blur-md border border-[#C5A467]/55 text-[#F7E8C8] px-4 py-2 text-xs font-extrabold transition-all cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Agendar Test Drive</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1.5 rounded-full bg-black/35 backdrop-blur-md border border-white/10 px-2.5 py-1.5">
            {HERO_SLIDES.map((s) => {
              const isCurrent = jacSegmentFilter === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Ver portafolio ${s.id}`}
                  onClick={() => handleSelectSegment(s.id)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    isCurrent ? 'w-6 bg-[#5CC4E0]' : 'w-2 bg-white/45 hover:bg-white/75'
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#2F4E6E] via-[#5CC4E0] to-[#C5A467]"
        />
      </section>

      {/* Main Unified Internal Catalog Container */}
      <div className="relative">
        {siteConfig.pageBgStyle === 'custom' && siteConfig.pageBgImageUrl && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center bg-fixed"
            style={{
              backgroundImage: `url(${siteConfig.pageBgImageUrl})`,
              opacity: Math.min(0.35, Math.max(0.05, siteConfig.pageBgOpacity / 100)),
            }}
          />
        )}

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 flex flex-col gap-7">
          {/* 3 Internal Operational Pillars */}
          {siteConfig.trustPillarsEnabled && (
            <section
              aria-label="Características del catálogo interno"
              className="-mt-7 sm:-mt-9 relative z-20 grid grid-cols-1 md:grid-cols-3 gap-3.5"
            >
              <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-white ring-1 ring-slate-950/[0.06] shadow-[0_16px_34px_-16px_rgba(15,23,20,0.22)] px-4 py-4 flex items-center gap-3.5">
                <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2898BA] to-[#2F4E6E] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Car className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#11181C] leading-tight">
                    Portafolio JAC 2027 ({counts.all} Unidades)
                  </p>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5 leading-snug">
                    {counts.jacPersonales} Vehículos Personales + {counts.jacComerciales} Camiones
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('pricing')}
                className="rounded-2xl bg-white/95 backdrop-blur-md border border-white ring-1 ring-slate-950/[0.06] hover:ring-[#2898BA]/50 shadow-[0_16px_34px_-16px_rgba(15,23,20,0.22)] px-4 py-4 flex items-center gap-3.5 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0B1623] to-[#2F4E6E] text-[#DFC48F] flex items-center justify-center shrink-0 shadow-sm">
                  <Calculator className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#11181C] leading-tight">
                    Simulador de 7 Planes Oficiales
                  </p>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5 leading-snug">
                    Llévatelo 2027, Compra Directa, Pago Fácil, Travesía y CrediJAC
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openTestDrive(null)}
                className="rounded-2xl bg-white/95 backdrop-blur-md border border-white ring-1 ring-slate-950/[0.06] hover:ring-[#C5A467]/55 shadow-[0_16px_34px_-16px_rgba(15,23,20,0.22)] px-4 py-4 flex items-center gap-3.5 text-left transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#C5A467] to-[#8C6D34] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Calendar className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#11181C] leading-tight">
                    Agenda Test Drive Ejecutivo
                  </p>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5 leading-snug">
                    Prueba de manejo privada y atención VIP en vitrina JAC
                  </p>
                </div>
              </button>
            </section>
          )}

          {/* Interactive Executive Vehicle Finder (Asistente 3 Clics) */}
          <ExecutiveVehicleFinder
            vehicles={activeVehicles}
            currency={currency}
            whatsappNumber={waPhone}
            onSelectVehicle={(v) => openVehicleDetail(v)}
            onSimulateVehicle={(v) => openSimulatorForVehicle(v)}
            onScheduleTestDrive={(v) => openTestDrive(v)}
          />

          {/* Featured JAC Units from Brochure */}
          {siteConfig.spotlightEnabled && !hasActiveSubFilters && spotlightModels.length > 0 && (
            <section
              aria-label="Unidades destacadas del brochure"
              className="jac-spotlight-dark rounded-3xl p-5 sm:p-7 text-white border border-white/10 shadow-[0_24px_50px_-24px_rgba(11,22,35,0.62)] flex flex-col gap-5"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#DFC48F]">
                    <Sparkles className="w-3.5 h-3.5" />
                    {siteConfig.spotlightEyebrow || 'Unidades Destacadas del Brochure'}
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-white mt-0.5">
                    {siteConfig.spotlightTitle}
                  </h2>
                </div>
                <span className="text-xs text-sky-100/70 font-medium">
                  JAC Motors Venezuela · Corporación BEL
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {spotlightModels.map((spot) => (
                  <article
                    key={spot.id}
                    onClick={() => openVehicleDetail(spot)}
                    className="group rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 hover:border-[#67d4f2]/45 p-3.5 sm:p-4 flex items-center gap-3.5 sm:gap-4 transition-all cursor-pointer"
                  >
                    <div
                      className={`w-28 h-24 sm:w-32 sm:h-32 rounded-xl flex items-center justify-center shrink-0 overflow-hidden shadow-md ${
                        spot.llevateloPlan
                          ? 'bg-[#08121d] p-1'
                          : spot.isFullSceneImage
                            ? 'bg-[#0b1623]'
                            : 'bg-white/95 p-2'
                      }`}
                    >
                      <VehicleImage
                        src={spot.imageUrl}
                        alt={spot.name}
                        modelName={spot.name}
                        className={
                          spot.llevateloPlan
                            ? 'w-full h-full object-contain group-hover:scale-104 transition-transform duration-500'
                            : spot.isFullSceneImage
                              ? 'w-full h-full object-cover group-hover:scale-106 transition-transform duration-500'
                              : 'w-full h-full object-contain group-hover:scale-108 transition-transform duration-500'
                        }
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#67d4f2]">
                          {spot.llevateloPlan
                            ? `Llévatelo de Una 2027 · ${spot.llevateloPlan.segment}`
                            : `JAC Motors · ${spot.brand}`}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                        {spot.name}
                      </h3>
                      <div className="mt-1">
                        <span className="text-[10px] uppercase tracking-wider text-white/60 block">
                          {spot.llevateloPlan
                            ? `Pagas · Inicial en ${spot.llevateloPlan.partesInicial} partes`
                            : 'Inicial referencial'}
                        </span>
                        <span className="text-xl font-extrabold text-[#67d4f2] tabular-nums leading-none">
                          {spot.llevateloPlan
                            ? `$${spot.llevateloPlan.pagoInicial.toLocaleString('es-VE')}`
                            : formatUsdComma(spot.inicial ?? 0)}
                        </span>
                      </div>
                      <span className="text-[11px] text-white/75 tabular-nums truncate">
                        {spot.refQuotaLabel}
                      </span>
                    </div>
                    <a
                      href={getVehicleWhatsAppUrl(spot)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Solicitar ${spot.name} por WhatsApp`}
                      title="Solicitar por WhatsApp"
                      className="w-10 h-10 rounded-full bg-[#25d366] hover:bg-[#1fb857] text-white flex items-center justify-center shrink-0 shadow-md transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* JAC Motors Catalog Selector + Plan Llévatelo de Una 2027 + Category Pills */}
          <section
            aria-label="Catálogo interno JAC Motors Venezuela"
            className="mt-2 pt-2 flex flex-col gap-5"
          >
            <div className="text-center flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#4F759E]">
                PORTAFOLIO INTERNO JAC MOTORS VENEZUELA · 7 PLANES OFICIALES
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#11181C]">
                Catálogo Oficial <span className="text-[#2898BA]">JAC Motors 2027</span>
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 max-w-2xl">
                Filtra entre <strong className="text-[#11181C]">Vehículos Personales</strong> y{' '}
                <strong className="text-[#11181C]">Comerciales</strong>, revisa el flyer oficial
                Llévatelo de Una 2027, simula cualquiera de los 7 planes oficiales y envía
                solicitudes internas por WhatsApp.
              </p>
            </div>

            {/* Plan Llévatelo de Una 2027 Highlight & Segment Bar */}
            <div className="rounded-2xl bg-gradient-to-r from-[#0B1623] via-[#13293F] to-[#1D4E6E] border border-[#5CC4E0]/30 px-4 sm:px-5 py-3.5 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#2898BA]/25 border border-[#5CC4E0]/45 text-[#67d4f2] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#DFC48F]">
                      PLAN LLÉVATELO DE UNA 2027 · + 6 PLANES OFICIALES EN SIMULADOR
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#2898BA]/35 text-[10px] font-extrabold text-[#67d4f2]">
                      Inicial en 5 partes + 30 cuotas
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-white mt-0.5">
                    {counts.jacPersonales} Vehículos Personales y {counts.jacComerciales} Camiones
                    Comerciales disponibles para solicitud interna
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSelectSegment('all')}
                  className={`px-3.5 py-2 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer ${
                    jacSegmentFilter === 'all'
                      ? 'bg-[#2898BA] text-white shadow-sm'
                      : 'bg-white/10 hover:bg-white/20 text-sky-100'
                  }`}
                >
                  Todos ({counts.jac})
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSegment('Vehículos Personales')}
                  className={`px-3.5 py-2 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer ${
                    jacSegmentFilter === 'Vehículos Personales'
                      ? 'bg-[#C5A467] text-[#0B1623] shadow-sm'
                      : 'bg-white/10 hover:bg-white/20 text-sky-100'
                  }`}
                >
                  Vehículos Personales ({counts.jacPersonales})
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSegment('Comerciales')}
                  className={`px-3.5 py-2 rounded-xl text-[11px] font-extrabold transition-all cursor-pointer ${
                    jacSegmentFilter === 'Comerciales'
                      ? 'bg-[#C5A467] text-[#0B1623] shadow-sm'
                      : 'bg-white/10 hover:bg-white/20 text-sky-100'
                  }`}
                >
                  Comerciales ({counts.jacComerciales})
                </button>
              </div>
            </div>

            {/* Category Logo Pills */}
            <div
              role="tablist"
              aria-label="Filtrar por categoría"
              className="flex flex-wrap items-center justify-center gap-2.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'all'}
                onClick={() => setActiveCategory('all')}
                className={`px-4 h-10 rounded-full border text-xs font-extrabold transition-all cursor-pointer ${
                  activeCategory === 'all'
                    ? 'bg-[#2F4E6E] border-[#2F4E6E] text-white shadow-xs'
                    : 'bg-white border-gray-200 text-gray-600 hover:border-[#2898BA]/50'
                }`}
              >
                Todas las líneas
              </button>

              {visibleCategoryPills.includes('SUVs') && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === 'SUVs'}
                  onClick={() => setActiveCategory('SUVs')}
                  className={`flex items-center justify-center px-3.5 h-10 rounded-full transition-all border-2 cursor-pointer ${
                    activeCategory === 'SUVs'
                      ? 'bg-[#2898BA] border-[#5CC4E0] shadow-xs'
                      : 'bg-white border-gray-200 hover:border-[#2898BA]/50'
                  }`}
                >
                  <SuvsPillLogo active={activeCategory === 'SUVs'} />
                </button>
              )}

              {visibleCategoryPills.includes('Sedanes') && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === 'Sedanes'}
                  onClick={() => setActiveCategory('Sedanes')}
                  className={`flex items-center justify-center px-3.5 h-10 rounded-full transition-all border-2 cursor-pointer ${
                    activeCategory === 'Sedanes'
                      ? 'bg-white border-[#2898BA] shadow-xs'
                      : 'bg-white border-gray-200 hover:border-[#2898BA]/50'
                  }`}
                >
                  <SedanesPillLogo active={activeCategory === 'Sedanes'} />
                </button>
              )}

              {visibleCategoryPills.includes('Pick-Ups') && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === 'Pick-Ups'}
                  onClick={() => setActiveCategory('Pick-Ups')}
                  className={`flex items-center justify-center px-3.5 h-10 rounded-full transition-all border-2 cursor-pointer ${
                    activeCategory === 'Pick-Ups'
                      ? 'bg-white border-[#2898BA] shadow-xs'
                      : 'bg-white border-gray-200 hover:border-[#2898BA]/50'
                  }`}
                >
                  <PickupsPillLogo active={activeCategory === 'Pick-Ups'} />
                </button>
              )}

              {visibleCategoryPills.includes('Camiones') && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === 'Camiones'}
                  onClick={() => setActiveCategory('Camiones')}
                  className={`flex items-center justify-center px-3.5 h-10 rounded-full transition-all border-2 cursor-pointer ${
                    activeCategory === 'Camiones'
                      ? 'bg-white border-[#2898BA] shadow-xs'
                      : 'bg-white border-gray-200 hover:border-[#2898BA]/50'
                  }`}
                >
                  <CamionesPillLogo active={activeCategory === 'Camiones'} />
                </button>
              )}

              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'favorites'}
                onClick={() => setActiveCategory('favorites')}
                className={`inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-full transition-all border text-xs font-extrabold cursor-pointer ${
                  activeCategory === 'favorites'
                    ? 'bg-[#163452] border-[#5CC4E0] text-[#67d4f2]'
                    : 'bg-white border-gray-200 text-[#2F4E6E] hover:border-[#2898BA]/50'
                }`}
              >
                <Bookmark
                  className={`w-3.5 h-3.5 ${
                    activeCategory === 'favorites' ? 'fill-[#67d4f2]' : ''
                  }`}
                />
                <span>Guardados ({counts.favorites})</span>
              </button>
            </div>

            {/* Search & Technical Filter Toolbar */}
            <div className="rounded-2xl bg-white/95 border border-gray-200/80 shadow-xs p-3.5 sm:p-4 flex flex-col gap-3">
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
                <div className="flex-1 relative">
                  <Search
                    className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="catalog-search"
                    name="catalog-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por modelo, línea, código brochure (ej. ARENA, NEVADO, TEPUY, T9, URBAN 3T, 6T)..."
                    className="w-full rounded-xl border border-gray-200 bg-[#f9fafb] pl-10 pr-9 py-2.5 text-sm text-[#11181C] placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#2898BA] focus:ring-2 focus:ring-[#2898BA]/15 transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label className="flex-1 md:flex-none inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-[#f9fafb] px-3.5 py-2.5 text-xs font-semibold text-gray-600">
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#2898BA] shrink-0" />
                    <select
                      aria-label="Ordenar modelos"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="bg-transparent text-xs font-bold text-[#11181C] focus:outline-none cursor-pointer"
                    >
                      <option value="official">Orden de brochure</option>
                      <option value="inicial-asc">Menor inicial</option>
                      <option value="inicial-desc">Mayor inicial</option>
                      <option value="price-asc">Menor precio total</option>
                      <option value="hp-desc">Mayor potencia (HP)</option>
                    </select>
                  </label>

                  <div className="inline-flex items-center rounded-xl border border-gray-200 bg-[#f9fafb] p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-label="Vista cuadrícula"
                      className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-[#2898BA] text-white shadow-2xs'
                          : 'text-gray-500 hover:text-[#11181C]'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      aria-label="Vista lista ejecutiva"
                      className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                        viewMode === 'list'
                          ? 'bg-[#2898BA] text-white shadow-2xs'
                          : 'text-gray-500 hover:text-[#11181C]'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#f2f5f8] p-1">
                    <Settings2 className="w-3.5 h-3.5 text-[#4F759E] ml-1.5 mr-0.5" />
                    {(['all', 'Automática', 'Sincrónica'] as const).map((tr) => (
                      <button
                        key={tr}
                        type="button"
                        onClick={() => setTransmissionFilter(tr)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          transmissionFilter === tr
                            ? 'bg-white text-[#2086A4] shadow-2xs'
                            : 'text-gray-500 hover:text-gray-800'
                        }`}
                      >
                        {tr === 'all' ? 'Todas cajas' : tr}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#f2f5f8] p-1">
                    <Fuel className="w-3.5 h-3.5 text-[#4F759E] ml-1.5 mr-0.5" />
                    {(['all', 'Gasolina', 'Diésel', 'Eléctrico'] as const).map((fl) => (
                      <button
                        key={fl}
                        type="button"
                        onClick={() => setFuelFilter(fl)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          fuelFilter === fl
                            ? 'bg-white text-[#2086A4] shadow-2xs'
                            : 'text-gray-500 hover:text-gray-800'
                        }`}
                      >
                        {fl === 'all' ? 'Combustible' : fl}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOnlyImmediate((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                      onlyImmediate
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        onlyImmediate ? 'bg-emerald-500' : 'bg-gray-300'
                      }`}
                    />
                    <span>Entrega Inmediata</span>
                  </button>

                  {/* Interactive Currency Toggle USD <-> Bs BCV */}
                  <div className="inline-flex items-center gap-0.5 rounded-lg bg-[#f2f5f8] p-1">
                    <DollarSign className="w-3.5 h-3.5 text-[#2898BA] ml-1" />
                    {(['USD', 'BS'] as const).map((cur) => (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => setCurrency(cur)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition-colors cursor-pointer ${
                          currency === cur
                            ? 'bg-[#2898BA] text-white shadow-2xs'
                            : 'text-gray-500 hover:text-gray-800'
                        }`}
                      >
                        {cur === 'USD' ? 'USD' : 'Bs BCV'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="font-semibold text-gray-400 tabular-nums">
                    {filteredVehicles.length}{' '}
                    {filteredVehicles.length === 1 ? 'unidad' : 'unidades'}
                  </span>
                  {(hasActiveSubFilters || activeCategory !== 'all') && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-xs font-bold text-[#2898BA] hover:underline cursor-pointer"
                    >
                      Restablecer
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Unified Vehicle & Motorcycle Results */}
          {filteredVehicles.length === 0 ? (
            <section className="rounded-2xl border border-gray-200 bg-white p-10 text-center flex flex-col items-center gap-3 mt-1 shadow-xs">
              <span className="material-symbols-outlined text-[42px] text-gray-400">search_off</span>
              <h3 className="text-lg font-bold text-[#11181C]">
                No encontramos unidades con esos filtros
              </h3>
              <p className="text-sm text-gray-500 max-w-md">
                Limpia la búsqueda o cambia la marca para ver las {activeVehicles.length} unidades
                del catálogo interno.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-1 px-5 py-2.5 rounded-xl bg-[#2898BA] text-white text-sm font-bold hover:bg-[#2086A4] shadow-md cursor-pointer"
              >
                Ver todo el catálogo
              </button>
            </section>
          ) : (
            <div className="flex flex-col gap-12 mt-1">
              {(activeCategory === 'all' || activeCategory === 'favorites'
                ? ALL_CATEGORIES
                : [activeCategory]
              ).map((category) => {
                const categoryModels = filteredVehicles.filter((v) => v.brand === category);
                if (categoryModels.length === 0) return null;
                const meta = CATEGORY_META[category];

                return (
                  <section
                    key={category}
                    aria-label={`Modelos ${category}`}
                    className="flex flex-col gap-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-950/[0.08]">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[#2F4E6E]/10 text-[#2F4E6E]">
                          {category === 'Camiones' ? (
                            <Truck className="w-4 h-4" />
                          ) : category === 'Pick-Ups' ? (
                            <Compass className="w-4 h-4" />
                          ) : (
                            <Car className="w-4 h-4" />
                          )}
                        </span>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base sm:text-lg font-extrabold text-[#11181C]">
                              {meta.title}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#2898BA]/12 text-[#2086A4]">
                              {categoryModels.length}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 hidden sm:block">
                            {meta.badge} · {meta.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div
                      className={
                        viewMode === 'grid'
                          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                          : 'flex flex-col gap-4'
                      }
                    >
                      {categoryModels.map((vehicle) => {
                        const inicialVal =
                          vehicle.inicial ?? Number((vehicle.price * 0.3).toFixed(2));
                        const avail = getAvailabilityPill(vehicle);
                        const isFav = state.favoriteIds.includes(vehicle.id);
                        const isCompared = compareIds.includes(vehicle.id);
                        const waLink = getVehicleWhatsAppUrl(vehicle);
                        const planCount = countPlansForVehicle(vehicle, state.planOverrides);

                        if (viewMode === 'list') {
                          return (
                            <article
                              key={vehicle.id}
                              onClick={() => openVehicleDetail(vehicle)}
                              className="bg-white/95 rounded-2xl border border-gray-200/80 hover:border-[#2898BA]/50 shadow-xs hover:shadow-lg transition-all p-4 flex flex-col md:flex-row items-stretch md:items-center gap-5 cursor-pointer group"
                            >
                              <div
                                className={`w-full md:w-56 h-56 md:h-40 rounded-xl overflow-hidden shrink-0 relative flex items-center justify-center ${
                                  vehicle.llevateloPlan
                                    ? 'bg-[#08121d] p-1.5'
                                    : vehicle.isFullSceneImage
                                      ? 'bg-[#0b1623]'
                                      : 'jac-card-stage p-2'
                                }`}
                              >
                                <span
                                  className={`absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${avail.classes}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${avail.dot}`} />
                                  {avail.label}
                                </span>
                                <VehicleImage
                                  src={vehicle.imageUrl}
                                  alt={vehicle.name}
                                  modelName={vehicle.name}
                                  className={
                                    vehicle.llevateloPlan
                                      ? 'w-full h-full object-contain group-hover:scale-103 transition-transform duration-500'
                                      : vehicle.isFullSceneImage
                                        ? 'w-full h-full object-cover group-hover:scale-105 transition-transform duration-500'
                                        : 'w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-500'
                                  }
                                />
                              </div>

                              <div className="flex-1 min-w-0 flex flex-col gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2898BA]">
                                    JAC Motors · {vehicle.brand}
                                  </span>
                                  {vehicle.brochureCode && (
                                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                                      {vehicle.brochureCode}
                                    </span>
                                  )}
                                </div>
                                <h3 className="text-lg font-extrabold text-[#11181C]">
                                  {vehicle.name}
                                </h3>
                                <p className="text-xs text-gray-500 line-clamp-1">{vehicle.specs}</p>
                                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-gray-600 pt-1">
                                  <span className="inline-flex items-center gap-1">
                                    <Gauge className="w-3.5 h-3.5 text-[#2898BA]" />
                                    {vehicle.powerHp ? `${vehicle.powerHp} HP` : '—'}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Settings2 className="w-3.5 h-3.5 text-[#2898BA]" />
                                    {vehicle.transmission ?? 'Sincrónica'}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Fuel className="w-3.5 h-3.5 text-[#2898BA]" />
                                    {vehicle.fuelType ?? 'Gasolina'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex md:flex-col items-center md:items-end justify-between gap-3 md:min-w-[245px] border-t md:border-t-0 md:border-l border-gray-100 pt-3 md:pt-0 md:pl-5">
                                <div className="md:text-right">
                                  {vehicle.llevateloPlan ? (
                                    <>
                                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A5D28] dark:text-[#DFC48F] block">
                                        Llévatelo de Una 2027 · Inicial en{' '}
                                        {vehicle.llevateloPlan.partesInicial} partes
                                      </span>
                                      <span className="text-xl sm:text-2xl font-extrabold text-[#2898BA] tabular-nums leading-tight">
                                        Pagas{' '}
                                        {currency === 'BS'
                                          ? formatBs(vehicle.llevateloPlan.pagoInicial)
                                          : `$${vehicle.llevateloPlan.pagoInicial.toLocaleString('es-VE')}`}
                                      </span>
                                      <span className="block text-[11px] font-bold text-gray-600 tabular-nums">
                                        {vehicle.llevateloPlan.cuotasMensuales} cuotas de{' '}
                                        {currency === 'BS'
                                          ? formatBs(vehicle.llevateloPlan.montoCuota)
                                          : `$${vehicle.llevateloPlan.montoCuota.toLocaleString('es-VE')}`}
                                        /mes
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                                        Inicial ref. · Total {formatCatalogMoney(vehicle.price)}
                                      </span>
                                      <span className="text-2xl font-extrabold text-[#2898BA] tabular-nums leading-tight">
                                        {formatCatalogMoney(inicialVal)}
                                      </span>
                                      <span className="block text-[11px] font-semibold text-gray-500 tabular-nums">
                                        {vehicle.refQuotaLabel}
                                      </span>
                                    </>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openSimulatorForVehicle(vehicle);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-[#2898BA]/35 bg-[#E6F4F8] hover:bg-[#2898BA] hover:text-white dark:bg-[#2898BA]/18 dark:text-[#67d4f2] dark:hover:bg-[#2898BA] dark:hover:text-white text-xs font-extrabold text-[#1B4E63] cursor-pointer transition-colors"
                                  >
                                    <Calculator className="w-3.5 h-3.5" />
                                    <span>{planCount} planes</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openVehicleDetail(vehicle);
                                    }}
                                    className="px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:border-[#2898BA] hover:text-[#2898BA] text-xs font-bold text-gray-700 cursor-pointer"
                                  >
                                    Ficha
                                  </button>
                                  <a
                                    href={waLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white text-xs font-extrabold shadow-xs"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    <span>Solicitar</span>
                                  </a>
                                </div>
                              </div>
                            </article>
                          );
                        }

                        return (
                          <article
                            key={vehicle.id}
                            onClick={() => openVehicleDetail(vehicle)}
                            className="bg-white/95 backdrop-blur-xs w-full rounded-2xl flex flex-col overflow-hidden relative border border-gray-200/80 shadow-[0_12px_28px_-16px_rgba(11,22,35,0.16)] md:hover:border-[#2898BA]/50 transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] md:hover:-translate-y-1.5 md:hover:shadow-[0_24px_44px_-16px_rgba(40,152,186,0.22)] active:scale-[0.985] group cursor-pointer"
                          >
                            {/* Top Hover Accent Bar */}
                            <span
                              aria-hidden="true"
                              className="absolute top-0 inset-x-0 h-1 opacity-0 group-hover:opacity-100 transition-opacity z-20 bg-gradient-to-r from-[#2F4E6E] via-[#5CC4E0] to-[#2898BA]"
                            />

                            {/* Showroom Stage */}
                            <div
                              className={`w-full flex items-center justify-center overflow-hidden relative ${
                                vehicle.llevateloPlan
                                  ? 'h-72 sm:h-80 bg-gradient-to-b from-[#08121d] to-[#0f2236] p-2'
                                  : vehicle.isFullSceneImage
                                    ? 'h-56 sm:h-60 bg-[#0b1623]'
                                    : 'h-56 sm:h-60 jac-card-stage p-3'
                              }`}
                            >
                              {/* Top-Left Brand + Plan Badges */}
                              <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5">
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-2xs dark-keep-light bg-[#0B1623]/90 text-[#67d4f2] border border-[#5CC4E0]/35">
                                  {vehicle.llevateloPlan
                                    ? 'Llévatelo de Una 2027'
                                    : 'JAC Motors'}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold shadow-2xs ${avail.classes}`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${avail.dot}`} />
                                  {vehicle.llevateloPlan ? vehicle.llevateloPlan.segment : avail.label}
                                </span>
                              </div>

                              {/* Top-Right Quick Flyer Zoom, Save & Compare */}
                              <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
                                {vehicle.llevateloPlan && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setFlyerLightboxVehicle(vehicle);
                                    }}
                                    aria-label={`Ampliar flyer ${vehicle.name}`}
                                    title="Ver flyer oficial 2027"
                                    className="w-8 h-8 rounded-full backdrop-blur-md border bg-white/90 border-gray-200/80 text-[#0D1B2A] hover:text-[#2898BA] dark:bg-[#0B1623]/85 dark:border-white/20 dark:text-sky-100 dark:hover:text-[#67d4f2] flex items-center justify-center transition-all cursor-pointer"
                                  >
                                    <ZoomIn className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleFavorite(vehicle);
                                  }}
                                  aria-label={isFav ? 'Quitar de guardados' : 'Guardar unidad'}
                                  className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition-all cursor-pointer ${
                                    isFav
                                      ? 'bg-[#2898BA] border-[#2898BA] text-white shadow-sm'
                                      : 'bg-white/90 border-gray-200/80 text-gray-600 hover:text-[#2898BA] dark:bg-[#0B1623]/85 dark:border-white/20 dark:text-sky-100 dark:hover:text-[#67d4f2]'
                                  }`}
                                >
                                  <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white' : ''}`} />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleCompare(vehicle.id);
                                  }}
                                  aria-label={
                                    isCompared ? 'Quitar del comparador' : 'Añadir al comparador'
                                  }
                                  className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition-all cursor-pointer ${
                                    isCompared
                                      ? 'bg-[#123352] border-[#5CC4E0] text-[#67d4f2] shadow-sm'
                                      : 'bg-white/90 border-gray-200/80 text-gray-600 hover:text-[#2F4E6E] dark:bg-[#0B1623]/85 dark:border-white/20 dark:text-sky-100 dark:hover:text-[#67d4f2]'
                                  }`}
                                >
                                  <Scale className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <VehicleImage
                                src={vehicle.imageUrl}
                                alt={`${vehicle.marca ?? 'JAC Motors'} ${vehicle.name}`}
                                modelName={vehicle.name}
                                className={
                                  vehicle.llevateloPlan
                                    ? 'w-full h-full object-contain rounded-lg transition-transform duration-500 md:group-hover:scale-103'
                                    : vehicle.isFullSceneImage
                                      ? 'w-full h-full object-cover transition-transform duration-500 md:group-hover:scale-105'
                                      : 'w-full h-full object-contain mix-blend-multiply transition-transform duration-500 md:group-hover:scale-106'
                                }
                              />
                            </div>

                            {/* Card Info + Brochure Summary + Primary WhatsApp CTA */}
                            <div className="bg-white p-5 flex flex-col gap-3 flex-1 justify-between">
                              <div className="flex flex-col gap-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-[#4F759E]">
                                    {vehicle.brand} · {vehicle.year ?? 2026}
                                  </span>
                                  {vehicle.colors && vehicle.colors.length > 0 && (
                                    <div
                                      className="flex items-center gap-1"
                                      aria-label="Colores disponibles"
                                    >
                                      {vehicle.colors.map((c) => (
                                        <span
                                          key={c.name}
                                          title={c.name}
                                          className="w-2.5 h-2.5 rounded-full border border-black/15"
                                          style={{ backgroundColor: c.hex }}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <div>
                                  <h3 className="text-lg font-extrabold text-[#11181C] leading-snug">
                                    {vehicle.name}
                                  </h3>
                                  <p className="text-xs text-gray-500 truncate mt-0.5">
                                    {vehicle.subtitle}
                                  </p>
                                </div>

                                {/* Compact Brochure Spec Strip */}
                                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#f2f5f8] border border-gray-100 p-2 text-center">
                                  <div>
                                    <span className="text-[9.5px] font-bold uppercase text-gray-400 block">
                                      Potencia
                                    </span>
                                    <span className="text-[11px] font-extrabold text-[#11181C] tabular-nums">
                                      {vehicle.powerHp ? `${vehicle.powerHp} HP` : '—'}
                                    </span>
                                  </div>
                                  <div className="border-x border-gray-200/80 px-1">
                                    <span className="text-[9.5px] font-bold uppercase text-gray-400 block">
                                      Caja
                                    </span>
                                    <span className="text-[11px] font-extrabold text-[#11181C] truncate block">
                                      {vehicle.transmission === 'Automática' ? 'Aut.' : 'Sinc.'}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-[9.5px] font-bold uppercase text-gray-400 block">
                                      Energía
                                    </span>
                                    <span className="text-[11px] font-extrabold text-[#11181C] truncate block">
                                      {vehicle.fuelType ?? 'Gasolina'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Reference Pricing + Primary WhatsApp Request CTA */}
                              <div className="pt-2 border-t border-gray-100 flex flex-col gap-2.5">
                                {vehicle.llevateloPlan ? (
                                  <div className="flex items-end justify-between gap-2">
                                    <div>
                                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A5D28] dark:text-[#DFC48F] block">
                                        Pagas · Inicial en {vehicle.llevateloPlan.partesInicial}{' '}
                                        partes
                                      </span>
                                      <span className="text-lg sm:text-xl font-extrabold text-[#2898BA] tabular-nums leading-tight">
                                        {currency === 'BS'
                                          ? formatBs(vehicle.llevateloPlan.pagoInicial)
                                          : `$${vehicle.llevateloPlan.pagoInicial.toLocaleString('es-VE')}`}
                                      </span>
                                    </div>
                                    <div className="text-right">
                                      <span className="text-[10px] font-semibold text-gray-400 block">
                                        Resto {vehicle.llevateloPlan.cuotasMensuales} cuotas
                                      </span>
                                      <span className="text-xs font-extrabold text-[#11181C] tabular-nums">
                                        {currency === 'BS'
                                          ? formatBs(vehicle.llevateloPlan.montoCuota)
                                          : `$${vehicle.llevateloPlan.montoCuota.toLocaleString('es-VE')}`}
                                        /mes
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-end justify-between gap-2">
                                    <div>
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                                        Inicial ref.
                                      </span>
                                      <span className="text-xl font-extrabold tabular-nums leading-tight text-[#2898BA]">
                                        {formatCatalogMoney(inicialVal)}
                                      </span>
                                    </div>
                                    <div className="text-right">
                                      <span className="text-[10px] font-semibold text-gray-400 block">
                                        Ref. {formatCatalogMoney(vehicle.price)}
                                      </span>
                                      <span className="text-[11px] font-bold text-[#11181C] tabular-nums">
                                        {vehicle.refQuotaLabel}
                                      </span>
                                    </div>
                                  </div>
                                )}

                                <div className="flex items-center gap-1.5">
                                  <a
                                    href={waLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 bg-[#25d366] hover:bg-[#1fb857] text-white rounded-xl text-xs font-extrabold tracking-wide shadow-sm hover:shadow-md active:scale-95 transition-all"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>WhatsApp</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openSimulatorForVehicle(vehicle);
                                    }}
                                    title={`Simular ${planCount} planes oficiales`}
                                    className="inline-flex items-center gap-1 px-2.5 py-2.5 rounded-xl border border-[#2898BA]/35 bg-[#E6F4F8] hover:bg-[#2898BA] hover:text-white dark:bg-[#2898BA]/18 dark:text-[#67d4f2] dark:hover:bg-[#2898BA] dark:hover:text-white text-[11px] font-extrabold text-[#1B4E63] transition-colors cursor-pointer shrink-0"
                                  >
                                    <Calculator className="w-3.5 h-3.5" />
                                    <span>{planCount} planes</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openVehicleDetail(vehicle);
                                    }}
                                    className="px-2.5 py-2.5 rounded-xl border border-gray-200 bg-[#f9fafb] hover:border-[#2898BA] hover:text-[#2898BA] text-xs font-bold text-[#11181C] transition-colors cursor-pointer shrink-0"
                                  >
                                    Ficha
                                  </button>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* Footer / Internal Coordination Desk */}
          {siteConfig.advisorSectionEnabled && (
            <section
              aria-label="Mesa interna de coordinación JAC Motors Venezuela"
              className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
            >
              <div className="lg:col-span-7 rounded-2xl bg-white/95 border border-gray-200/80 shadow-sm p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F2E7] border border-[#C5A467]/40 text-[#7A5D28] text-[11px] font-extrabold uppercase tracking-wider dark:bg-[#C5A467]/15 dark:text-[#DFC48F]">
                      <Building2 className="w-3.5 h-3.5" />
                      Canal Interno B2B
                    </span>
                    <span className="text-xs font-semibold text-gray-400">
                      {siteConfig.advisorName}
                    </span>
                  </div>

                  <h3 className="text-xl font-extrabold text-[#11181C] tracking-tight">
                    ¿Necesitas confirmar inventario, colores o condiciones de los 7 planes JAC?
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Canal exclusivo para empleados y agentes de{' '}
                    <strong className="text-[#11181C]">JAC Motors Venezuela</strong>. Escríbenos
                    directamente para validación de stock, reservas internas y soporte operativo.
                  </p>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <MapPin className="w-4 h-4 text-[#2898BA] shrink-0" />
                      <span>{siteConfig.locationLabel}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Clock className="w-4 h-4 text-[#2898BA] shrink-0" />
                      <span>{siteConfig.businessHours}</span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100">
                  <a
                    href={generalWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white text-sm font-extrabold shadow-md hover:shadow-lg transition-all"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Consulta Rápida WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openTestDrive(null)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1623] hover:bg-[#142a44] border border-[#C5A467]/45 text-[#F7E8C8] text-sm font-extrabold shadow-sm transition-colors cursor-pointer dark-keep-light"
                  >
                    <Calendar className="w-4 h-4 text-[#DFC48F]" />
                    <span>Agendar Test Drive</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('how-it-works')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:border-[#2898BA] hover:text-[#2898BA] text-gray-700 text-sm font-bold transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Ver Guía Operativa</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl jac-spotlight-dark text-white p-6 sm:p-7 flex flex-col justify-between gap-5 border border-white/10 shadow-[0_20px_42px_-18px_rgba(11,22,35,0.55)]">
                <div className="flex flex-col gap-2.5">
                  <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-full bg-[#2898BA]/25 border border-[#5CC4E0]/35 text-[#67d4f2] text-[11px] font-extrabold uppercase tracking-wider">
                    <Calculator className="w-3.5 h-3.5" />
                    Herramienta de Cálculo
                  </span>
                  <h3 className="text-xl font-extrabold tracking-tight leading-snug text-white">
                    Simulador Multi-Plan JAC (7 Planes Oficiales)
                  </h3>
                  <p className="text-sm text-sky-100/75 leading-relaxed">
                    Compara Llévatelo de Una 2027, Compra Directa, Pago Fácil, Travesía, Travesía 3
                    Pagos, Facilito de JAC y Llévatelo Fiao en USD y Bs (BCV) al instante.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('pricing')}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white text-sm font-extrabold shadow-md transition-all cursor-pointer"
                >
                  <span>Abrir Simulador Interno</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Executive Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 sm:right-6 z-50 rounded-2xl bg-[#0B1623]/95 backdrop-blur-md border border-[#C5A467]/45 text-white px-4 py-2.5 shadow-2xl flex items-center gap-2.5 text-xs font-bold jac-fade-up dark-keep-light"
        >
          <span className="w-2 h-2 rounded-full bg-[#67d4f2]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Floating Executive Compare Dock */}
      {compareVehicles.length > 0 && (
        <div className="fixed bottom-18 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[94vw] max-w-xl rounded-2xl bg-[#0D1926]/95 backdrop-blur-md border border-[#5CC4E0]/35 text-white px-4 py-3 shadow-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#2898BA]/25 text-[#67d4f2] flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#67d4f2] block">
                Comparador ({compareVehicles.length}/3)
              </span>
              <p className="text-xs font-semibold text-white truncate">
                {compareVehicles.map((v) => v.name).join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              Limpiar
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white text-xs font-extrabold shadow-md cursor-pointer"
            >
              <span>Comparar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Interactive Floating Executive Concierge */}
      {siteConfig.floatingWhatsappEnabled && (
        <ExecutiveConciergeWidget
          whatsappNumber={waPhone}
          onOpenFinder={scrollToFinder}
          onOpenSimulator={() => navigate('pricing')}
          onOpenTestDrive={() => openTestDrive(null)}
        />
      )}

      {/* Test Drive / Visita Ejecutiva Modal */}
      {testDriveOpen && (
        <TestDriveModal
          initialVehicle={testDriveVehicle}
          onClose={() => setTestDriveOpen(false)}
        />
      )}

      {/* Comparator Modal */}
      {compareOpen && (
        <CompareVehiclesModal
          vehicles={compareVehicles}
          onClose={() => setCompareOpen(false)}
          onRemove={(id) => toggleCompare(id)}
          onSelectVehicle={(v) => openVehicleDetail(v)}
        />
      )}

      {/* Official Llévatelo de Una 2027 Flyer Lightbox */}
      {flyerLightboxVehicle?.llevateloPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Flyer ${flyerLightboxVehicle.name}`}
          onClick={() => setFlyerLightboxVehicle(null)}
          className="fixed inset-0 z-50 bg-[#0b1623]/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-[#0d1926] rounded-3xl border border-white/15 overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-white/10 text-white">
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#67d4f2] block">
                  {flyerLightboxVehicle.llevateloPlan.planName} ·{' '}
                  {flyerLightboxVehicle.llevateloPlan.segment}
                </span>
                <h3 className="text-sm font-extrabold truncate">{flyerLightboxVehicle.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setFlyerLightboxVehicle(null)}
                aria-label="Cerrar flyer"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-[#08121d] flex items-center justify-center max-h-[72vh] overflow-auto">
              <img
                src={flyerLightboxVehicle.llevateloPlan.flyerImageUrl}
                alt={`Flyer oficial ${flyerLightboxVehicle.name}`}
                className="max-h-[68vh] w-auto object-contain rounded-xl"
              />
            </div>
            <div className="px-4 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <a
                href={flyerLightboxVehicle.llevateloPlan.flyerImageUrl}
                download={`${flyerLightboxVehicle.id}-llevatelo-2027.jpg`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Flyer JPG</span>
              </a>
              <a
                href={getVehicleWhatsAppUrl(flyerLightboxVehicle)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white text-xs font-extrabold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Solicitar por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
