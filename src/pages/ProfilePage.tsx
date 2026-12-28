import React, { useEffect, useRef, useState } from 'react';
import { Building2, Calendar, CheckCircle2, FileText, MapPin, Trash2, Upload, User } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { useApp } from '../context/AppContext';
import { formatPeriodLabel } from '../data/initialData';
import { RecaudoDocKey } from '../types';
import { readAndCompressImage } from '../utils/imageUpload';

const RECAUDO_UPLOAD_FIELDS_NATURAL: {
  key: RecaudoDocKey;
  label: string;
  hint: string;
}[] = [
  {
    key: 'cedula',
    label: 'Cédula de Identidad vigente',
    hint: 'Sube una foto clara (imagen) o documento PDF',
  },
  {
    key: 'rif',
    label: 'RIF vigente',
    hint: 'Documento PDF o imagen legible',
  },
  {
    key: 'licencia',
    label: 'Licencia de Conducir (3era / 5ta) vigente',
    hint: 'Documento PDF o foto por ambas caras',
  },
  {
    key: 'certificadoMedico',
    label: 'Certificado Médico Vial vigente',
    hint: 'Documento PDF o imagen legible',
  },
];

const RECAUDO_UPLOAD_FIELDS_JURIDICA: {
  key: RecaudoDocKey;
  label: string;
  hint: string;
}[] = [
  {
    key: 'rif',
    label: 'RIF Corporativo vigente (J-)',
    hint: 'Documento PDF o imagen legible de la empresa',
  },
  {
    key: 'cedula',
    label: 'Cédula del Representante Legal',
    hint: 'Documento vigente del firmante autorizado',
  },
  {
    key: 'licencia',
    label: 'Registro Mercantil y Última Acta',
    hint: 'Documento constitutivo y junta directiva vigente',
  },
  {
    key: 'certificadoMedico',
    label: 'Referencias Bancarias / Estados Financieros',
    hint: 'Soporte financiero corporativo reciente',
  },
];

