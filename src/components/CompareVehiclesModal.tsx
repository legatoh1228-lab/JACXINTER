import { ArrowRight, CheckCircle2, MessageCircle, Scale, Sparkles, X } from 'lucide-react';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';
import { formatUsdComma } from '../data/initialData';
import { Vehicle } from '../types';
import { VehicleImage } from './VehicleImage';

interface CompareVehiclesModalProps {
  vehicles: Vehicle[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onSelectVehicle: (vehicle: Vehicle) => void;
}

export function CompareVehiclesModal({
  vehicles,
  onClose,
  onRemove,
  onSelectVehicle,
}: CompareVehiclesModalProps) {
  if (vehicles.length === 0) return null;

  const minInicial = Math.min(...vehicles.map((v) => v.inicial ?? v.price * 0.3));
  const maxHp = Math.max(...vehicles.map((v) => v.powerHp ?? 0));

  const rows: {
    label: string;
    render: (v: Vehicle) => React.ReactNode;
  }[] = [
    {
      label: 'Marca / Categoría',
      render: (v) => (
        <span className="font-semibold text-[#11181C]">
          {v.marca ?? 'JAC Motors'} · {v.brand} ({v.year ?? 2026})
        </span>
      ),
    },
    {
      label: 'Disponibilidad',
      render: (v) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
            v.availability === 'Entrega Inmediata'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/18 dark:text-emerald-300'
              : v.availability === 'Reserva VIP'
                ? 'bg-[#E6F4F8] text-[#1B4E63] dark:bg-[#2898BA]/20 dark:text-[#67d4f2]'
                : 'bg-gray-100 text-gray-600 dark:bg-[#1a304a] dark:text-slate-200'
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              v.availability === 'Entrega Inmediata'
                ? 'bg-emerald-500'
                : v.availability === 'Reserva VIP'
                  ? 'bg-[#2898BA]'
                  : 'bg-gray-400'
            }`}
          />
          {v.availability ?? 'Entrega Inmediata'}
        </span>
      ),
    },
    {
      label: 'Precio Financiado',
      render: (v) => (
        <span className="font-mono font-bold text-[#11181C] tabular-nums">
          {formatUsdComma(v.price)}
        </span>
      ),
    },
    {
      label: 'Entrada / Inicial',
      render: (v) => {
        const val = v.llevateloPlan?.pagoInicial ?? v.inicial ?? v.price * 0.3;
        const isBest = val === minInicial && vehicles.length > 1;
        return (
          <div className="flex flex-col gap-0.5">
            <span className="text-base font-extrabold text-[#2898BA] tabular-nums">
              {v.llevateloPlan
                ? `Pagas $${v.llevateloPlan.pagoInicial.toLocaleString('es-VE')}`
                : formatUsdComma(val)}
            </span>
            {v.llevateloPlan && (
              <span className="text-[10px] font-bold text-[#7A5D28] dark:text-[#DFC48F]">
                Inicial en {v.llevateloPlan.partesInicial} partes
              </span>
            )}
            {isBest && (
              <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Menor entrada
              </span>
            )}
          </div>
        );
      },
    },
    {
      label: 'Plan / Cuotas',
      render: (v) => (
        <div className="text-xs leading-snug">
          {v.llevateloPlan ? (
            <>
              <span className="inline-block px-1.5 py-0.5 rounded bg-[#2898BA]/12 text-[#2086A4] text-[10px] font-extrabold mb-1">
                {v.llevateloPlan.planName}
              </span>
              <p className="font-bold text-[#11181C] tabular-nums">
                {v.llevateloPlan.cuotasMensuales} cuotas × $
                {v.llevateloPlan.montoCuota.toLocaleString('es-VE')}/mes
              </p>
            </>
          ) : (
            <p className="font-bold text-[#11181C] tabular-nums">{v.refQuotaLabel}</p>
          )}
          {v.brochureCode && (
            <p className="text-[#2086A4] font-mono text-[11px] mt-0.5">Cód. {v.brochureCode}</p>
          )}
        </div>
      ),
    },
    {
      label: 'Potencia',
      render: (v) => {
        const hp = v.powerHp ?? 0;
        const isTop = hp > 0 && hp === maxHp && vehicles.length > 1;
        return (
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-[#11181C] tabular-nums">{hp ? `${hp} HP` : '—'}</span>
            {isTop && (
              <span className="px-1.5 py-0.5 rounded bg-[#2898BA]/15 text-[#2086A4] text-[10px] font-extrabold">
                Mayor potencia
              </span>
            )}
          </div>
        );
      },
    },
    {
      label: 'Transmisión',
      render: (v) => <span className="font-medium text-gray-700">{v.transmission ?? '—'}</span>,
    },
    {
      label: 'Combustible',
      render: (v) => <span className="font-medium text-gray-700">{v.fuelType ?? 'Gasolina'}</span>,
    },
    {
      label: 'Garantía Oficial',
      render: (v) => (
        <span className="font-semibold text-[#2F4E6E]">{v.warranty ?? '5 años o 150.000 km'}</span>
      ),
    },
    {
      label: 'Equipamiento Clave',
      render: (v) => (
        <ul className="flex flex-col gap-1">
          {(v.highlights ?? [v.subtitle]).map((h) => (
            <li key={h} className="inline-flex items-center gap-1.5 text-xs text-gray-600">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2898BA] shrink-0" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      ),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 bg-[#0b1623]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-3xl bg-white border border-gray-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Executive Header */}
        <div className="bg-gradient-to-r from-[#0D1926] via-[#1B3550] to-[#2086A4] px-6 py-5 flex items-center justify-between gap-4 text-white">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5 text-[#67d4f2]" />
            </span>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#67d4f2] block">
                COMPARADOR INTERNO · JAC MOTORS VENEZUELA
              </span>
              <h2 id="compare-modal-title" className="text-lg sm:text-xl font-extrabold tracking-tight">
                Comparativa Técnica del Brochure ({vehicles.length} unidades)
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar comparador"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Comparison Table */}
        <div className="overflow-auto p-5 sm:p-6">
          <table className="w-full border-collapse min-w-[620px]">
            <thead>
              <tr>
                <th className="w-44 text-left align-bottom pb-4 pr-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Especificaciones
                  </span>
                </th>
                {vehicles.map((v) => (
                  <th key={v.id} className="align-top pb-4 px-3 text-left">
                    <div className="rounded-2xl border border-gray-200 bg-[#f9fafb] p-3.5 relative flex flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={() => onRemove(v.id)}
                        aria-label={`Quitar ${v.name}`}
                        className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-white border border-gray-200 text-gray-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <div
                        className={`h-28 w-full rounded-xl overflow-hidden flex items-center justify-center ${
                          v.llevateloPlan
                            ? 'bg-[#08121d] p-1'
                            : v.isFullSceneImage
                              ? 'bg-[#0d1926]'
                              : 'jac-card-stage p-2'
                        }`}
                      >
                        <VehicleImage
                          src={v.imageUrl}
                          alt={v.name}
                          modelName={v.name}
                          className={
                            v.llevateloPlan
                              ? 'w-full h-full object-contain'
                              : v.isFullSceneImage
                                ? 'w-full h-full object-cover'
                                : 'w-full h-full object-contain mix-blend-multiply'
                          }
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2898BA] block">
                          {v.brand}
                        </span>
                        <h3 className="text-sm font-extrabold text-[#11181C] leading-tight">
                          {v.name}
                        </h3>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <a
                          href={buildInternalWhatsAppUrl({
                            model: v.name,
                            marca: v.marca ?? 'JAC Motors',
                            category: v.brand,
                            version: v.brochureCode || v.subtitle,
                            planSummary: v.llevateloPlan
                              ? `${v.llevateloPlan.planName} (${v.llevateloPlan.segment}) — Pagas $${v.llevateloPlan.pagoInicial.toLocaleString('es-VE')} (inicial en ${v.llevateloPlan.partesInicial} partes) + ${v.llevateloPlan.cuotasMensuales} cuotas mensuales de $${v.llevateloPlan.montoCuota.toLocaleString('es-VE')}`
                              : v.refQuotaLabel,
                          })}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#25d366] hover:bg-[#1ebe5b] text-white text-xs font-bold transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Solicitar por WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectVehicle(v);
                          }}
                          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-[#2898BA]/12 hover:bg-[#2898BA]/20 text-[#2086A4] text-xs font-bold cursor-pointer transition-colors"
                        >
                          <span>Ver ficha técnica</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-gray-50/60">
                  <td className="py-3.5 pr-4 text-xs font-bold uppercase tracking-wide text-gray-500 align-top">
                    {row.label}
                  </td>
                  {vehicles.map((v) => (
                    <td key={v.id} className="py-3.5 px-3 align-top">
                      {row.render(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
