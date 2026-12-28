import { CheckCircle2, FileText } from 'lucide-react';
import { JacLogo } from './JacLogo';
import { CREDIT_REQUIREMENTS_NATURAL } from '../data/initialData';

interface CreditRequirementsSectionProps {
  compact?: boolean;
  showHeader?: boolean;
}

export function CreditRequirementsSection({
  compact = false,
  showHeader = true,
}: CreditRequirementsSectionProps) {
  const group = CREDIT_REQUIREMENTS_NATURAL;

  return (
    <section
      aria-label="Requisitos de solicitud de crédito"
      className={`bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col gap-5 ${
        compact ? 'p-5' : 'p-6 md:p-8'
      }`}
    >
      {showHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div className="flex flex-col gap-1.5">
            <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-full bg-[#2898BA]/10 text-[#2898BA] text-[11px] font-extrabold uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5" />
              RECAUDOS INTERNOS • JAC MOTORS VENEZUELA
            </span>
            <h2 className="text-xl md:text-2xl font-extrabold text-[#11181C] tracking-tight">
              Recaudos de Referencia para Solicitudes Internas
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-xl">
              {group.intro}
            </p>
          </div>
          <div className="hidden sm:block shrink-0">
            <JacLogo size="sm" showVenezuela />
          </div>
        </div>
      )}

      <ol className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {group.items.map((item, idx) => (
          <li
            key={item.id}
            className="flex items-start gap-3 rounded-xl bg-[#f9fafb] border border-gray-100 px-4 py-4 shadow-2xs"
          >
            <span className="w-7 h-7 rounded-lg bg-[#2898BA] text-white text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums shadow-xs">
              {idx + 1}
            </span>
            <div className="flex-1 text-sm text-[#11181C] leading-snug">
              <p className="font-bold">{item.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="rounded-xl bg-[#2898BA]/[0.07] border border-[#2898BA]/15 px-4 py-3 flex items-center gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-[#2898BA] shrink-0" />
        <p className="text-xs sm:text-[13px] font-semibold text-[#1B4E63]">
          {group.note}
        </p>
      </div>
    </section>
  );
}
