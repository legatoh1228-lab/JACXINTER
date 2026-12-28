import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  FileCheck,
  MessageCircle,
  Search,
} from 'lucide-react';
import { CreditRequirementsSection } from '../components/CreditRequirementsSection';
import { PortalLayout } from '../components/PortalLayout';
import { useApp } from '../context/AppContext';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';

const STEPS = [
  {
    num: 1,
    icon: Search,
    title: 'Consulta el Catálogo JAC Motors',
    body: 'Filtra entre los 14 Vehículos Personales (SUVs, Sedán Elite y Pick-Ups) y 6 Camiones Comerciales, revisa fichas del brochure y compara hasta 3 unidades.',
  },
  {
    num: 2,
    icon: FileCheck,
    title: 'Compara los 7 planes oficiales',
    body: 'Usa el Simulador Multi-Plan para comparar Llévatelo de Una 2027, Compra Directa, Pago Fácil, Travesía, Travesía 3 Pagos, Facilito de JAC y Llévatelo Fiao.',
  },
  {
    num: 3,
    icon: MessageCircle,
    title: 'Envía la solicitud por WhatsApp',
    body: 'Haz clic en "Solicitar por WhatsApp" para enviar el modelo, versión, plan elegido y cronograma de pagos prellenado directamente a Mesa Interna JAC.',
  },
];

const FAQS = [
  {
    question: '¿Quién puede usar este catálogo interno?',
    answer:
      'Es una herramienta de consulta y solicitud exclusiva para empleados y agentes de JAC Motors Venezuela. No está orientada a captación pública ni venta directa a cliente final.',
  },
  {
    question: '¿Qué planes oficiales incluye el Simulador JAC?',
    answer:
      'Integra los 7 planes oficiales vigentes: Plan Llévatelo de Una 2027, Compra Directa (5 cuotas), Pago Fácil (12 cuotas), Travesía (2 pagos), Travesía 3 Pagos, CrediJAC Facilito de JAC y CrediJAC Llévatelo Fiao.',
  },
  {
    question: '¿Necesito usuario o contraseña para ingresar?',
    answer:
      'No. El catálogo y el simulador operan con acceso abierto sin pantallas de login ni registro para agilizar la consulta diaria y el envío de solicitudes por WhatsApp.',
  },
  {
    question: '¿Cómo se tramita una solicitud de unidad?',
    answer:
      'Cada tarjeta, ficha rápida y resultado del simulador cuenta con un botón principal "Solicitar por WhatsApp" que abre el chat interno con un mensaje prellenado indicando modelo, versión, plan oficial y etiqueta de solicitud interna.',
  },
  {
    question: '¿Cuáles son las sedes de referencia para coordinación y entrega?',
    answer:
      'Coordinamos a través de JAC Obelisco / Ciudad JAC Barquisimeto, JAC Boutique Caracas (CCCT), Valencia Norte y Planta Yaritagua, sujeto a disponibilidad confirmada por Mesa Interna.',
  },
];

export function HowItWorksPage() {
  const { navigate, state } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const activeCount = state.vehicles.filter((v) => v.active).length;
  const generalWaUrl = buildInternalWhatsAppUrl(undefined, state.siteConfig.whatsappNumber);

  return (
    <PortalLayout activeRoute="how-it-works" bgClass="jac-atmosphere-bg" maxWidthClass="max-w-6xl">
      {/* Header */}
      <section className="max-w-2xl flex flex-col gap-3 pt-2">
        <span className="inline-flex items-center w-fit px-3.5 py-1 rounded-full bg-[#2898BA]/10 text-[#2898BA] text-[11px] font-extrabold uppercase tracking-wider">
          GUÍA OPERATIVA INTERNA · USO EXCLUSIVO
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold text-[#11181C] tracking-tight">
          Flujo interno <span className="text-[#2898BA]">JAC Motors Venezuela</span>
        </h1>
        <p className="text-sm md:text-base text-gray-500 leading-relaxed">
          Procedimiento de consulta, comparación de los 7 planes oficiales y canalización de
          solicitudes internas para empleados y agentes de JAC Motors Venezuela.
        </p>
      </section>

      {/* 1. Recaudos de Referencia */}
      <CreditRequirementsSection />

      {/* 2. Flujo Operativo en 3 Pasos */}
      <section
        aria-label="Flujo interno en 3 pasos"
        className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 flex flex-col gap-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-gray-100 pb-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2898BA] block">
              OPERACIÓN RÁPIDA EN 3 PASOS
            </span>
            <h2 className="text-xl md:text-2xl font-extrabold text-[#11181C] tracking-tight mt-0.5">
              Cómo gestionar una solicitud interna
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-gray-500">
            Sin login, acceso inmediato y enlace directo a WhatsApp interno.
          </p>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-7 left-[16%] right-[16%] h-[2px] bg-[#2898BA]/50 z-0"
          />

          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.num}
                className="relative z-10 flex flex-col items-center text-center gap-2.5 px-2"
              >
                <div className="relative mb-1">
                  <div className="w-14 h-14 rounded-2xl bg-[#2898BA] text-white flex items-center justify-center shadow-md shadow-[#2898BA]/25">
                    <Icon className="w-6 h-6" strokeWidth={2} />
                  </div>
                  <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-md bg-[#163452] text-white text-xs font-extrabold flex items-center justify-center border-2 border-white dark:border-[#0E1C2E] shadow-xs">
                    {step.num}
                  </span>
                </div>

                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2898BA]">
                  PASO {step.num}
                </span>
                <h3 className="text-base font-extrabold text-[#11181C] leading-snug">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-xs">
                  {step.body}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Internal FAQ Section */}
      <section
        aria-label="Preguntas frecuentes internas"
        className="rounded-2xl bg-[#2898BA]/[0.05] border border-[#2898BA]/10 p-6 md:p-10 flex flex-col gap-6"
      >
        <div>
          <h2 className="text-2xl font-extrabold text-[#11181C] tracking-tight">
            Preguntas frecuentes del equipo
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Lineamientos clave para empleados y agentes que consultan el catálogo y simulador JAC Motors.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-start">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.question}
                className="rounded-xl bg-white border border-gray-100 shadow-xs overflow-hidden transition-all"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-gray-50/70 transition-colors"
                >
                  <span className="text-sm font-bold text-[#11181C]">{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#2898BA]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-0 text-sm text-gray-500 leading-relaxed border-t border-gray-50">
                    <p className="pt-3">{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Internal Actions */}
      <section className="py-8 md:py-10 flex flex-col items-center text-center gap-5">
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#11181C] leading-tight max-w-2xl">
          Consulta el portafolio JAC o escribe a{' '}
          <span className="text-[#2898BA]">Mesa Interna</span>
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('shop')}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white text-sm font-bold tracking-wide shadow-md hover:shadow-lg transition-all active:scale-95 cursor-pointer"
          >
            <span>Explorar las {activeCount} unidades del brochure</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <a
            href={generalWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#25d366] hover:bg-[#1ebe5b] text-white text-sm font-bold tracking-wide shadow-md hover:shadow-lg transition-all active:scale-95"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Consulta rápida por WhatsApp</span>
          </a>
        </div>
      </section>
    </PortalLayout>
  );
}
