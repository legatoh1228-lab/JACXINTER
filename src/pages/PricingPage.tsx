import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Calculator,
  Calendar,
  Car,
  Check,
  Cog,
  Copy,
  Download,
  FileText,
  Fuel,
  Gauge,
  Image as ImageIcon,
  Info,
  Layers,
  MessageCircle,
  Ruler,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  Wrench,
  X,
  ZoomIn,
} from 'lucide-react';
import { ExecutiveConciergeWidget } from '../components/ExecutiveConciergeWidget';
import { JacLogo } from '../components/JacLogo';
import { PortalLayout } from '../components/PortalLayout';
import { TestDriveModal } from '../components/TestDriveModal';
import { VehicleImage } from '../components/VehicleImage';
import { useApp } from '../context/AppContext';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';
import { EXCHANGE_RATE_BS, formatUsdComma } from '../data/initialData';
import {
  getOfficialPlansForVehicle,
  JAC_LEGAL_DISCLAIMER,
  JacPlanId,
  OfficialPlanQuote,
} from '../data/jacFinancingPlans';
import { PaymentFrequency, VehicleCategory, VehicleColorOption } from '../types';

type SimulatorMode = 'official' | 'custom';
type CategoryFilter = 'all' | VehicleCategory;
type TechSpecTab = 'all' | 'motor' | 'chasis' | 'dimensiones' | 'equipamiento';

const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'SUVs', label: 'SUVs' },
  { id: 'Sedanes', label: 'Sedanes' },
  { id: 'Pick-Ups', label: 'Pick-Ups' },
  { id: 'Camiones', label: 'Camiones' },
];

const TECH_TABS: { id: TechSpecTab; code: string; label: string; icon: typeof Cog }[] = [
  { id: 'all', code: '00', label: 'Resumen Completo', icon: Layers },
  { id: 'motor', code: '01', label: 'Motor y Tren Motriz', icon: Cog },
  { id: 'chasis', code: '02', label: 'Chasis y Seguridad', icon: Wrench },
  { id: 'dimensiones', code: '03', label: 'Dimensiones y Carga', icon: Ruler },
  { id: 'equipamiento', code: '04', label: 'Equipamiento', icon: Sparkles },
];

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