export function ProfilePage() {
  const { state, navigate, updateExpedienteForm, submitExpediente } = useApp();
  const form = state.expedienteForm;

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [autosaveText, setAutosaveText] = useState(
    state.expedienteSubmitted ? 'Expediente enviado' : 'Borrador guardado',
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  const isJuridica = form.applicantType === 'juridica';
  const activeRecaudoFields = isJuridica
    ? RECAUDO_UPLOAD_FIELDS_JURIDICA
    : RECAUDO_UPLOAD_FIELDS_NATURAL;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const successBannerRef = useRef<HTMLDivElement | null>(null);

  const initials = state.clientName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');

  const stepTitles: Record<1 | 2 | 3 | 4, string> = {
    1: 'Paso 1 de 4: ¿Dónde vives y cuál es tu grupo familiar?',
    2: 'Paso 2 de 4: ¿A qué te dedicas y cuáles son tus ingresos?',
    3: isJuridica
      ? 'Paso 3 de 4: Datos Corporativos, Registro y Proveedores'
      : 'Paso 3 de 4: Referencias personales y respaldo',
    4: 'Paso 4 de 4: Firma digital y confirmación final',
  };

  const progressPct = state.expedienteSubmitted
    ? 100
    : currentStep === 1
      ? 65
      : currentStep === 2
        ? 75
        : currentStep === 3
          ? 85
          : 95;

  useEffect(() => {
    if (currentStep !== 4) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (form.signatureDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = form.signatureDataUrl;
    }
  }, [currentStep, form.signatureDataUrl]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = getCanvasPoint(e);
    ctx.strokeStyle = '#121212';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      updateExpedienteForm({ signatureDataUrl: canvas.toDataURL('image/png') });
    }
  };

  const handleClearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    updateExpedienteForm({ signatureDataUrl: null });
  };

  const handleRecaudoFileChange = async (
    key: RecaudoDocKey,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('El archivo supera el límite de 5 MB. Comprímelo e intenta de nuevo.');
      return;
    }

    try {
      const isImage = file.type.startsWith('image/');
      const dataUrl = isImage
        ? await readAndCompressImage(file, 1200, 0.84)
        : await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onerror = () => reject(new Error('No se pudo leer el documento.'));
            reader.onload = () => resolve(String(reader.result || ''));
            reader.readAsDataURL(file);
          });

      const nextDocs = {
        ...(form.uploadedDocuments ?? {}),
        [key]: {
          name: file.name,
          mimeType: file.type || (isImage ? 'image/jpeg' : 'application/pdf'),
          dataUrl,
          uploadedAt: new Date().toLocaleDateString('es-VE'),
        },
      };

      const nextChecked = { ...(form.checkedRecaudos ?? {}) };
      if (nextDocs.cedula && nextDocs.rif) nextChecked['pn-1'] = true;
      if (nextDocs.licencia && nextDocs.certificadoMedico) nextChecked['pn-2'] = true;

      updateExpedienteForm({
        uploadedDocuments: nextDocs,
        checkedRecaudos: nextChecked,
      });
      setAutosaveText('Documento adjuntado');
    } catch {
      setUploadError('No se pudo cargar el archivo seleccionado.');
    }
  };

  const handleRemoveRecaudoFile = (key: RecaudoDocKey) => {
    const nextDocs = { ...(form.uploadedDocuments ?? {}) };
    delete nextDocs[key];
    updateExpedienteForm({ uploadedDocuments: nextDocs });
  };

  const handleSaveDraft = () => {
    setAutosaveText('Guardado hace un momento');
  };

  const handleSubmitExpediente = () => {
    submitExpediente();
    setAutosaveText('Expediente enviado');
    setTimeout(() => {
      successBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  if (!state.vipVerified) {
    return (
      <PortalLayout activeRoute="profile" maxWidthClass="max-w-3xl">
        <section className="bg-white border border-gray-100 shadow-sm rounded-2xl p-8 md:p-10 text-center flex flex-col items-center gap-4 my-6">
          <span className="w-14 h-14 rounded-2xl bg-[#2898BA]/10 text-[#2898BA] flex items-center justify-center">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              lock
            </span>
          </span>
          <h1 className="font-headline text-headline-md text-[#11181C]">
            Inicia sesión para acceder a tu Perfil y Planillas
          </h1>
          <p className="font-body text-body-lg text-gray-500 max-w-md text-pretty">
            Completa tu expediente digital, gestiona tus datos personales y firma tu solicitud de
            crédito ingresando a tu cuenta Club Inter VIP.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white font-bold text-sm shadow-md cursor-pointer transition-all"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                login
              </span>
              <span>Iniciar Sesión</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#2898BA]/30 bg-[#2898BA]/[0.06] text-[#2898BA] font-bold text-sm hover:bg-[#2898BA]/15 cursor-pointer transition-colors"
            >
              <span>Crear Cuenta VIP</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('shop')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-600 hover:text-[#11181C] font-semibold text-sm cursor-pointer transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Volver al Catálogo</span>
            </button>
          </div>
        </section>
      </PortalLayout>
    );
  }

  return (
    <PortalLayout activeRoute="profile" maxWidthClass="max-w-5xl">
      {/* VIP Profile Header & Progress */}
      <section className="bg-white border border-gray-100 shadow-sm rounded-2xl p-5 md:p-6 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-inter-blue text-on-inter-blue flex items-center justify-center font-headline text-headline-sm shrink-0">
              {initials || 'CM'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-headline text-headline-md text-on-surface">
                  {state.clientName}
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F7F2E7] border border-[#C5A467]/45 text-[#7A5D28] font-label text-label-sm dark:bg-[#C5A467]/15 dark:text-[#DFC48F]">
                  Personal Corporativo · {state.employeeCode}
                </span>
              </div>
              <p className="font-body text-xs text-gray-500 mt-0.5">
                {state.employeeRole} · {state.employeeDepartment}
              </p>
              <p className="font-mono text-mono-sm text-on-surface-variant mt-0.5">
                Cédula: {state.clientCedula} • Cupo: ${state.corporateCreditLimit.toLocaleString('en-US')} • Retiro:{' '}
                {state.selectedOficina}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-body-md text-on-surface-variant shrink-0">
            <span className="material-symbols-outlined text-success text-title-md" aria-hidden="true">
              {state.expedienteSubmitted ? 'verified' : 'cloud_done'}
            </span>
            <span>{autosaveText}</span>
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface">
              Completa tus planillas obligatorias para aprobar y despachar tu unidad (
              {state.selectedModel})
            </span>
            <span className="font-mono text-mono-md text-inter-blue tabular-nums">
              {progressPct}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                state.expedienteSubmitted ? 'bg-success' : 'bg-inter-blue'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Smart Fill Summary Card */}
      <section className="bg-white border border-gray-100 shadow-sm rounded-2xl p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-inter-blue text-title-md" aria-hidden="true">
              auto_awesome
            </span>
            <h2 className="font-title text-title-md text-on-surface">
              Datos prellenados desde tu Token VIP y Cotizador
            </h2>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-inter-cyan-container text-on-inter-cyan-container font-label text-label-sm">
            Smart Fill Activo
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
          <div className="bg-surface-low rounded p-2.5">
            <span className="font-label text-label-sm text-on-surface-variant block">Nombre</span>
            <span className="font-body text-body-md text-on-surface font-medium truncate block">
              {state.clientName}
            </span>
          </div>
          <div className="bg-surface-low rounded p-2.5">
            <span className="font-label text-label-sm text-on-surface-variant block">
              Cédula / Token
            </span>
            <span className="font-mono text-mono-sm text-on-surface truncate block">
              {state.vipToken}
            </span>
          </div>
          <div className="bg-surface-low rounded p-2.5">
            <span className="font-label text-label-sm text-on-surface-variant block">Teléfono</span>
            <span className="font-mono text-mono-sm text-on-surface truncate block">
              {state.clientPhone}
            </span>
          </div>
          <div className="bg-surface-low rounded p-2.5">
            <span className="font-label text-label-sm text-on-surface-variant block">Vehículo</span>
            <span className="font-body text-body-md text-jac-red font-semibold truncate block">
              {state.selectedModel}
            </span>
          </div>
          <div className="bg-surface-low rounded p-2.5">
            <span className="font-label text-label-sm text-on-surface-variant block">Monto</span>
            <span className="font-mono text-mono-sm text-on-surface tabular-nums block">
              ${state.selectedPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="bg-surface-low rounded p-2.5">
            <span className="font-label text-label-sm text-on-surface-variant block">Plazo</span>
            <span className="font-body text-body-md text-on-surface truncate block">
              {formatPeriodLabel(state.selectedFreq, state.selectedPeriods)}
            </span>
          </div>
        </div>
      </section>

      {/* Mis Citas VIP / Test Drive Programados */}
      <section className="bg-white border border-gray-200/80 shadow-sm rounded-2xl p-5 md:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2898BA] block">
              AGENDA VIP • PRUEBAS DE MANEJO
            </span>
            <h2 className="text-base md:text-lg font-extrabold text-[#11181C] mt-0.5">
              Mis Citas Test Drive en Concesionario
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('shop')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0D1926] hover:bg-[#192f46] text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Calendar className="w-3.5 h-3.5 text-[#67d4f2]" />
            <span>Nueva Cita desde Showroom</span>
          </button>
        </div>

        {state.testDrives.length === 0 ? (
          <p className="text-xs sm:text-sm text-gray-500">
            Aún no tienes citas programadas. Puedes agendar tu Test Drive VIP directamente desde
            cualquier vehículo del showroom.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {state.testDrives.map((td) => (
              <div
                key={td.id}
                className="rounded-xl border border-gray-200/80 bg-[#f9fafb] p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#2898BA]">
                    #{td.folio}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      td.status === 'Confirmada'
                        ? 'bg-emerald-50 text-emerald-700'
                        : td.status === 'Completada'
                          ? 'bg-gray-200 text-gray-700'
                          : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {td.status}
                  </span>
                </div>
                <p className="text-sm font-extrabold text-[#11181C]">{td.vehicleName}</p>
                <p className="text-xs text-gray-600 inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#2898BA] shrink-0" />
                  <span>{td.oficina}</span>
                </p>
                <p className="font-mono text-xs font-semibold text-[#2086A4]">
                  {td.date} · {td.timeSlot}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Selector Ejecutivo: Persona Natural vs Persona Jurídica (Flotas) */}
      <section className="bg-white border border-gray-200/80 shadow-sm rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2898BA] block">
            MODALIDAD DE EXPEDIENTE
          </span>
          <h2 className="text-base font-extrabold text-[#11181C] mt-0.5">
            Tipo de Solicitante CrediJAC
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Elige Persona Natural para uso particular o Persona Jurídica para flotas y camiones.
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-[#f2f5f8] p-1 border border-gray-200/70 shrink-0">
          <button
            type="button"
            onClick={() => updateExpedienteForm({ applicantType: 'natural' })}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              !isJuridica
                ? 'bg-[#2898BA] text-white shadow-xs'
                : 'text-gray-600 hover:text-[#11181C]'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Persona Natural</span>
          </button>
          <button
            type="button"
            onClick={() => updateExpedienteForm({ applicantType: 'juridica' })}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              isJuridica
                ? 'bg-[#2F4E6E] text-white shadow-xs'
                : 'text-gray-600 hover:text-[#11181C]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Persona Jurídica / Flotas</span>
          </button>
        </div>
      </section>

      {/* Solicitud — Carga de Recaudos */}
      {(() => {
        const docs = form.uploadedDocuments ?? {};
        const uploadedCount = activeRecaudoFields.filter((f) => Boolean(docs[f.key])).length;
        return (
          <section className="bg-white border border-gray-100 shadow-sm rounded-2xl p-5 md:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2898BA] block">
                  {isJuridica
                    ? 'SOLICITUD PERSONA JURÍDICA • RECAUDOS CORPORATIVOS'
                    : 'SOLICITUD PERSONA NATURAL • RECAUDOS DIGITALES'}
                </span>
                <h2 className="text-base md:text-lg font-extrabold text-[#11181C] mt-0.5">
                  Sube tus documentos vigentes
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {isJuridica
                    ? 'Adjunta RIF de la empresa, Registro Mercantil, cédula del representante y referencias bancarias.'
                    : 'Adjunta tu Cédula (imagen o PDF), RIF, Licencia de conducir y Certificado Médico Vial para agilizar la aprobación.'}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2898BA]/10 text-[#2898BA] text-xs font-extrabold tabular-nums shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {uploadedCount} / {activeRecaudoFields.length} adjuntos
                </span>
              </span>
            </div>

            {uploadError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-700">
                {uploadError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {activeRecaudoFields.map((field) => {
                const uploaded = docs[field.key];
                const isImage = uploaded?.mimeType.startsWith('image/');
                return (
                  <div
                    key={field.key}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      uploaded
                        ? 'border-[#2898BA]/40 bg-[#2898BA]/[0.04]'
                        : 'border-gray-200 bg-[#f9fafb]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-[#11181C] leading-snug">
                          {field.label}
                        </p>
                        <p className="text-[11px] text-gray-500 mt-0.5">{field.hint}</p>
                      </div>
                      {uploaded && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#2898BA] text-white text-[10px] font-bold shrink-0">
                          Cargado
                        </span>
                      )}
                    </div>

                    {uploaded ? (
                      <div className="flex items-center justify-between gap-3 rounded-lg bg-white border border-gray-200 p-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isImage ? (
                            <img
                              src={uploaded.dataUrl}
                              alt={field.label}
                              className="w-11 h-11 rounded-md object-cover border border-gray-200 shrink-0"
                            />
                          ) : (
                            <span className="w-11 h-11 rounded-md bg-[#2898BA]/10 text-[#2898BA] flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#11181C] truncate">
                              {uploaded.name}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              Subido el {uploaded.uploadedAt}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-[11px] font-bold text-gray-700 hover:border-[#2898BA] hover:text-[#2898BA] cursor-pointer">
                            Cambiar
                            <input
                              type="file"
                              accept="image/*,.pdf,.doc,.docx"
                              onChange={(e) => handleRecaudoFileChange(field.key, e)}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemoveRecaudoFile(field.key)}
                            aria-label={`Quitar ${field.label}`}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-dashed border-[#2898BA]/50 bg-white hover:bg-[#2898BA]/[0.05] text-xs font-bold text-[#2898BA] cursor-pointer transition-colors">
                        <Upload className="w-4 h-4 shrink-0" />
                        <span>Subir documento o imagen</span>
                        <input
                          type="file"
                          accept="image/*,.pdf,.doc,.docx"
                          onChange={(e) => handleRecaudoFileChange(field.key, e)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* 4-Step Fast Registration Wizard */}
      <section className="bg-white border border-gray-100 shadow-sm rounded-2xl p-5 md:p-6 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant pb-4">
          <div>
            <span className="font-label text-label-md text-inter-blue">
              Asistente de Registro Rápido • Sin planillas complejas
            </span>
            <h2 className="font-headline text-headline-md text-on-surface">
              {stepTitles[currentStep]}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {([1, 2, 3, 4] as const).map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => setCurrentStep(step)}
                className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                  currentStep === step
                    ? 'bg-inter-blue text-on-inter-blue'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {step}
              </button>
            ))}
          </div>
        </div>

        {/* Step 1 */}
        {currentStep === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="md:col-span-2 flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Dirección de habitación actual
              </span>
              <input
                type="text"
                value={form.address}
                onChange={(e) => updateExpedienteForm({ address: e.target.value })}
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface focus:outline-none focus:border-inter-blue focus:ring-1 focus:ring-inter-blue"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Tipo de vivienda</span>
              <select
                value={form.housingType}
                onChange={(e) => updateExpedienteForm({ housingType: e.target.value })}
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
              >
                <option>Propia</option>
                <option>Alquilada</option>
                <option>Familiar</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Personas a tu cargo (Carga familiar)
              </span>
              <input
                type="number"
                min={0}
                value={form.dependents}
                onChange={(e) =>
                  updateExpedienteForm({ dependents: Math.max(0, Number(e.target.value) || 0) })
                }
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-mono text-mono-md text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Nivel académico</span>
              <select
                value={form.educationLevel}
                onChange={(e) => updateExpedienteForm({ educationLevel: e.target.value })}
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
              >
                <option>Universitario / Postgrado</option>
                <option>Técnico Superior</option>
                <option>Bachiller</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">Estado civil</span>
              <select
                value={form.maritalStatus}
                onChange={(e) => updateExpedienteForm({ maritalStatus: e.target.value })}
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
              >
                <option>Casado(a)</option>
                <option>Soltero(a)</option>
                <option>Unión estable</option>
              </select>
            </label>
          </div>
        )}

        {/* Step 2 */}
        {currentStep === 2 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                ¿A qué te dedicas? (Profesión / Ocupación)
              </span>
              <input
                type="text"
                value={form.occupation}
                onChange={(e) => updateExpedienteForm({ occupation: e.target.value })}
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Empresa donde trabajas o negocio propio
              </span>
              <input
                type="text"
                value={form.companyName}
                onChange={(e) => updateExpedienteForm({ companyName: e.target.value })}
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Ingreso mensual aproximado (USD)
              </span>
              <input
                type="text"
                value={form.monthlyIncome}
                onChange={(e) => updateExpedienteForm({ monthlyIncome: e.target.value })}
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-mono text-mono-md text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface">
                Egresos mensuales aproximados (USD)
              </span>
              <input
                type="text"
                value={form.monthlyExpenses}
                onChange={(e) => updateExpedienteForm({ monthlyExpenses: e.target.value })}
                className="rounded border border-outline bg-surface px-3.5 py-2.5 font-mono text-mono-md text-on-surface"
              />
            </label>
          </div>
        )}

        {/* Step 3: Natural vs Jurídica */}
        {currentStep === 3 &&
          (isJuridica ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Razón Social y RIF Corporativo
                </span>
                <input
                  type="text"
                  value={form.businessName}
                  onChange={(e) => updateExpedienteForm({ businessName: e.target.value })}
                  className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Registro Mercantil (Tomo y Circunscripción)
                </span>
                <input
                  type="text"
                  value={form.mercantileRegistry}
                  onChange={(e) => updateExpedienteForm({ mercantileRegistry: e.target.value })}
                  className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Representante Legal / Junta Directiva
                </span>
                <input
                  type="text"
                  value={form.legalRepresentative}
                  onChange={(e) => updateExpedienteForm({ legalRepresentative: e.target.value })}
                  className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Proveedores Principales y Banco Corporativo
                </span>
                <input
                  type="text"
                  value={form.suppliersInfo}
                  onChange={(e) => updateExpedienteForm({ suppliersInfo: e.target.value })}
                  className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Referencia personal 1 (Nombre y teléfono)
                </span>
                <input
                  type="text"
                  value={form.refPersonal1}
                  onChange={(e) => updateExpedienteForm({ refPersonal1: e.target.value })}
                  className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Referencia personal 2 (Nombre y teléfono)
                </span>
                <input
                  type="text"
                  value={form.refPersonal2}
                  onChange={(e) => updateExpedienteForm({ refPersonal2: e.target.value })}
                  className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Banco principal y tipo de cuenta
                </span>
                <input
                  type="text"
                  value={form.primaryBank}
                  onChange={(e) => updateExpedienteForm({ primaryBank: e.target.value })}
                  className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  Cónyuge (Nombre y cédula, si aplica)
                </span>
                <input
                  type="text"
                  value={form.spouseInfo}
                  onChange={(e) => updateExpedienteForm({ spouseInfo: e.target.value })}
                  className="rounded border border-outline bg-surface px-3.5 py-2.5 font-body text-body-md text-on-surface"
                />
              </label>
            </div>
          ))}

        {/* Step 4: Digital Signature & Declaration */}
        {currentStep === 4 && (
          <div className="flex flex-col gap-4">
            <div className="bg-surface-low border border-outline-variant rounded p-4 flex flex-col gap-2">
              <h3 className="font-title text-title-md text-on-surface">
                Validación Final (Origen Lícito de Fondos y Autorización Crediticia)
              </h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Con tu firma digital confirmas que tus fondos provienen de actividades lícitas y
                autorizas a JAC Motors Venezuela / Corporación BEL (Auto Partes Lara C.A.) a
                generar y verificar tus planillas oficiales de solicitud de crédito y Conoce a tu
                Cliente junto con los recaudos consignados.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">
                  Firma táctil / digital en pantalla
                </span>
                <button
                  type="button"
                  onClick={handleClearSignature}
                  className="font-label text-label-md text-inter-blue hover:underline cursor-pointer"
                >
                  Limpiar firma
                </button>
              </div>
              <canvas
                ref={canvasRef}
                width={640}
                height={144}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className="w-full h-36 bg-surface-low border border-dashed border-outline rounded cursor-crosshair touch-none"
              />
            </div>
          </div>
        )}

        {/* Wizard Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-outline-variant">
          <button
            type="button"
            disabled={currentStep === 1}
            onClick={() => setCurrentStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
            className="px-4 py-2.5 rounded border border-outline-variant bg-surface text-on-surface font-label text-label-lg hover:bg-surface-low disabled:opacity-40 cursor-pointer"
          >
            Anterior
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-4 py-2.5 rounded border border-outline-variant bg-surface text-on-surface font-label text-label-lg hover:bg-surface-low cursor-pointer"
            >
              Guardar Borrador
            </button>
            {currentStep < 4 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s))}
                className="px-5 py-2.5 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white font-bold text-sm shadow-md cursor-pointer transition-all"
              >
                Continuar
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitExpediente}
                className="px-6 py-2.5 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white font-bold text-sm shadow-md cursor-pointer transition-all"
              >
                Finalizar y Enviar
              </button>
            )}
          </div>
        </div>

        {/* Success Banner */}
        {state.expedienteSubmitted && (
          <div
            ref={successBannerRef}
            className="rounded-md bg-success-container/60 border border-success p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <span
                className="material-symbols-outlined material-symbols-filled text-success text-headline-sm shrink-0"
                aria-hidden="true"
              >
                check_circle
              </span>
              <div>
                <p className="font-title text-title-md text-on-success-container">
                  ¡Expediente enviado a JAC Motors Venezuela!
                </p>
                <p className="font-body text-body-md text-on-success-container/90">
                  Tus planillas oficiales ya están en revisión. Puedes hacer seguimiento a tu
                  solicitud desde tu Estado de Cuenta.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('account-statement')}
              className="px-4 py-2 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white font-bold text-xs shrink-0 cursor-pointer"
            >
              Ver Estado de Cuenta
            </button>
          </div>
        )}
      </section>
    </PortalLayout>
  );
}
