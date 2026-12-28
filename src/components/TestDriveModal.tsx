import React, { useState } from 'react';
import {
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  User,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';
import { PICKUP_OFFICES } from '../data/initialData';
import { TestDriveBooking, Vehicle } from '../types';

interface TestDriveModalProps {
  initialVehicle?: Vehicle | null;
  onClose: () => void;
}

const TIME_SLOTS = ['09:00 AM', '10:30 AM', '12:00 PM', '02:00 PM', '03:30 PM', '04:30 PM'];

type VisitType = 'Test Drive en Vitrina' | 'Asesoría + Trade-In' | 'Videollamada Ejecutiva';

const VISIT_TYPES: { id: VisitType; label: string; icon: typeof Car }[] = [
  { id: 'Test Drive en Vitrina', label: 'Test Drive', icon: Car },
  { id: 'Asesoría + Trade-In', label: 'Trade-In / Visita', icon: ShieldCheck },
  { id: 'Videollamada Ejecutiva', label: 'Videollamada', icon: Video },
];

export function TestDriveModal({ initialVehicle, onClose }: TestDriveModalProps) {
  const { state, scheduleTestDrive } = useApp();
  const activeVehicles = state.vehicles.filter((v) => v.active);
  const offices =
    state.pickupOffices && state.pickupOffices.length > 0 ? state.pickupOffices : PICKUP_OFFICES;

  const [vehicleId, setVehicleId] = useState(
    initialVehicle?.id || activeVehicles[0]?.id || 'jac-js2-arena-sport-mt',
  );
  const [visitType, setVisitType] = useState<VisitType>('Test Drive en Vitrina');
  const [visitorName, setVisitorName] = useState('');
  const [oficina, setOficina] = useState(offices[0]);
  const [date, setDate] = useState('2026-12-29');
  const [timeSlot, setTimeSlot] = useState('10:30 AM');
  const [notes, setNotes] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<TestDriveBooking | null>(null);

  const selectedVehicle =
    activeVehicles.find((v) => v.id === vehicleId) || activeVehicles[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;
    const composedNotes = [
      `Modalidad: ${visitType}`,
      visitorName.trim() ? `Contacto: ${visitorName.trim()}` : null,
      notes.trim() || null,
    ]
      .filter(Boolean)
      .join(' · ');

    const created = scheduleTestDrive({
      vehicleId: selectedVehicle.id,
      vehicleName: selectedVehicle.name,
      oficina,
      date,
      timeSlot,
      notes: composedNotes,
    });
    setConfirmedBooking(created);
  };

  const confirmWaUrl = confirmedBooking
    ? buildInternalWhatsAppUrl(
        {
          marca: 'JAC Motors',
          model: confirmedBooking.vehicleName,
          category: selectedVehicle?.brand,
          version: visitType,
          extraNote: `Folio #${confirmedBooking.folio} · Sede: ${confirmedBooking.oficina} · Fecha: ${confirmedBooking.date} ${confirmedBooking.timeSlot}${visitorName.trim() ? ` · Contacto: ${visitorName.trim()}` : ''}`,
        },
        state.siteConfig.whatsappNumber,
      )
    : buildInternalWhatsAppUrl(undefined, state.siteConfig.whatsappNumber);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="test-drive-title"
      className="fixed inset-0 z-50 bg-[#07101b]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0e1c2e] border border-gray-200/80 dark:border-[#233c59] shadow-2xl overflow-hidden flex flex-col my-auto jac-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Executive Header */}
        <div className="bg-gradient-to-r from-[#081220] via-[#132b45] to-[#1f6d8c] px-6 py-5 flex items-start justify-between gap-3 text-white dark-keep-light">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#DFC48F]">
              <ShieldCheck className="w-3.5 h-3.5" />
              CONCIERGE EJECUTIVO JAC MOTORS
            </span>
            <h2 id="test-drive-title" className="text-lg sm:text-xl font-extrabold mt-0.5">
              Agendar Test Drive o Visita Privada
            </h2>
            <p className="text-xs text-sky-100/80 mt-0.5">
              Coordina prueba de manejo, evaluación o asesoría ejecutiva en concesionario.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="p-6 flex flex-col gap-5">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-extrabold text-emerald-800">
                  ¡Cita Ejecutiva Registrada!
                </p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Tu solicitud quedó registrada en el sistema con el folio{' '}
                  <strong>#{confirmedBooking.folio}</strong>. Confirma en 1 clic por WhatsApp para
                  asignación inmediata de asesor.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#f4f7fa] border border-gray-200/80 p-4 flex flex-col gap-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-gray-200/70 pb-2">
                <span className="font-bold uppercase tracking-wider text-gray-500">
                  Folio de Reserva
                </span>
                <span className="font-mono text-sm font-extrabold text-[#2898BA]">
                  #{confirmedBooking.folio}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Modalidad:</span>
                <span className="font-bold text-[#11181C] text-right">{visitType}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Vehículo:</span>
                <span className="font-bold text-[#11181C] text-right">
                  {confirmedBooking.vehicleName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Sede JAC:</span>
                <span className="font-semibold text-[#11181C] text-right">
                  {confirmedBooking.oficina}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Fecha y Hora:</span>
                <span className="font-mono font-bold text-[#2898BA]">
                  {confirmedBooking.date} · {confirmedBooking.timeSlot}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <a
                href={confirmWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#25d366] hover:bg-[#1ebe5b] text-white text-xs font-extrabold shadow-md transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Confirmar por WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="sm:w-36 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
            {/* Visit Type Interactive Pills */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-gray-700">Tipo de atención</span>
              <div className="grid grid-cols-3 gap-2">
                {VISIT_TYPES.map((vt) => {
                  const Icon = vt.icon;
                  const active = visitType === vt.id;
                  return (
                    <button
                      key={vt.id}
                      type="button"
                      onClick={() => setVisitType(vt.id)}
                      className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-[11px] font-extrabold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#2898BA] border-[#2898BA] text-white shadow-sm'
                          : 'bg-[#f4f7fa] border-gray-200/80 text-gray-600 hover:border-[#2898BA]/60'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-center leading-tight">{vt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-gray-700">Modelo JAC</span>
                <select
                  value={vehicleId}
                  onChange={(e) => setVehicleId(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-bold text-[#11181C] focus:outline-none focus:border-[#2898BA]"
                >
                  {activeVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.brand})
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-gray-700">
                  <User className="w-3.5 h-3.5 text-[#2898BA]" />
                  <span>Nombre / Agente</span>
                </span>
                <input
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Tu nombre o cliente"
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#11181C] focus:outline-none focus:border-[#2898BA]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <MapPin className="w-3.5 h-3.5 text-[#2898BA]" />
                  <span>Concesionario / Sede</span>
                </span>
                <select
                  value={oficina}
                  onChange={(e) => setOficina(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-semibold text-[#11181C] focus:outline-none focus:border-[#2898BA]"
                >
                  {offices.map((o) => (
                    <option key={o} value={o}>
                      {o}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <Calendar className="w-3.5 h-3.5 text-[#2898BA]" />
                  <span>Fecha preferida</span>
                </span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs font-mono font-bold text-[#11181C] focus:outline-none focus:border-[#2898BA]"
                />
              </label>
            </div>

            {/* Interactive Time Slot Chips */}
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700">
                <Clock className="w-3.5 h-3.5 text-[#2898BA]" />
                <span>Bloque horario</span>
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {TIME_SLOTS.map((slot) => {
                  const active = timeSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`py-2 rounded-xl border font-mono text-[11px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#163452] border-[#5CC4E0] text-[#67d4f2] shadow-xs'
                          : 'bg-[#f4f7fa] border-gray-200/80 text-gray-600 hover:border-[#2898BA]/60'
                      }`}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-gray-700">
                Comentarios o solicitud especial (opcional)
              </span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Interesado en Plan Llévatelo de Una 2027, evaluación Trade-In o cotización de flota..."
                className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs text-[#11181C] focus:outline-none focus:border-[#2898BA]"
              />
            </label>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#1E3E5C] via-[#2898BA] to-[#1B7FA1] hover:opacity-95 text-white text-xs font-extrabold shadow-md cursor-pointer transition-all"
              >
                Confirmar Reserva Ejecutiva
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
