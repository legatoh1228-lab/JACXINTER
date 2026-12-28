import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calculator,
  Car,
  ChevronDown,
  Compass,
  MessageCircle,
  Sparkles,
  Truck,
  Users,
} from 'lucide-react';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';
import { formatBs, formatUsdComma } from '../data/initialData';
import { Vehicle } from '../types';
import { VehicleImage } from './VehicleImage';

interface ExecutiveVehicleFinderProps {
  vehicles: Vehicle[];
  currency: 'USD' | 'BS';
  whatsappNumber: string;
  onSelectVehicle: (vehicle: Vehicle) => void;
  onSimulateVehicle: (vehicle: Vehicle) => void;
  onScheduleTestDrive: (vehicle: Vehicle) => void;
}

type UseProfile = 'city' | 'family' | 'work4x4' | 'cargo';
type BudgetTier = 'any' | 'under-3800' | 'mid-3800-5000' | 'over-5000';
type TransPref = 'any' | 'Automática' | 'Sincrónica';

const USE_PROFILES: {
  id: UseProfile;
  label: string;
  subtitle: string;
  icon: typeof Car;
}[] = [
  { id: 'city', label: 'Ciudad & Ejecutivo', subtitle: 'SUVs ágiles y Sedán', icon: Briefcase },
  { id: 'family', label: 'Familia & Confort', subtitle: 'Amplio · hasta 7 puestos', icon: Users },
  { id: 'work4x4', label: 'Pick-Up & 4×4', subtitle: 'Campo, obra y aventura', icon: Compass },
  { id: 'cargo', label: 'Carga & Flota', subtitle: 'Camiones 1.6T a 6T', icon: Truck },
];

const BUDGET_TIERS: { id: BudgetTier; label: string }[] = [
  { id: 'any', label: 'Cualquier entrada' },
  { id: 'under-3800', label: 'Hasta $3.800' },
  { id: 'mid-3800-5000', label: '$3.800 – $5.000' },
  { id: 'over-5000', label: 'Más de $5.000' },
];