export function PricingPage() {
  const { state, navigate } = useApp();
  const activeVehicles = useMemo(
    () => state.vehicles.filter((v) => v.active),
    [state.vehicles],
  );

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [vehicleId, setVehicleId] = useState<string>(() => {
    try {
      const fromCatalog = sessionStorage.getItem('jac_simulator_vehicle_id');
      if (fromCatalog) {
        sessionStorage.removeItem('jac_simulator_vehicle_id');
        return fromCatalog;
      }
    } catch {
      // ignore storage errors
    }
    return activeVehicles[0]?.id || 'jac-js2-arena-sport-mt';
  });

  const [mode, setMode] = useState<SimulatorMode>('official');
  const [selectedPlanId, setSelectedPlanId] = useState<JacPlanId>('llevatelo-2027');
  const [bcvRateInput, setBcvRateInput] = useState<string>(
    (state.bcvRate ?? EXCHANGE_RATE_BS).toFixed(2),
  );
  const [tradeIn, setTradeIn] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof state.bcvRate === 'number' && state.bcvRate > 0) {
      setBcvRateInput(state.bcvRate.toFixed(2));
    }
  }, [state.bcvRate]);

  // Vehicle showcase & technical sheet UI state
  const [stageMode, setStageMode] = useState<'flyer' | 'photo'>('flyer');
  const [selectedColor, setSelectedColor] = useState<VehicleColorOption | null>(null);
  const [techTab, setTechTab] = useState<TechSpecTab>('all');
  const [flyerLightboxOpen, setFlyerLightboxOpen] = useState(false);
  const [testDriveOpen, setTestDriveOpen] = useState(false);

  // Custom simulator state
  const [inicialPct, setInicialPct] = useState(30);
  const [months, setMonths] = useState(30);
  const [freq, setFreq] = useState<PaymentFrequency>('mensual');
  const [payrollMode, setPayrollMode] = useState(state.payrollDeductionEnabled);

  const bcvRate = useMemo(() => {
    const parsed = Number(bcvRateInput.replace(',', '.'));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : EXCHANGE_RATE_BS;
  }, [bcvRateInput]);

  const filteredVehicles = useMemo(
    () =>
      categoryFilter === 'all'
        ? activeVehicles
        : activeVehicles.filter((v) => v.brand === categoryFilter),
    [activeVehicles, categoryFilter],
  );

  useEffect(() => {
    if (
      filteredVehicles.length > 0 &&
      !filteredVehicles.some((v) => v.id === vehicleId)
    ) {
      setVehicleId(filteredVehicles[0].id);
    }
  }, [filteredVehicles, vehicleId]);

  const selectedVehicle =
    activeVehicles.find((v) => v.id === vehicleId) || activeVehicles[0];

  // Sync color & visual stage when switching vehicles
  useEffect(() => {
    if (!selectedVehicle) return;
    setSelectedColor(
      selectedVehicle.colors && selectedVehicle.colors.length > 0
        ? selectedVehicle.colors[0]
        : null,
    );
    setStageMode('flyer');
  }, [selectedVehicle]);

  const officialPlans = useMemo(
    () => (selectedVehicle ? getOfficialPlansForVehicle(selectedVehicle, state.planOverrides) : []),
    [selectedVehicle, state.planOverrides],
  );

  useEffect(() => {
    if (
      officialPlans.length > 0 &&
      !officialPlans.some((p) => p.planId === selectedPlanId)
    ) {
      setSelectedPlanId(officialPlans[0].planId);
    }
  }, [officialPlans, selectedPlanId]);

  const activePlan: OfficialPlanQuote | undefined =
    officialPlans.find((p) => p.planId === selectedPlanId) || officialPlans[0];

  // Smart comparison highlights across all plans of the current vehicle
  const planHighlights = useMemo(() => {
    if (officialPlans.length === 0) {
      return {
        lowestTotalId: null as JacPlanId | null,
        lowestUpfrontId: null as JacPlanId | null,
        lowestMonthlyId: null as JacPlanId | null,
        maxTotal: 0,
      };
    }
    const lowestTotal = [...officialPlans].sort((a, b) => a.totalUsd - b.totalUsd)[0];
    const lowestUpfront = [...officialPlans].sort((a, b) => a.upfrontUsd - b.upfrontUsd)[0];
    const withMonthly = officialPlans.filter(
      (p) => p.monthlyQuotaUsd !== null && p.planId !== 'travesia-3-pagos',
    );
    const lowestMonthly =
      withMonthly.length > 0
        ? [...withMonthly].sort(
            (a, b) => (a.monthlyQuotaUsd ?? Infinity) - (b.monthlyQuotaUsd ?? Infinity),
          )[0]
        : null;
    const maxTotal = Math.max(...officialPlans.map((p) => p.totalUsd));
    return {
      lowestTotalId: lowestTotal.planId,
      lowestUpfrontId: lowestUpfront.planId,
      lowestMonthlyId: lowestMonthly?.planId ?? null,
      maxTotal,
    };
  }, [officialPlans]);

  const tradeInUsd = Math.max(0, Number(tradeIn.replace(/[^\d.]/g, '')) || 0);

  // Custom calculation (for "Personalizar" tab)
  const customBasePrice =
    officialPlans.find((p) => p.planId === 'travesia')?.totalUsd ??
    officialPlans.find((p) => p.planId === 'compra-directa')?.totalUsd ??
    selectedVehicle?.price ??
    0;
  const customBaseInicial = Number((customBasePrice * (inicialPct / 100)).toFixed(2));
  const customEffectiveDown = Math.min(customBasePrice * 0.9, customBaseInicial + tradeInUsd);
  const customFinanced = Math.max(0, Number((customBasePrice - customEffectiveDown).toFixed(2)));
  const customPeriods = freq === 'quincenal' ? months * 2 : months;
  const customQuotaUsd =
    customPeriods > 0 ? Number((customFinanced / customPeriods).toFixed(2)) : 0;

  // Build technical spec blocks for the selected vehicle
  const techSections = useMemo(() => {
    if (!selectedVehicle) return [];
    const ds = selectedVehicle.detailedSpecs;
    return [
      {
        id: 'motor' as const,
        code: '01',
        title: 'Motor y Tren Motriz',
        icon: Cog,
        rows: ds?.motor ?? [
          ['Especificación', selectedVehicle.specs],
          ['Transmisión', selectedVehicle.transmission ?? 'Sincrónica'],
          ['Combustible', selectedVehicle.fuelType ?? 'Gasolina'],
        ],
      },
      {
        id: 'chasis' as const,
        code: '02',
        title: 'Chasis y Seguridad',
        icon: Wrench,
        rows: ds?.chasis ?? [['Configuración', 'Especificación original de fábrica JAC']],
      },
      {
        id: 'dimensiones' as const,
        code: '03',
        title: 'Dimensiones y Capacidad',
        icon: Ruler,
        rows: ds?.dimensiones ?? [['Categoría', selectedVehicle.brand]],
      },
      {
        id: 'equipamiento' as const,
        code: '04',
        title: 'Equipamiento Destacado',
        icon: Sparkles,
        rows: ds?.equipamiento ?? [['Dotación', 'Equipamiento oficial de fábrica JAC Motors']],
      },
    ];
  }, [selectedVehicle]);

  const buildQuotePlainText = (): string => {
    if (!selectedVehicle) return '';
    const specLines = techSections
      .map(
        (sec) =>
          `[${sec.title.toUpperCase()}]\n` +
          sec.rows.map(([k, v]) => `  - ${k}: ${v}`).join('\n'),
      )
      .join('\n');

    if (mode === 'official' && activePlan) {
      const stepsText = activePlan.steps
        .map(
          (st, idx) =>
            `  ${idx + 1}. ${st.label}: ${st.count > 1 ? `${st.count} × ` : ''}${formatUsdComma(st.unitAmountUsd)} (${st.timing})`,
        )
        .join('\n');
      return [
        `COTIZACIÓN + FICHA TÉCNICA INTERNA — JAC MOTORS VENEZUELA`,
        `================================================================`,
        `Unidad: ${selectedVehicle.name} (${selectedVehicle.brand} · ${selectedVehicle.year ?? 2027})`,
        selectedVehicle.brochureCode ? `Código: ${selectedVehicle.brochureCode}` : null,
        selectedColor ? `Color de referencia: ${selectedColor.name}` : null,
        `Plan: ${activePlan.meta.name}`,
        `Cronograma de Pago:`,
        stepsText,
        tradeInUsd > 0 ? `Retoma / Abono estimado: -${formatUsdComma(tradeInUsd)}` : null,
        `Total Referencial: ${formatUsdComma(Math.max(0, activePlan.totalUsd - tradeInUsd))} (${formatBsWithRate(Math.max(0, activePlan.totalUsd - tradeInUsd), bcvRate)} @ BCV ${bcvRate.toFixed(2)})`,
        `----------------------------------------------------------------`,
        `FICHA TÉCNICA:`,
        specLines,
        `================================================================`,
        `Nota: Montos referenciales sujetos a validación interna de inventario y gastos vigentes.`,
      ]
        .filter(Boolean)
        .join('\n');
    }

    return [
      `SIMULACIÓN PERSONALIZADA + FICHA TÉCNICA — JAC MOTORS VENEZUELA`,
      `================================================================`,
      `Unidad: ${selectedVehicle.name} (${selectedVehicle.brand})`,
      selectedColor ? `Color de referencia: ${selectedColor.name}` : null,
      `Precio Base Referencial: ${formatUsdComma(customBasePrice)}`,
      `Inicial (${inicialPct}%)${tradeInUsd > 0 ? ` + Retoma ${formatUsdComma(tradeInUsd)}` : ''}: ${formatUsdComma(customEffectiveDown)}`,
      `Saldo a Financiar: ${formatUsdComma(customFinanced)}`,
      `Cuota Estimada: ${customPeriods} cuotas ${freq === 'quincenal' ? 'quincenales' : 'mensuales'} de ${formatUsdComma(customQuotaUsd)} (${formatBsWithRate(customQuotaUsd, bcvRate)} @ BCV ${bcvRate.toFixed(2)})`,
      payrollMode ? `Modalidad: Referencia con descuento por nómina` : null,
      `----------------------------------------------------------------`,
      `FICHA TÉCNICA:`,
      specLines,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const whatsappUrl = useMemo(() => {
    if (!selectedVehicle) {
      return buildInternalWhatsAppUrl(undefined, state.siteConfig.whatsappNumber);
    }
    if (mode === 'official' && activePlan) {
      return buildInternalWhatsAppUrl(
        {
          marca: 'JAC Motors',
          model: selectedVehicle.name,
          category: selectedVehicle.brand,
          version: selectedVehicle.brochureCode || selectedVehicle.subtitle,
          color: selectedColor?.name,
          planSummary: activePlan.summaryText,
          extraNote: `Tasa BCV ref.: ${bcvRate.toFixed(2)} Bs/$${tradeInUsd > 0 ? ` · Retoma est.: ${formatUsdComma(tradeInUsd)}` : ''}`,
        },
        state.siteConfig.whatsappNumber,
      );
    }
    return buildInternalWhatsAppUrl(
      {
        marca: 'JAC Motors',
        model: selectedVehicle.name,
        category: selectedVehicle.brand,
        version: selectedVehicle.brochureCode || selectedVehicle.subtitle,
        color: selectedColor?.name,
        planSummary: `Simulación personalizada: Inicial ${inicialPct}% (${formatUsdComma(customEffectiveDown)}), ${customPeriods} cuotas ${freq === 'quincenal' ? 'quincenales' : 'mensuales'} de ${formatUsdComma(customQuotaUsd)}`,
        extraNote: `Tasa BCV ref.: ${bcvRate.toFixed(2)} Bs/$${payrollMode ? ' · Descuento por nómina' : ''}`,
      },
      state.siteConfig.whatsappNumber,
    );
  }, [
    selectedVehicle,
    selectedColor,
    mode,
    activePlan,
    bcvRate,
    tradeInUsd,
    inicialPct,
    customEffectiveDown,
    customPeriods,
    freq,
    customQuotaUsd,
    payrollMode,
    state.siteConfig.whatsappNumber,
  ]);

  const handleCopyQuote = async () => {
    const text = buildQuotePlainText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // fallback silently
    }
  };

  const handleDownloadQuote = () => {
    if (!selectedVehicle) return;
    const text = buildQuotePlainText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cotizacion_Ficha_${selectedVehicle.id}_${mode === 'official' && activePlan ? activePlan.planId : 'personalizado'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const familyBadgeClasses = (family: OfficialPlanQuote['meta']['family']) => {
    if (family === 'Plan 2027') {
      return 'bg-[#F7F2E7] text-[#7A5D28] border-[#C5A467]/50 dark:bg-[#C5A467]/20 dark:text-[#DFC48F]';
    }
    if (family === 'CrediJAC') {
      return 'bg-[#E6F4F8] text-[#1B4E63] border-[#2898BA]/35 dark:bg-[#2898BA]/20 dark:text-[#67d4f2]';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200';
  };

  const netTotalOfficial = activePlan ? Math.max(0, activePlan.totalUsd - tradeInUsd) : 0;
  const savingsVsMax =
    activePlan && planHighlights.maxTotal > activePlan.totalUsd
      ? Number((planHighlights.maxTotal - activePlan.totalUsd).toFixed(2))
      : 0;

  const hasPhotoAlt = Boolean(
    selectedVehicle?.heroImageUrl && selectedVehicle.heroImageUrl !== selectedVehicle.imageUrl,
  );
  const displayedImageSrc =
    stageMode === 'photo' && selectedVehicle?.heroImageUrl
      ? selectedVehicle.heroImageUrl
      : selectedVehicle?.imageUrl || '';

  return (
    <PortalLayout activeRoute="pricing" bgClass="jac-atmosphere-bg" maxWidthClass="max-w-7xl">
      {/* Executive Deep-Navy Simulator Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0B1623] via-[#12273D] to-[#1A4361] text-white border border-white/10 shadow-[0_22px_50px_-24px_rgba(11,22,35,0.65)] p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 dark-keep-light">
        <div className="flex flex-col gap-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <JacLogo variant="white" size="xs" />
            <span className="h-4 w-px bg-white/20" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C5A467]/20 border border-[#C5A467]/45 text-[#F7E8C8] text-[10.5px] font-extrabold uppercase tracking-wider">
              <Calendar className="w-3 h-3" />
              7 PLANES OFICIALES + FICHA TÉCNICA
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-tight text-white">
            Simulador Ejecutivo <span className="text-[#67d4f2]">JAC Motors Venezuela</span>
          </h1>
          <p className="text-xs sm:text-sm text-sky-100/80 leading-relaxed">
            Consulta características, ficha técnica completa y compara los{' '}
            <strong className="text-white">7 planes oficiales</strong> (Llévatelo de Una 2027,
            Facilito de JAC, Llévatelo Fiao, Compra Directa, Pago Fácil, Travesía y Travesía 3
            Pagos) en USD y Bs (BCV).
          </p>
        </div>

        {/* Right Controls: Live BCV Rate + Official/Custom Mode Switch */}
        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          <div className="rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/15 px-4 py-2.5 flex items-center gap-3">
            <div className="flex flex-col">
              <label
                htmlFor="bcv-rate-input"
                className="text-[10px] font-extrabold uppercase tracking-wider text-sky-200/80"
              >
                Tasa BCV (Bs/$)
              </label>
              <input
                id="bcv-rate-input"
                type="number"
                step="0.1"
                min="1"
                value={bcvRateInput}
                onChange={(e) => setBcvRateInput(e.target.value)}
                className="w-24 font-mono text-base font-extrabold text-[#67d4f2] bg-transparent focus:outline-none"
              />
            </div>
          </div>

          <div className="inline-flex rounded-2xl bg-white/[0.08] border border-white/15 p-1">
            <button
              type="button"
              onClick={() => setMode('official')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                mode === 'official'
                  ? 'bg-[#2898BA] text-white shadow-md'
                  : 'text-sky-100/75 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>7 Planes Oficiales</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                mode === 'custom'
                  ? 'bg-[#2898BA] text-white shadow-md'
                  : 'text-sky-100/75 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Personalizar</span>
            </button>
          </div>
        </div>
      </section>

      {/* Step 1: Executive Vehicle Selector + Showcase & Key Characteristics */}
      <section
        aria-label="Selección y ficha rápida del vehículo JAC"
        className="bg-white rounded-3xl border border-gray-200/80 shadow-md overflow-hidden flex flex-col"
      >
        {/* Top Selector Toolbar */}
        <div className="px-5 sm:px-7 py-4 bg-[#f8fafc] border-b border-gray-200/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#2898BA] text-white flex items-center justify-center font-extrabold text-xs shadow-xs">
              1
            </span>
            <h2 className="text-sm sm:text-base font-extrabold text-[#11181C]">
              Unidad JAC Seleccionada
            </h2>
            <div className="flex flex-wrap items-center gap-1.5 ml-0 sm:ml-2">
              {CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2898BA] text-white shadow-xs'
                        : 'bg-white border border-gray-200 text-gray-600 hover:border-[#2898BA]/60'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:w-96">
            <select
              aria-label="Seleccionar modelo JAC Motors"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full rounded-xl border border-gray-300/90 bg-white px-3.5 py-2.5 text-sm font-extrabold text-[#11181C] shadow-2xs focus:outline-none focus:border-[#2898BA] focus:ring-2 focus:ring-[#2898BA]/15 cursor-pointer"
            >
              {filteredVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.brand})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 2-Column Executive Vehicle Showcase */}
        {selectedVehicle && (
          <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left: Visual Stage (Flyer / Photo Toggle + Zoom) */}
            <div className="lg:col-span-5 flex flex-col gap-2.5">
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-[#08121d] to-[#11253a] h-72 sm:h-80 flex items-center justify-center p-2.5 shadow-inner">
                {/* Top-Left Segment Badge */}
                <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-[#0B1623]/85 backdrop-blur-md border border-[#5CC4E0]/40 text-[#67d4f2] text-[10px] font-extrabold uppercase tracking-wider dark-keep-light">
                  {selectedVehicle.llevateloPlan?.segment ?? 'JAC Motors'} ·{' '}
                  {selectedVehicle.year ?? 2027}
                </span>

                {/* Top-Right Zoom Flyer Button */}
                {selectedVehicle.llevateloPlan && stageMode === 'flyer' && (
                  <button
                    type="button"
                    onClick={() => setFlyerLightboxOpen(true)}
                    className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-black/60 hover:bg-black/80 text-white text-[11px] font-bold backdrop-blur-md border border-white/20 transition-colors cursor-pointer dark-keep-light"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Ampliar</span>
                  </button>
                )}

                <VehicleImage
                  src={displayedImageSrc}
                  alt={selectedVehicle.name}
                  modelName={selectedVehicle.name}
                  className={
                    stageMode === 'photo'
                      ? 'w-full h-full object-cover rounded-xl'
                      : 'max-h-full max-w-full object-contain rounded-xl shadow-lg'
                  }
                />
              </div>

              {/* Stage Switcher + Download Flyer */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                {hasPhotoAlt ? (
                  <div className="inline-flex items-center rounded-xl bg-gray-100 p-1">
                    <button
                      type="button"
                      onClick={() => setStageMode('flyer')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        stageMode === 'flyer'
                          ? 'bg-white text-[#2898BA] shadow-xs'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Flyer 2027</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageMode('photo')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        stageMode === 'photo'
                          ? 'bg-white text-[#2898BA] shadow-xs'
                          : 'text-gray-500 hover:text-gray-800'
                      }`}
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>Vista Vehículo</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-[11px] font-semibold text-gray-400">
                    Flyer oficial JAC Motors 2027
                  </span>
                )}

                {selectedVehicle.llevateloPlan && (
                  <a
                    href={selectedVehicle.llevateloPlan.flyerImageUrl}
                    download={`${selectedVehicle.id}-llevatelo-2027.jpg`}
                    className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#2898BA] hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descargar Flyer JPG</span>
                  </a>
                )}
              </div>
            </div>

            {/* Right: Key Specs, Characteristics, Colors & Highlights */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#2898BA]">
                      <Car className="w-3.5 h-3.5" />
                      JAC Motors · {selectedVehicle.brand}
                    </span>
                    {selectedVehicle.brochureCode && (
                      <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                        {selectedVehicle.brochureCode}
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-[#11181C] tracking-tight mt-0.5">
                    {selectedVehicle.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    {selectedVehicle.subtitle}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {selectedVehicle.availability ?? 'Entrega Inmediata'}
                </span>
              </div>

              {/* 4 Key Technical Attributes Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-2xl bg-[#f4f7fa] border border-gray-200/70 p-3 flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                    <Gauge className="w-3 h-3 text-[#2898BA]" />
                    Potencia
                  </span>
                  <span className="text-sm font-extrabold text-[#11181C] tabular-nums">
                    {selectedVehicle.powerHp ? `${selectedVehicle.powerHp} HP` : 'Brochure'}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#f4f7fa] border border-gray-200/70 p-3 flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                    <Settings2 className="w-3 h-3 text-[#2898BA]" />
                    Transmisión
                  </span>
                  <span className="text-sm font-extrabold text-[#11181C]">
                    {selectedVehicle.transmission ?? 'Sincrónica'}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#f4f7fa] border border-gray-200/70 p-3 flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                    <Fuel className="w-3 h-3 text-[#2898BA]" />
                    Combustible
                  </span>
                  <span className="text-sm font-extrabold text-[#11181C]">
                    {selectedVehicle.fuelType ?? 'Gasolina'}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#f4f7fa] border border-gray-200/70 p-3 flex flex-col gap-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                    <ShieldCheck className="w-3 h-3 text-[#2898BA]" />
                    Garantía
                  </span>
                  <span className="text-xs sm:text-sm font-extrabold text-[#2F4E6E] truncate">
                    {selectedVehicle.warranty ?? '5 años / 150.000 km'}
                  </span>
                </div>
              </div>

              {/* Description + Highlights */}
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                {selectedVehicle.specs}
              </p>

              {selectedVehicle.highlights && selectedVehicle.highlights.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedVehicle.highlights.map((h) => (
                    <span
                      key={h}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F4F8] border border-[#2898BA]/20 text-[#1B4E63] text-xs font-bold"
                    >
                      <Check className="w-3.5 h-3.5 text-[#2898BA]" />
                      <span>{h}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Color Swatches Selector */}
              {selectedVehicle.colors && selectedVehicle.colors.length > 0 && (
                <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                      Color de referencia:
                    </span>
                    <div className="flex items-center gap-2">
                      {selectedVehicle.colors.map((c) => {
                        const isPicked = selectedColor?.name === c.name;
                        return (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() => setSelectedColor(c)}
                            title={c.name}
                            aria-label={`Seleccionar color ${c.name}`}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                              isPicked
                                ? 'ring-2 ring-offset-2 ring-[#2898BA] scale-105'
                                : 'border border-gray-300 hover:scale-105'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          >
                            {isPicked && (
                              <Check
                                className={`w-3.5 h-3.5 dark-keep-light ${
                                  c.darkCheck ? 'text-[#11181C]' : 'text-white'
                                }`}
                                strokeWidth={3}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {selectedColor && (
                    <span className="text-xs font-extrabold uppercase tracking-wide text-[#2F4E6E]">
                      {selectedColor.name}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {mode === 'official' ? (
        <>
          {/* Step 2: Interactive Cards for ALL 7 Official Plans */}
          <section aria-label="Planes oficiales disponibles" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-[#2898BA] text-white flex items-center justify-center font-extrabold text-xs shadow-xs">
                  2
                </span>
                <h2 className="text-sm sm:text-base font-extrabold text-[#11181C]">
                  Elige el plan oficial JAC ({officialPlans.length} disponibles)
                </h2>
              </div>
              <span className="text-xs text-gray-500">
                Selecciona cualquier tarjeta para actualizar el cronograma y la cotización
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {officialPlans.map((plan) => {
                const isSelected = activePlan?.planId === plan.planId;
                const isLowestTotal =
                  officialPlans.length > 1 && planHighlights.lowestTotalId === plan.planId;
                const isLowestUpfront =
                  officialPlans.length > 1 && planHighlights.lowestUpfrontId === plan.planId;
                const isLowestMonthly =
                  officialPlans.length > 1 && planHighlights.lowestMonthlyId === plan.planId;

                return (
                  <button
                    key={plan.planId}
                    type="button"
                    onClick={() => setSelectedPlanId(plan.planId)}
                    className={`text-left rounded-2xl p-4 border-2 transition-all flex flex-col justify-between gap-3 cursor-pointer relative ${
                      isSelected
                        ? 'bg-[#0B1623] dark:bg-[#11314F] border-[#2898BA] dark:border-[#67D4F2] text-white shadow-lg ring-2 ring-[#2898BA]/30 dark-keep-light'
                        : 'bg-white border-gray-200/80 hover:border-[#2898BA]/60 text-[#11181C] shadow-2xs hover:shadow-md'
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-1.5 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[9.5px] font-extrabold uppercase tracking-wider ${
                            isSelected
                              ? 'bg-[#2898BA]/30 border-[#5CC4E0]/55 text-[#67d4f2]'
                              : familyBadgeClasses(plan.meta.family)
                          }`}
                        >
                          {plan.meta.family}
                        </span>
                        {isLowestTotal && (
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                              isSelected
                                ? 'bg-emerald-400/20 text-emerald-300'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            <TrendingDown className="w-2.5 h-2.5" />
                            Menor Total
                          </span>
                        )}
                        {!isLowestTotal && isLowestUpfront && (
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                              isSelected
                                ? 'bg-amber-400/20 text-amber-200'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            <Award className="w-2.5 h-2.5" />
                            Menor Firma
                          </span>
                        )}
                        {!isLowestTotal && !isLowestUpfront && isLowestMonthly && (
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9.5px] font-extrabold ${
                              isSelected
                                ? 'bg-sky-400/20 text-sky-200'
                                : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            Menor Cuota
                          </span>
                        )}
                      </div>

                      <div>
                        <h3
                          className={`text-sm font-extrabold leading-snug ${
                            isSelected ? 'text-white' : 'text-[#11181C]'
                          }`}
                        >
                          {plan.meta.shortName}
                        </h3>
                        <p
                          className={`text-[11px] mt-0.5 ${
                            isSelected ? 'text-sky-100/70' : 'text-gray-500'
                          }`}
                        >
                          {plan.meta.badge}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`pt-2.5 border-t flex flex-col gap-1 ${
                        isSelected ? 'border-white/15' : 'border-gray-100'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase ${
                            isSelected ? 'text-sky-200/75' : 'text-gray-400'
                          }`}
                        >
                          Firma
                        </span>
                        <span
                          className={`font-mono text-sm font-extrabold tabular-nums ${
                            isSelected ? 'text-[#67d4f2]' : 'text-[#2898BA]'
                          }`}
                        >
                          {formatUsdComma(plan.upfrontUsd)}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase ${
                            isSelected ? 'text-sky-200/75' : 'text-gray-400'
                          }`}
                        >
                          Total ref.
                        </span>
                        <span
                          className={`font-mono text-xs font-bold tabular-nums ${
                            isSelected ? 'text-white' : 'text-[#11181C]'
                          }`}
                        >
                          {formatUsdComma(plan.totalUsd)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: Detailed Cronograma de Pago + Executive Summary & Actions */}
          {activePlan && selectedVehicle && (
            <section
              aria-label="Cronograma detallado del plan seleccionado"
              className="bg-white rounded-3xl border border-gray-200/80 shadow-md overflow-hidden grid grid-cols-1 lg:grid-cols-12"
            >
              {/* Left: Step-by-Step Timeline */}
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col gap-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wider ${familyBadgeClasses(activePlan.meta.family)}`}
                    >
                      {activePlan.meta.family} · {activePlan.meta.sourcePdf}
                    </span>
                    <h2 className="text-xl font-extrabold text-[#11181C] mt-1.5">
                      Cronograma de Pago · {activePlan.meta.name}
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">{activePlan.meta.tagline}</p>
                  </div>
                </div>

                {/* Steps List */}
                <ol className="flex flex-col gap-3">
                  {activePlan.steps.map((step, idx) => (
                    <li
                      key={step.label}
                      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        step.highlight
                          ? 'bg-[#2898BA]/[0.06] border-[#2898BA]/25'
                          : 'bg-[#f9fafb] border-gray-200/70'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            step.highlight
                              ? 'bg-[#2898BA] text-white'
                              : 'bg-[#1E3E5C] text-white'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-sm font-extrabold text-[#11181C] leading-snug">
                            {step.label}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">{step.timing}</p>
                        </div>
                      </div>

                      <div className="sm:text-right pl-10 sm:pl-0 shrink-0">
                        <p className="font-mono text-base font-extrabold text-[#11181C] tabular-nums">
                          {step.count > 1 ? `${step.count} × ` : ''}
                          {formatUsdComma(step.unitAmountUsd)}
                        </p>
                        <p className="font-mono text-[11px] font-semibold text-[#2898BA] tabular-nums">
                          {step.count > 1
                            ? `Subtotal: ${formatUsdComma(step.subtotalUsd)}`
                            : formatBsWithRate(step.unitAmountUsd, bcvRate)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {/* Optional Trade-In Adjustment */}
                <div className="rounded-xl bg-[#f4f7fa] border border-gray-200/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label
                      htmlFor="official-tradein"
                      className="text-xs font-extrabold text-[#11181C] block"
                    >
                      Retoma / Abono adicional referencial (Opcional, USD)
                    </label>
                    <span className="text-[11px] text-gray-500">
                      Descuenta un abono estimado del total referencial para la cotización
                    </span>
                  </div>
                  <input
                    id="official-tradein"
                    type="number"
                    min={0}
                    step={250}
                    value={tradeIn}
                    onChange={(e) => setTradeIn(e.target.value)}
                    placeholder="Ej. 2000"
                    className="w-full sm:w-32 rounded-xl border border-gray-200 bg-white px-3 py-2 font-mono text-xs font-bold text-[#11181C]"
                  />
                </div>

                <p className="flex items-start gap-2 text-[11px] text-gray-400 leading-relaxed">
                  <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{JAC_LEGAL_DISCLAIMER}</span>
                </p>
              </div>

              {/* Right: Executive Dark Navy Summary + Actions */}
              <div className="lg:col-span-5 jac-spotlight-dark text-white p-6 sm:p-8 flex flex-col justify-between gap-6 dark-keep-light">
                <div className="flex flex-col gap-4">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#67d4f2] block">
                      RESUMEN DE COTIZACIÓN · {activePlan.meta.shortName.toUpperCase()}
                    </span>
                    <h3 className="text-xl font-extrabold text-white mt-0.5">
                      {selectedVehicle.name}
                    </h3>
                    <p className="text-xs text-sky-100/75 mt-0.5">
                      {selectedVehicle.brand}
                      {selectedColor ? ` · ${selectedColor.name}` : ''} ·{' '}
                      {activePlan.meta.deliveryNote}
                    </p>
                  </div>

                  {/* Highlighted Key Figures */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-white/[0.08] border border-white/12 p-3.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200/80 block">
                        A la firma / Entrada
                      </span>
                      <p className="font-mono text-xl font-extrabold text-[#67d4f2] tabular-nums mt-1">
                        {formatUsdComma(activePlan.upfrontUsd)}
                      </p>
                      <p className="font-mono text-[10px] text-sky-100/70 tabular-nums mt-0.5">
                        {formatBsWithRate(activePlan.upfrontUsd, bcvRate)}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/[0.08] border border-white/12 p-3.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-200/80 block">
                        {activePlan.monthlyQuotaUsd ? 'Cuota principal' : 'Cuota entrega'}
                      </span>
                      <p className="font-mono text-xl font-extrabold text-white tabular-nums mt-1">
                        {formatUsdComma(activePlan.monthlyQuotaUsd ?? activePlan.preDeliveryUsd)}
                      </p>
                      <p className="font-mono text-[10px] text-sky-100/70 tabular-nums mt-0.5">
                        {activePlan.monthlyQuotaUsd
                          ? formatBsWithRate(activePlan.monthlyQuotaUsd, bcvRate)
                          : 'Previo a entrega'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 text-xs border-y border-white/12 py-3.5">
                    <div className="flex justify-between text-sky-100/80">
                      <span>Modalidad</span>
                      <span className="font-bold text-white text-right">
                        {activePlan.monthlyQuotaLabel}
                      </span>
                    </div>
                    {activePlan.preDeliveryUsd > 0 && (
                      <div className="flex justify-between text-sky-100/80">
                        <span>Pago previo a entrega / Especial</span>
                        <span className="font-mono font-bold text-[#DFC48F] tabular-nums">
                          {formatUsdComma(activePlan.preDeliveryUsd)}
                        </span>
                      </div>
                    )}
                    {tradeInUsd > 0 && (
                      <div className="flex justify-between text-emerald-300">
                        <span>Retoma / Abono estimado</span>
                        <span className="font-mono font-bold tabular-nums">
                          −{formatUsdComma(tradeInUsd)}
                        </span>
                      </div>
                    )}
                    {savingsVsMax > 0 && (
                      <div className="flex justify-between text-emerald-300">
                        <span>Ahorro vs. plan de mayor plazo</span>
                        <span className="font-mono font-bold tabular-nums">
                          {formatUsdComma(savingsVsMax)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200/80 block">
                      Total referencial del plan
                    </span>
                    <p className="text-3xl sm:text-4xl font-extrabold text-white tabular-nums mt-1">
                      {formatUsdComma(netTotalOfficial)}
                    </p>
                    <p className="font-mono text-xs text-[#67d4f2] mt-1 tabular-nums">
                      {formatBsWithRate(netTotalOfficial, bcvRate)} (BCV {bcvRate.toFixed(2)})
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col gap-2.5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-[#25d366] hover:bg-[#1ebe5b] text-white text-sm font-extrabold shadow-lg transition-all active:scale-95"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Enviar Cotización por WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setTestDriveOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#C5A467]/20 hover:bg-[#C5A467]/35 border border-[#C5A467]/50 text-[#F7E8C8] text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Agendar Test Drive / Visita Ejecutiva</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleCopyQuote}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span>¡Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar Ficha + Plan</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadQuote}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar .TXT</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}
        </>
      ) : (
        /* Mode B: Custom Ad-Hoc Simulator */
        <section
          aria-label="Simulador personalizado libre"
          className="bg-white rounded-3xl border border-gray-200/80 shadow-md overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#2898BA]/12 text-[#2898BA] flex items-center justify-center">
                <Calculator className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#11181C]">
                  Simulador Personalizado Libre
                </h2>
                <p className="text-xs text-gray-500">
                  Ajusta porcentaje de inicial, plazo, frecuencia y retoma sobre el precio base de
                  referencia ({formatUsdComma(customBasePrice)}).
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-gray-700">Inicial ({inicialPct}%)</span>
                <span className="font-mono font-extrabold text-[#2898BA]">
                  {formatUsdComma(customBaseInicial)}
                </span>
              </div>
              <input
                type="range"
                min={15}
                max={70}
                step={5}
                value={inicialPct}
                onChange={(e) => setInicialPct(Number(e.target.value))}
                className="w-full accent-[#2898BA] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-semibold text-gray-400">
                <span>15%</span>
                <span>30%</span>
                <span>50%</span>
                <span>70%</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-gray-700">Plazo</span>
                <select
                  value={months}
                  onChange={(e) => setMonths(Number(e.target.value))}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-[#11181C]"
                >
                  <option value={6}>6 Meses</option>
                  <option value={12}>12 Meses</option>
                  <option value={15}>15 Meses</option>
                  <option value={20}>20 Meses</option>
                  <option value={24}>24 Meses</option>
                  <option value={30}>30 Meses</option>
                  <option value={36}>36 Meses</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-gray-700">Frecuencia</span>
                <select
                  value={freq}
                  onChange={(e) => setFreq(e.target.value as PaymentFrequency)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-[#11181C]"
                >
                  <option value="mensual">Mensual</option>
                  <option value="quincenal">Quincenal</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-gray-700">Retoma / Abono (USD)</span>
                <input
                  type="number"
                  min={0}
                  step={250}
                  value={tradeIn}
                  onChange={(e) => setTradeIn(e.target.value)}
                  placeholder="Ej. 2000"
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 font-mono text-xs font-bold text-[#11181C]"
                />
              </label>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl bg-[#F7F2E7]/85 dark:bg-[#C5A467]/12 border border-[#C5A467]/40 px-4 py-3 cursor-pointer">
              <div>
                <span className="text-xs font-extrabold text-[#11181C] block">
                  Incluir referencia de Descuento por Nómina / Convenio Interno
                </span>
                <span className="text-[11px] text-gray-600">
                  Se incluirá esta nota al enviar la simulación por WhatsApp
                </span>
              </div>
              <input
                type="checkbox"
                checked={payrollMode}
                onChange={(e) => {
                  setPayrollMode(e.target.checked);
                  if (e.target.checked) setFreq('quincenal');
                }}
                className="w-4 h-4 accent-[#2898BA] cursor-pointer"
              />
            </label>
          </div>

          <div className="lg:col-span-5 jac-spotlight-dark text-white p-6 sm:p-8 flex flex-col justify-between gap-6 dark-keep-light">
            <div className="flex flex-col gap-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#67d4f2] block">
                  ESCENARIO PERSONALIZADO · JAC MOTORS
                </span>
                <h3 className="text-xl font-extrabold text-white mt-0.5">
                  {selectedVehicle?.name}
                </h3>
              </div>

              <div className="flex flex-col gap-2 text-xs border-y border-white/12 py-3.5">
                <div className="flex justify-between text-sky-100/80">
                  <span>Valor Base Referencial</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {formatUsdComma(customBasePrice)}
                  </span>
                </div>
                <div className="flex justify-between text-sky-100/80">
                  <span>Inicial ({inicialPct}%) + Retoma</span>
                  <span className="font-mono font-bold text-[#67d4f2] tabular-nums">
                    {formatUsdComma(customEffectiveDown)}
                  </span>
                </div>
                <div className="flex justify-between text-sky-100/80">
                  <span>Saldo a Financiar</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatUsdComma(customFinanced)}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200/80 block">
                  {customPeriods} cuotas {freq === 'quincenal' ? 'quincenales' : 'mensuales'}{' '}
                  estimadas
                </span>
                <p className="text-3xl sm:text-4xl font-extrabold text-white tabular-nums mt-1">
                  {formatUsdComma(customQuotaUsd)}
                </p>
                <p className="font-mono text-xs text-[#67d4f2] mt-1 tabular-nums">
                  {formatBsWithRate(customQuotaUsd, bcvRate)} (BCV {bcvRate.toFixed(2)})
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-[#25d366] hover:bg-[#1ebe5b] text-white text-sm font-extrabold shadow-lg transition-all active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar Simulación por WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handleCopyQuote}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copied ? '¡Resumen copiado!' : 'Copiar Ficha + Simulación'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Full Technical Sheet & Characteristics Section inside Simulator */}
      {selectedVehicle && (
        <section
          aria-label={`Ficha técnica de ${selectedVehicle.name}`}
          className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-5 sm:p-7 flex flex-col gap-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#163452] text-[#67d4f2] flex items-center justify-center shrink-0 shadow-xs">
                <FileText className="w-5 h-5" />
              </span>
              <div>
                <span className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-[#2898BA] block">
                  ESPECIFICACIONES Y CARACTERÍSTICAS OFICIALES
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#11181C]">
                  Ficha Técnica · {selectedVehicle.name}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="tablist">
              {TECH_TABS.map((t) => {
                const Icon = t.icon;
                const active = techTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTechTab(t.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#2898BA] text-white shadow-xs'
                        : 'bg-[#f4f7fa] text-gray-600 hover:text-[#11181C] hover:bg-gray-200/70'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {techTab === 'all' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {techSections.map((sec) => {
                const Icon = sec.icon;
                return (
                  <div
                    key={sec.id}
                    className="rounded-2xl border border-gray-200/75 bg-[#f9fafb] p-4 sm:p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200/70">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-[#2898BA]/12 text-[#2898BA] flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </span>
                        <h3 className="text-sm font-extrabold text-[#11181C]">{sec.title}</h3>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-gray-400">
                        {sec.code}
                      </span>
                    </div>

                    <dl className="divide-y divide-gray-200/60">
                      {sec.rows.map(([label, value]) => (
                        <div
                          key={label}
                          className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4 text-xs sm:text-[13px]"
                        >
                          <dt className="text-gray-500 font-medium">{label}</dt>
                          <dd className="text-[#11181C] font-bold text-right max-w-[60%]">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                );
              })}
            </div>
          ) : (
            (() => {
              const activeSec = techSections.find((s) => s.id === techTab);
              if (!activeSec) return null;
              return (
                <div className="rounded-2xl border border-gray-200/75 bg-[#f9fafb] p-5">
                  <dl className="divide-y divide-gray-200/70">
                    {activeSec.rows.map(([label, value]) => (
                      <div
                        key={label}
                        className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 text-sm"
                      >
                        <dt className="text-gray-500 font-medium">{label}</dt>
                        <dd className="text-[#11181C] font-bold text-right max-w-[62%]">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            })()
          )}
        </section>
      )}

      {/* Side-by-Side Comparison Matrix of ALL 7 Plans */}
      {mode === 'official' && officialPlans.length > 1 && selectedVehicle && (
        <section
          aria-label="Tabla comparativa de todos los planes oficiales"
          className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-5 sm:p-7 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#11181C]">
                Tabla Comparativa de los {officialPlans.length} Planes · {selectedVehicle.name}
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                Haz clic en cualquier fila para cargar su cronograma detallado arriba.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#2898BA]/10 text-[#2898BA] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              {officialPlans.length} planes oficiales
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-gray-200 text-[10.5px] font-extrabold uppercase tracking-wider text-gray-400">
                  <th className="py-3 pr-3">Plan Oficial</th>
                  <th className="py-3 px-3 text-right">A la Firma</th>
                  <th className="py-3 px-3">Cuotas</th>
                  <th className="py-3 px-3 text-right">Previo Entrega</th>
                  <th className="py-3 px-3 text-right">Total USD</th>
                  <th className="py-3 pl-3 text-right">Total Bs (BCV)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs sm:text-sm">
                {officialPlans.map((plan) => {
                  const isCurrent = activePlan?.planId === plan.planId;
                  return (
                    <tr
                      key={plan.planId}
                      onClick={() => setSelectedPlanId(plan.planId)}
                      className={`transition-colors cursor-pointer ${
                        isCurrent ? 'bg-[#2898BA]/[0.09] font-semibold' : 'hover:bg-gray-50/90'
                      }`}
                    >
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isCurrent ? 'bg-[#2898BA]' : 'bg-gray-300'
                            }`}
                          />
                          <div>
                            <p className="font-extrabold text-[#11181C]">{plan.meta.shortName}</p>
                            <span className="text-[10.5px] text-gray-500">{plan.meta.family}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-extrabold text-[#2898BA] tabular-nums">
                        {formatUsdComma(plan.upfrontUsd)}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-gray-700 font-semibold">
                        {plan.monthlyQuotaLabel}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-gray-700 tabular-nums">
                        {plan.preDeliveryUsd > 0 ? formatUsdComma(plan.preDeliveryUsd) : '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-extrabold text-[#11181C] tabular-nums">
                        {formatUsdComma(plan.totalUsd)}
                      </td>
                      <td className="py-3.5 pl-3 text-right font-mono text-xs text-gray-500 tabular-nums">
                        {formatBsWithRate(plan.totalUsd, bcvRate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Bottom Navigation Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => navigate('how-it-works')}
          className="inline-flex items-center gap-2 text-sm font-bold text-[#2898BA] hover:underline cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span>Ver guía operativa y recaudos internos</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('shop')}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
        >
          <span>Volver al Catálogo JAC Motors</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>

      {/* Interactive Floating Executive Concierge */}
      {state.siteConfig.floatingWhatsappEnabled && (
        <ExecutiveConciergeWidget
          whatsappNumber={state.siteConfig.whatsappNumber}
          onOpenFinder={() => navigate('shop')}
          onOpenSimulator={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          onOpenTestDrive={() => setTestDriveOpen(true)}
        />
      )}

      {/* Executive Test Drive / Private Showing Modal */}
      {testDriveOpen && (
        <TestDriveModal
          initialVehicle={selectedVehicle}
          onClose={() => setTestDriveOpen(false)}
        />
      )}

      {/* Flyer Zoom Lightbox Modal */}
      {flyerLightboxOpen && selectedVehicle?.llevateloPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Flyer ${selectedVehicle.name}`}
          onClick={() => setFlyerLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-[#0b1623]/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-[#0d1926] rounded-3xl border border-white/15 overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="px-4 py-3 flex items-center justify-between gap-2 border-b border-white/10 text-white">
              <div className="min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#67d4f2] block">
                  {selectedVehicle.llevateloPlan.planName} ·{' '}
                  {selectedVehicle.llevateloPlan.segment}
                </span>
                <h3 className="text-sm font-extrabold truncate">{selectedVehicle.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setFlyerLightboxOpen(false)}
                aria-label="Cerrar flyer"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-[#08121d] flex items-center justify-center max-h-[72vh] overflow-auto">
              <img
                src={selectedVehicle.llevateloPlan.flyerImageUrl}
                alt={`Flyer oficial ${selectedVehicle.name}`}
                className="max-h-[68vh] w-auto object-contain rounded-xl"
              />
            </div>
            <div className="px-4 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <a
                href={selectedVehicle.llevateloPlan.flyerImageUrl}
                download={`${selectedVehicle.id}-llevatelo-2027.jpg`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Flyer JPG</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white text-xs font-extrabold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Enviar Cotización WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
