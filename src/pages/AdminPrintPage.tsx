import { useState } from 'react';
import { AdminLoginGate } from '../components/AdminLoginGate';
import { useApp } from '../context/AppContext';
import { formatPeriodLabel } from '../data/initialData';

type SheetFilter = 'all' | 'colcfo' | 'pn' | 'pj';

export function AdminPrintPage() {
  const { state, navigate, adminSession, adminAuthChecking } = useApp();
  const [sheetFilter, setSheetFilter] = useState<SheetFilter>('all');

  if (adminAuthChecking) {
    return (
      <main className="min-h-screen jac-atmosphere-bg flex items-center justify-center p-6">
        <div className="rounded-2xl bg-white border border-gray-200 px-6 py-4 text-xs font-bold text-gray-600 shadow-sm">
          Verificando sesión administrativa...
        </div>
      </main>
    );
  }

  if (!adminSession) {
    return (
      <AdminLoginGate
        title="Planillas Oficiales JAC"
        subtitle="Inicia sesión como administrador para visualizar e imprimir formatos oficiales."
      />
    );
  }

  const dictamen = state.activeDictamen;
  const form = state.expedienteForm;
  const inicialAmount = (state.selectedPrice * (state.selectedInicialPct / 100)).toFixed(2);
  const planLabel = formatPeriodLabel(state.selectedFreq, state.selectedPeriods);

  const estatusMap: Record<'Aprobada' | 'Aplazada' | 'Negada', string> = {
    Aprobada: '☑ Aprobada ☐ Aplazada ☐ Negada',
    Aplazada: '☐ Aprobada ☑ Aplazada ☐ Negada',
    Negada: '☐ Aprobada ☐ Aplazada ☑ Negada',
  };

  return (
    <div className="bg-surface-low text-on-surface font-body min-h-screen flex flex-col">
      {/* Non-Printing Toolbar */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant print:hidden">
        <div className="max-w-6xl mx-auto px-4 md:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-outline-variant bg-surface text-on-surface hover:bg-surface-low font-label text-label-md cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>Volver a Admin</span>
            </button>
            <span className="font-headline text-headline-sm text-on-surface">
              Motor de Impresión Oficial
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Todos (3)' },
                { id: 'colcfo', label: 'COLCFO001' },
                { id: 'pn', label: 'Solicitud PN' },
                { id: 'pj', label: 'Solicitud PJ' },
              ] as const
            ).map((btn) => {
              const active = sheetFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setSheetFilter(btn.id)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#2898BA] text-white'
                      : 'border border-gray-200 bg-white text-gray-600 hover:text-[#11181C]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white font-bold text-xs shadow-sm cursor-pointer transition-all"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                print
              </span>
              <span>Imprimir / Guardar PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex flex-col gap-10">
        {/* FORMATO 1: CONOCE A TU CLIENTE (COLCFO001) */}
        {(sheetFilter === 'all' || sheetFilter === 'colcfo') && (
          <article className="print-sheet bg-surface border border-outline-variant p-6 md:p-8 flex flex-col gap-4 shadow-sm">
            <header className="border border-on-surface grid grid-cols-12">
              <div className="col-span-3 p-3 border-r border-on-surface flex flex-col justify-center">
                <span className="font-headline text-headline-sm text-[#2898BA]">JAC MOTORS</span>
                <span className="font-label text-label-sm text-on-surface">
                  CORPORACIÓN BEL / AUTO PARTES LARA C.A.
                </span>
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  RIF: J-30904657-8
                </span>
              </div>
              <div className="col-span-6 p-3 border-r border-on-surface text-center flex flex-col justify-center">
                <h1 className="font-headline text-title-md text-on-surface uppercase">
                  Conoce a tu Cliente: Persona Natural
                </h1>
                <p className="font-label text-label-sm text-on-surface-variant">
                  Gerencia de Control de Riesgos y Legitimación de Capitales
                </p>
              </div>
              <div className="col-span-3 p-3 font-mono text-mono-sm flex flex-col justify-center">
                <span>
                  Código: <strong>COLCFO001</strong>
                </span>
                <span>
                  Revisión: <strong>00</strong>
                </span>
                <span>Fecha: 24/12/2026</span>
              </div>
            </header>

            <table className="w-full border-collapse border border-on-surface text-body-md">
              <tbody>
                <tr className="bg-surface-container">
                  <th
                    colSpan={4}
                    className="border border-on-surface px-2.5 py-1.5 text-left font-label text-label-md"
                  >
                    1. IDENTIFICACIÓN DEL CLIENTE
                  </th>
                </tr>
                <tr>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1.5">
                    <strong>Nombres y Apellidos:</strong> {form.fullName}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1.5 font-mono text-mono-sm">
                    <strong>C.I. / RIF:</strong> {form.cedula}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1.5">
                    <strong>Lugar/Fecha:</strong> Barquisimeto, 24/12/2026
                  </td>
                </tr>
                <tr>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1.5">
                    <strong>Dirección:</strong> {form.address}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1.5 font-mono text-mono-sm">
                    <strong>Teléfono:</strong> {form.phone}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1.5">
                    <strong>Token VIP:</strong> {state.vipToken}
                  </td>
                </tr>
                <tr className="bg-surface-container">
                  <th
                    colSpan={4}
                    className="border border-on-surface px-2.5 py-1.5 text-left font-label text-label-md"
                  >
                    2. DATOS DEL CÓNYUGE Y APODERADO
                  </th>
                </tr>
                <tr>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1.5">
                    <strong>Cónyuge:</strong> {form.spouseInfo || 'No aplica'}
                  </td>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1.5">
                    <strong>Apoderado:</strong> ☑ No aplica (Actúa por cuenta propia)
                  </td>
                </tr>
                <tr className="bg-surface-container">
                  <th
                    colSpan={4}
                    className="border border-on-surface px-2.5 py-1.5 text-left font-label text-label-md"
                  >
                    3. INFORMACIÓN ECONÓMICO-FINANCIERA
                  </th>
                </tr>
                <tr>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1.5">
                    <strong>Condición:</strong> ☑ Dependencia Laboral &nbsp; ☐ Negocio Propio
                  </td>
                  <td className="border border-on-surface px-2.5 py-1.5">
                    <strong>Profesión:</strong> {form.occupation}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1.5 font-mono text-mono-sm">
                    <strong>Ingreso:</strong> {form.monthlyIncome}/mes
                  </td>
                </tr>
                <tr>
                  <td colSpan={4} className="border border-on-surface px-2.5 py-2">
                    <strong>4. DECLARACIÓN JURADA DE ORIGEN LÍCITO DE FONDOS:</strong> Declaro bajo
                    fe de juramento que los fondos utilizados para la adquisición del vehículo JAC
                    provienen de actividades lícitas, en cumplimiento de la normativa vigente contra
                    la Legitimación de Capitales.
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-12 border border-on-surface">
              <div className="col-span-8 p-4 border-r border-on-surface flex flex-col justify-between min-h-24 gap-2">
                <span className="font-label text-label-sm">
                  FIRMA DEL CLIENTE (Validada digitalmente • {state.vipToken})
                </span>
                {form.signatureDataUrl ? (
                  <img
                    src={form.signatureDataUrl}
                    alt="Firma digital del cliente"
                    className="h-14 object-contain object-left"
                  />
                ) : (
                  <div className="h-10" />
                )}
                <span className="font-mono text-mono-sm text-on-surface-variant pt-2 border-t border-outline">
                  {form.fullName} — {form.cedula}
                </span>
              </div>
              <div className="col-span-4 p-4 flex flex-col justify-between items-center min-h-24">
                <span className="font-label text-label-sm">HUELLA DACTILAR</span>
                <div className="w-16 h-16 border border-dashed border-outline rounded" />
              </div>
            </div>

            <footer className="grid grid-cols-4 border border-on-surface text-label-sm">
              <div className="p-2 border-r border-on-surface">
                <strong>Atendido por:</strong>
                <br />
                Ejecutivo VIP JAC
              </div>
              <div className="p-2 border-r border-on-surface">
                <strong>Elaborado por:</strong>
                <br />
                Sistema Digital
              </div>
              <div className="p-2 border-r border-on-surface">
                <strong>Revisado por:</strong>
                <br />
                Oficial Compliance
              </div>
              <div className="p-2">
                <strong>Aprobado por:</strong>
                <br />
                Gerencia General
              </div>
            </footer>
          </article>
        )}

        {/* FORMATO 2: SOLICITUD DE CRÉDITO PERSONA NATURAL */}
        {(sheetFilter === 'all' || sheetFilter === 'pn') && (
          <article className="print-sheet bg-surface border border-outline-variant p-6 md:p-8 flex flex-col gap-4 shadow-sm">
            <header className="border border-on-surface p-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-title-md text-on-surface uppercase">
                  Solicitud de Crédito — Persona Natural
                </h2>
                <p className="font-label text-label-sm text-on-surface-variant">
                  JAC Motors Venezuela / Corporación BEL (Página 1 y 2 consolidadas)
                </p>
              </div>
              <span className="font-mono text-mono-sm shrink-0">SOL-JAC-PN-2026-8492</span>
            </header>

            <table className="w-full border-collapse border border-on-surface text-body-md">
              <tbody>
                <tr className="bg-surface-container">
                  <th
                    colSpan={4}
                    className="border border-on-surface px-2.5 py-1 text-left font-label text-label-md"
                  >
                    DATOS DEL PRÉSTAMO Y SOLICITANTE
                  </th>
                </tr>
                <tr>
                  <td className="border border-on-surface px-2.5 py-1">
                    <strong>Vehículo:</strong> {state.selectedModel}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1 font-mono text-mono-sm">
                    <strong>Precio:</strong> $
                    {state.selectedPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1">
                    <strong>Inicial:</strong> {state.selectedInicialPct}% (${inicialAmount})
                  </td>
                  <td className="border border-on-surface px-2.5 py-1">
                    <strong>Plazo:</strong> {planLabel}
                  </td>
                </tr>
                <tr>
                  <td className="border border-on-surface px-2.5 py-1">
                    <strong>Vivienda:</strong> ☑ {form.housingType}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1">
                    <strong>Carga Familiar:</strong> {form.dependents}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1">
                    <strong>Nivel:</strong> {form.educationLevel}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1">
                    <strong>Estado Civil:</strong> {form.maritalStatus}
                  </td>
                </tr>
                <tr className="bg-surface-container">
                  <th
                    colSpan={4}
                    className="border border-on-surface px-2.5 py-1 text-left font-label text-label-md"
                  >
                    REFERENCIAS PERSONALES, BANCARIAS Y BALANCE MENSUAL
                  </th>
                </tr>
                <tr>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1">
                    <strong>Ref. Personales:</strong> {form.refPersonal1}; {form.refPersonal2}
                  </td>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1">
                    <strong>Ref. Bancarias:</strong> {form.primaryBank}
                  </td>
                </tr>
                <tr>
                  <td className="border border-on-surface px-2.5 py-1 font-mono text-mono-sm">
                    <strong>Ingresos:</strong> {form.monthlyIncome}/mes
                  </td>
                  <td className="border border-on-surface px-2.5 py-1 font-mono text-mono-sm">
                    <strong>Egresos:</strong> {form.monthlyExpenses}/mes
                  </td>
                  <td className="border border-on-surface px-2.5 py-1 font-mono text-mono-sm">
                    <strong>Activos:</strong> $42,500
                  </td>
                  <td className="border border-on-surface px-2.5 py-1 font-mono text-mono-sm">
                    <strong>Patrimonio:</strong> $38,200
                  </td>
                </tr>
                <tr>
                  <td colSpan={4} className="border border-on-surface px-2.5 py-2 text-label-sm">
                    <strong>AUTORIZACIÓN CREDITICIA:</strong> Autorizo a JAC Motors Venezuela /
                    Corporación BEL (Auto Partes Lara C.A.) a verificar la información suministrada
                    y consultar mi historial crediticio.
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Recuadro USO EXCLUSIVO DE CORPORACIÓN BEL / JAC MOTORS */}
            <div className="border-2 border-on-surface p-3 flex flex-col gap-2 bg-surface-low">
              <div className="flex items-center justify-between border-b border-on-surface pb-1">
                <span className="font-headline text-label-md uppercase">
                  USO EXCLUSIVO DE JAC MOTORS VENEZUELA / CORPORACIÓN BEL
                </span>
                <span className="font-mono text-mono-sm">Fecha: 24/12/2026</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-body-md">
                <div>
                  <strong>Estatus:</strong>{' '}
                  <span className="font-semibold">
                    {estatusMap[dictamen.estatus] || estatusMap.Aprobada}
                  </span>
                </div>
                <div className="font-mono text-mono-sm">
                  <strong>Monto:</strong> <span>{dictamen.monto}</span>
                </div>
                <div>
                  <strong>Plazo:</strong> <span>{dictamen.plazo}</span>
                </div>
              </div>
              <div className="text-body-md">
                <strong>Observaciones:</strong> <span>{dictamen.obs}</span>
              </div>
            </div>
          </article>
        )}

        {/* FORMATO 3: SOLICITUD DE CRÉDITO PERSONA JURÍDICA */}
        {(sheetFilter === 'all' || sheetFilter === 'pj') && (
          <article className="print-sheet bg-surface border border-outline-variant p-6 md:p-8 flex flex-col gap-4 shadow-sm">
            <header className="border border-on-surface p-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-title-md text-on-surface uppercase">
                  Solicitud de Crédito — Persona Jurídica
                </h2>
                <p className="font-label text-label-sm text-on-surface-variant">
                  JAC Motors Venezuela / Corporación BEL (Formato Corporativo &amp; Flotas)
                </p>
              </div>
              <span className="font-mono text-mono-sm shrink-0">SOL-JAC-PJ-2026-9100</span>
            </header>

            <table className="w-full border-collapse border border-on-surface text-body-md">
              <tbody>
                <tr className="bg-surface-container">
                  <th
                    colSpan={4}
                    className="border border-on-surface px-2.5 py-1 text-left font-label text-label-md"
                  >
                    IDENTIFICACIÓN DE LA EMPRESA Y REGISTRO
                  </th>
                </tr>
                <tr>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1">
                    <strong>Razón Social:</strong> {form.businessName || 'Inversiones Lara C.A.'}
                  </td>
                  <td className="border border-on-surface px-2.5 py-1 font-mono text-mono-sm">
                    <strong>RIF:</strong> J-40129384-1
                  </td>
                  <td className="border border-on-surface px-2.5 py-1">
                    <strong>Registro:</strong> {form.mercantileRegistry || 'Tomo 14-A Reg. Merc. II'}
                  </td>
                </tr>
                <tr>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1">
                    <strong>Bienes Inmuebles:</strong> Galpón y Local Comercial Propio
                  </td>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1">
                    <strong>Proveedores Principales:</strong>{' '}
                    {form.suppliersInfo || 'Distribuidora Occidente, Logística Centroccidente'}
                  </td>
                </tr>
                <tr>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1">
                    <strong>Representante / Junta:</strong>{' '}
                    {form.legalRepresentative || 'C. Mendoza (60%), L. Pérez (40%)'}
                  </td>
                  <td colSpan={2} className="border border-on-surface px-2.5 py-1">
                    <strong>Ref. Bancarias / Operaciones:</strong> Inter Corporativo • Sin mora
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="border-2 border-on-surface p-3 flex flex-col gap-2 bg-surface-low">
              <div className="flex items-center justify-between border-b border-on-surface pb-1">
                <span className="font-headline text-label-md uppercase">
                  USO EXCLUSIVO DE JAC MOTORS VENEZUELA / CORPORACIÓN BEL
                </span>
                <span className="font-mono text-mono-sm">Fecha: 24/12/2026</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-body-md">
                <div>
                  <strong>Estatus:</strong> ☐ Aprobada ☑ Aplazada ☐ Negada
                </div>
                <div className="font-mono text-mono-sm">
                  <strong>Monto:</strong> $41,500.00
                </div>
                <div>
                  <strong>Plazo:</strong> 30 Meses (CrediJAC)
                </div>
              </div>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