export function ExecutiveVehicleFinder({
  vehicles,
  currency,
  whatsappNumber,
  onSelectVehicle,
  onSimulateVehicle,
  onScheduleTestDrive,
}: ExecutiveVehicleFinderProps) {
  const [expanded, setExpanded] = useState(true);
  const [useProfile, setUseProfile] = useState<UseProfile>('city');
  const [budget, setBudget] = useState<BudgetTier>('any');
  const [transPref, setTransPref] = useState<TransPref>('any');

  const recommendations = useMemo(() => {
    const scored = vehicles.map((v) => {
      let score = 0;
      const entry = v.llevateloPlan?.pagoInicial ?? v.inicial ?? v.price * 0.3;

      // Profile scoring
      if (useProfile === 'city') {
        if (v.brand === 'Sedanes') score += 50;
        if (v.id.includes('arena') || v.id.includes('nevado')) score += 45;
        if (v.brand === 'SUVs') score += 20;
      } else if (useProfile === 'family') {
        if (v.id.includes('savanna') || v.id.includes('tepuy')) score += 55;
        if (v.id.includes('nevado')) score += 40;
        if (v.brand === 'SUVs' || v.brand === 'Sedanes') score += 18;
      } else if (useProfile === 'work4x4') {
        if (v.brand === 'Pick-Ups') score += 55;
        if (v.id.includes('t9') || v.id.includes('t8')) score += 15;
      } else if (useProfile === 'cargo') {
        if (v.brand === 'Camiones') score += 60;
        if (v.brand === 'Pick-Ups') score += 15;
      }

      // Budget scoring
      if (budget === 'under-3800') {
        score += entry <= 3800 ? 30 : Math.max(0, 15 - (entry - 3800) / 300);
      } else if (budget === 'mid-3800-5000') {
        score += entry >= 3800 && entry <= 5000 ? 30 : 8;
      } else if (budget === 'over-5000') {
        score += entry > 5000 ? 30 : 10;
      } else {
        score += 10;
      }

      // Transmission scoring
      if (transPref !== 'any') {
        score += v.transmission === transPref ? 25 : -10;
      }

      return { vehicle: v, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item, idx) => ({
        ...item,
        badge: idx === 0 ? 'Mejor Coincidencia' : idx === 1 ? 'Alternativa Pro' : 'Opción Sugerida',
      }));
  }, [vehicles, useProfile, budget, transPref]);

  const formatMoney = (usd: number) =>
    currency === 'BS' ? formatBs(usd) : formatUsdComma(usd);

  return (
    <section
      id="executive-vehicle-finder"
      aria-label="Asistente interactivo para elegir tu JAC ideal"
      className="rounded-3xl bg-white border border-gray-200/80 shadow-[0_20px_48px_-24px_rgba(11,22,35,0.22)] overflow-hidden transition-all"
    >
      {/* Executive Header Strip */}
      <div className="bg-gradient-to-r from-[#0A1628] via-[#122943] to-[#1A4260] px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 text-white dark-keep-light">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C5A467]/30 to-[#2898BA]/30 border border-[#C5A467]/50 text-[#F7E8C8] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#DFC48F] block">
              CONCIERGE INTERACTIVO JAC
            </span>
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              Encuentra el JAC ideal para tu perfil en 3 clics
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition-colors cursor-pointer"
        >
          <span>{expanded ? 'Ocultar asistente' : 'Abrir asistente'}</span>
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {expanded && (
        <div className="p-5 sm:p-7 flex flex-col gap-6 jac-fade-up">
          {/* Interactive Preference Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Step 1: Usage Profile */}
            <div className="lg:col-span-6 flex flex-col gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                1. ¿Cuál será el uso principal?
              </span>
              <div className="grid grid-cols-2 gap-2">
                {USE_PROFILES.map((item) => {
                  const Icon = item.icon;
                  const active = useProfile === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setUseProfile(item.id)}
                      className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                        active
                          ? 'bg-[#2898BA]/12 border-[#2898BA] shadow-xs dark:bg-[#143757] dark:border-[#67D4F2]'
                          : 'bg-[#f8fafc] border-gray-200/80 hover:border-[#2898BA]/50'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#2898BA] text-white shadow-xs'
                            : 'bg-white border border-gray-200 text-[#2898BA]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#11181C] leading-tight truncate">
                          {item.label}
                        </p>
                        <p className="text-[10.5px] text-gray-500 mt-0.5 truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Budget */}
            <div className="lg:col-span-3 flex flex-col gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                2. Entrada referencial
              </span>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
                {BUDGET_TIERS.map((tier) => {
                  const active = budget === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setBudget(tier.id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#2898BA] border-[#2898BA] text-white shadow-xs'
                          : 'bg-[#f8fafc] border-gray-200/80 text-gray-600 hover:border-[#2898BA]/50'
                      }`}
                    >
                      {tier.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Transmission */}
            <div className="lg:col-span-3 flex flex-col gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                3. Transmisión preferida
              </span>
              <div className="flex flex-col gap-1.5">
                {(['any', 'Automática', 'Sincrónica'] as const).map((tr) => {
                  const active = transPref === tr;
                  return (
                    <button
                      key={tr}
                      type="button"
                      onClick={() => setTransPref(tr)}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#163452] border-[#5CC4E0] text-white shadow-xs dark:bg-[#194066]'
                          : 'bg-[#f8fafc] border-gray-200/80 text-gray-600 hover:border-[#2898BA]/50'
                      }`}
                    >
                      {tr === 'any' ? 'Cualquier transmisión' : `Caja ${tr}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Top 3 Recommended JAC Models */}
          <div className="pt-4 border-t border-gray-100 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2898BA]">
                <Award className="w-4 h-4 text-[#C5A467]" />
                Recomendaciones personalizadas en tiempo real
              </span>
              <span className="text-[11px] text-gray-400">
                Mostrando en {currency === 'BS' ? 'Bolívares (Ref. BCV)' : 'Dólares (USD)'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recommendations.map(({ vehicle, badge }, idx) => {
                const entryUsd =
                  vehicle.llevateloPlan?.pagoInicial ?? vehicle.inicial ?? vehicle.price * 0.3;
                const monthlyUsd = vehicle.llevateloPlan?.montoCuota ?? vehicle.cuotasPrimeras24 ?? 0;
                const waUrl = buildInternalWhatsAppUrl(
                  {
                    marca: 'JAC Motors',
                    model: vehicle.name,
                    category: vehicle.brand,
                    version: vehicle.brochureCode || vehicle.subtitle,
                    planSummary: vehicle.llevateloPlan
                      ? `${vehicle.llevateloPlan.planName} — Pagas $${vehicle.llevateloPlan.pagoInicial.toLocaleString('es-VE')} (inicial en ${vehicle.llevateloPlan.partesInicial} partes) + ${vehicle.llevateloPlan.cuotasMensuales} cuotas de $${vehicle.llevateloPlan.montoCuota.toLocaleString('es-VE')}/mes`
                      : vehicle.refQuotaLabel,
                  },
                  whatsappNumber,
                );

                return (
                  <article
                    key={vehicle.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all hover:-translate-y-0.5 hover:shadow-md ${
                      idx === 0
                        ? 'bg-[#2898BA]/[0.05] border-[#2898BA]/40 dark:bg-[#112A42] dark:border-[#5CC4E0]/50'
                        : 'bg-[#f8fafc] border-gray-200/80'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectVehicle(vehicle)}
                        className="w-20 h-20 rounded-xl bg-[#08121d] p-1 flex items-center justify-center shrink-0 overflow-hidden cursor-pointer"
                      >
                        <VehicleImage
                          src={vehicle.imageUrl}
                          alt={vehicle.name}
                          modelName={vehicle.name}
                          className="w-full h-full object-contain"
                        />
                      </button>

                      <div className="min-w-0 flex-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase tracking-wider mb-1 ${
                            idx === 0
                              ? 'bg-[#C5A467]/20 text-[#7A5D28] dark:text-[#DFC48F]'
                              : 'bg-[#2898BA]/15 text-[#1B4E63] dark:text-[#67d4f2]'
                          }`}
                        >
                          {badge}
                        </span>
                        <h3 className="text-sm font-extrabold text-[#11181C] leading-snug truncate">
                          {vehicle.name}
                        </h3>
                        <p className="text-[11px] text-gray-500 truncate">
                          {vehicle.brand} · {vehicle.transmission} · {vehicle.powerHp ?? '—'} HP
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-gray-200/70 px-3 py-2 flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[9.5px] font-bold uppercase text-gray-400 block">
                          Pagas (Entrada)
                        </span>
                        <span className="font-mono text-sm font-extrabold text-[#2898BA] tabular-nums">
                          {formatMoney(entryUsd)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9.5px] font-bold uppercase text-gray-400 block">
                          30 cuotas
                        </span>
                        <span className="font-mono text-xs font-extrabold text-[#11181C] tabular-nums">
                          {formatMoney(monthlyUsd)}/mes
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSimulateVehicle(vehicle)}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl bg-[#2898BA] hover:bg-[#1B7FA1] text-white text-[11px] font-extrabold cursor-pointer transition-colors"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>7 Planes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onScheduleTestDrive(vehicle)}
                        className="py-2 px-2.5 rounded-xl border border-gray-200 bg-white hover:border-[#2898BA] text-[11px] font-bold text-[#11181C] cursor-pointer transition-colors"
                        title="Agendar Prueba de Manejo"
                      >
                        Cita
                      </button>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Consultar ${vehicle.name} por WhatsApp`}
                        className="p-2 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onSelectVehicle(vehicle)}
                        aria-label={`Ver ficha de ${vehicle.name}`}
                        className="p-2 rounded-xl border border-gray-200 bg-white hover:border-[#2898BA] text-[#2898BA] cursor-pointer transition-colors"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
