import { useState } from 'react';
import {
  Calculator,
  Calendar,
  Compass,
  Headphones,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';

interface ExecutiveConciergeWidgetProps {
  whatsappNumber: string;
  onOpenFinder: () => void;
  onOpenSimulator: () => void;
  onOpenTestDrive: () => void;
}

const QUICK_TOPICS = [
  { id: 'stock', label: 'Disponibilidad y Colores' },
  { id: 'planes', label: 'Comparar los 7 Planes JAC' },
  { id: 'llevatelo', label: 'Plan Llévatelo de Una 2027' },
  { id: 'flotas', label: 'Flotas y Camiones' },
];

export function ExecutiveConciergeWidget({
  whatsappNumber,
  onOpenFinder,
  onOpenSimulator,
  onOpenTestDrive,
}: ExecutiveConciergeWidgetProps) {
  const [open, setOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<string>(QUICK_TOPICS[0].label);

  const customWaUrl = buildInternalWhatsAppUrl(
    {
      marca: 'JAC Motors',
      model: 'Consulta General del Portafolio',
      category: selectedTopic,
      extraNote: `Tema de consulta rápida: ${selectedTopic}`,
    },
    whatsappNumber,
  );

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 flex flex-col items-end gap-3">
      {/* Interactive Popover Panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Concierge Interactivo JAC Motors"
          className="w-[320px] sm:w-[350px] max-w-[calc(100vw-2rem)] rounded-3xl bg-white border border-gray-200/90 shadow-[0_24px_60px_-18px_rgba(7,16,27,0.45)] overflow-hidden jac-fade-up"
        >
          {/* Navy Executive Header */}
          <div className="bg-gradient-to-r from-[#0A1628] via-[#132B45] to-[#1C4D6E] px-5 py-4 text-white flex items-center justify-between gap-2 dark-keep-light">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-white/12 border border-[#C5A467]/45 text-[#DFC48F] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </span>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#67d4f2]">
                    Concierge Ejecutivo JAC
                  </span>
                </div>
                <p className="text-sm font-extrabold text-white leading-tight">
                  ¿En qué te ayudamos hoy?
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar asistente"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 flex flex-col gap-3.5">
            {/* Interactive Quick Shortcuts */}
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenFinder();
                }}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-[#f8fafc] border border-gray-200/80 hover:border-[#2898BA] text-left transition-all cursor-pointer group"
              >
                <span className="w-8 h-8 rounded-lg bg-[#2898BA]/12 text-[#2898BA] flex items-center justify-center shrink-0 group-hover:bg-[#2898BA] group-hover:text-white transition-colors">
                  <Compass className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#11181C]">Encuentra tu JAC ideal</p>
                  <p className="text-[10.5px] text-gray-500">
                    Recomendación interactiva en 3 clics
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenSimulator();
                }}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-[#f8fafc] border border-gray-200/80 hover:border-[#2898BA] text-left transition-all cursor-pointer group"
              >
                <span className="w-8 h-8 rounded-lg bg-[#2898BA]/12 text-[#2898BA] flex items-center justify-center shrink-0 group-hover:bg-[#2898BA] group-hover:text-white transition-colors">
                  <Calculator className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#11181C]">
                    Simular los 7 Planes Oficiales
                  </p>
                  <p className="text-[10.5px] text-gray-500">
                    Compara cuotas en USD y Bs (BCV)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenTestDrive();
                }}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-[#f8fafc] border border-gray-200/80 hover:border-[#C5A467] text-left transition-all cursor-pointer group"
              >
                <span className="w-8 h-8 rounded-lg bg-[#F7F2E7] text-[#7A5D28] dark:bg-[#C5A467]/20 dark:text-[#DFC48F] flex items-center justify-center shrink-0 group-hover:bg-[#C5A467] group-hover:text-[#0A1628] transition-colors">
                  <Calendar className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#11181C]">
                    Agendar Test Drive / Visita VIP
                  </p>
                  <p className="text-[10.5px] text-gray-500">
                    Reserva atención personalizada en vitrina
                  </p>
                </div>
              </button>
            </div>

            {/* Quick WhatsApp Topic Selector */}
            <div className="pt-2.5 border-t border-gray-100 flex flex-col gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                Tema rápido para WhatsApp:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TOPICS.map((t) => {
                  const active = selectedTopic === t.label;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTopic(t.label)}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2898BA] border-[#2898BA] text-white'
                          : 'bg-[#f8fafc] border-gray-200 text-gray-600 hover:border-[#2898BA]/60'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <a
                href={customWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#25d366] hover:bg-[#1ebe5b] text-white text-xs font-extrabold shadow-md transition-all active:scale-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chatear por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Floating Executive Trigger Pill */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Abrir Concierge Interactivo JAC"
        className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#0A1628] via-[#132E4B] to-[#1D6B8B] hover:brightness-110 border border-[#5CC4E0]/40 text-white pl-3.5 pr-4 py-3 shadow-[0_14px_34px_-10px_rgba(10,22,40,0.65)] transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer dark-keep-light"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
        </span>
        <Sparkles className="w-4 h-4 text-[#DFC48F] shrink-0" />
        <span className="text-xs font-extrabold tracking-wide">
          {open ? 'Cerrar Concierge' : 'Concierge JAC'}
        </span>
      </button>
    </div>
  );
}
