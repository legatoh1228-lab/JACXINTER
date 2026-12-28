import React, { useMemo, useState } from 'react';
import { Calendar, Check, Copy, Landmark, Printer } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { useApp } from '../context/AppContext';
import { formatBs, formatFrequencyTitle } from '../data/initialData';
import { PaymentRecord } from '../types';

const OFFICIAL_PAYMENT_ACCOUNTS = [
  {
    id: 'pagomovil',
    title: 'Pago Móvil Corporativo',
    bank: 'Banesco (0134)',
    detail: 'RIF: J-30904657-8 · Tel: 0414-555-8000',
    copyValue: '0134 J309046578 04145558000',
  },
  {
    id: 'transfer',
    title: 'Transferencia Nacional',
    bank: 'Banesco Cta. Corriente',
    detail: '0134-0034-21-0341098422 · Auto Partes Lara C.A.',
    copyValue: '01340034210341098422',
  },
  {
    id: 'zelle',
    title: 'Zelle / Divisas',
    bank: 'Tesorería Corporación BEL',
    detail: 'pagosvip@jacvenezuela.com · Indicar Token VIP en memo',
    copyValue: 'pagosvip@jacvenezuela.com',
  },
];

export function AccountStatementPage() {
  const { state, navigate, reportPayment } = useApp();

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payMethod, setPayMethod] = useState('Transferencia Bancaria');
  const [payRef, setPayRef] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);
  const [tableTab, setTableTab] = useState<'history' | 'schedule'>('history');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyAccount = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const projectedSchedule = useMemo(() => {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const total = Math.max(6, Math.min(36, state.selectedPeriods));
    const list: { num: number; label: string; dueDate: string; amount: number; status: string }[] = [];
    for (let i = 1; i <= total; i++) {
      const mIdx = (9 + i) % 12;
      const yr = 2026 + Math.floor((9 + i) / 12);
      const existing = state.payments[i];
      list.push({
        num: i,
        label: `Cuota #${String(i).padStart(2, '0')} / ${total}`,
        dueDate: `15 ${months[mIdx]} ${yr}`,
        amount: existing?.amountUsd ?? state.selectedQuota,
        status: existing?.status ?? 'Programada',
      });
    }
    return list;
  }, [state.payments, state.selectedPeriods, state.selectedQuota]);

  const financials = useMemo(() => {
    const paidRows = state.payments.filter((p) => p.status === 'Pagada');
    const reviewRows = state.payments.filter((p) => p.status === 'En revisión');
    const totalPaid =
      paidRows.reduce((acc, row) => acc + row.amountUsd, 0) +
      reviewRows.reduce((acc, row) => acc + row.amountUsd, 0);
    const totalAmount = state.selectedPrice;
    const balance = Math.max(0, totalAmount - totalPaid);
    const pct = Math.min(100, Math.round((totalPaid / Math.max(1, totalAmount)) * 100));
    const remainingCount = Math.max(0, Math.ceil(balance / Math.max(1, state.selectedQuota)));
    return {
      totalPaid,
      balance,
      pct,
      remainingCount,
      paidCount: Math.max(0, paidRows.length + reviewRows.length - 1),
    };
  }, [state.payments, state.selectedPrice, state.selectedQuota]);

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    reportPayment(payMethod, payRef || '00482910', state.selectedQuota);
    setPayRef('');
    setPayModalOpen(false);
  };

  const handleDownloadReceiptFile = (record: PaymentRecord) => {
    const content = [
      'JAC MOTORS VENEZUELA / CORPORACIÓN BEL (AUTO PARTES LARA C.A.) × CLUB INTER VIP',
      'COMPROBANTE OFICIAL DE PAGO',
      '===========================================================',
      `Recibo N°: ${record.receiptCode ?? 'REC-JAC-VIP'}`,
      `Contrato: #JAC-2026-8492`,
      `Titular: ${state.clientName} (${state.clientCedula})`,
      `Token VIP: ${state.vipToken}`,
      `Vehículo: ${state.selectedModel}`,
      `Concepto: ${record.installmentLabel}`,
      `Fecha: ${record.date}`,
      `Monto: $${record.amountUsd.toFixed(2)} / ${record.amountBs}`,
      `Método: ${record.method}`,
      `Estatus: ${record.status}`,
      '===========================================================',
      'Documento emitido digitalmente por JAC Motors Venezuela.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${record.receiptCode ?? 'recibo'}_JAC_VIP.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const statusBadge = (status: PaymentRecord['status']) => {
    if (status === 'Pagada') {
      return 'bg-success-container text-on-success-container';
    }
    if (status === 'En revisión') {
      return 'bg-warning-container text-on-warning-container';
    }
    return 'bg-surface-container text-on-surface';
  };

  if (!state.vipVerified) {
    return (
      <PortalLayout activeRoute="account-statement" maxWidthClass="max-w-3xl">
        <section className="bg-white border border-gray-100 shadow-sm rounded-2xl p-8 md:p-10 text-center flex flex-col items-center gap-4 my-6">
          <span className="w-14 h-14 rounded-2xl bg-[#2898BA]/10 text-[#2898BA] flex items-center justify-center">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
              lock
            </span>
          </span>
          <h1 className="font-headline text-headline-md text-[#11181C]">
            Inicia sesión para ver tu Estado de Cuenta
          </h1>
          <p className="font-body text-body-lg text-gray-500 max-w-md text-pretty">
            Consulta tus cuotas, saldo pendiente, reportes de pago y recibos oficiales ingresando
            con tu cuenta Club Inter VIP.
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
    <PortalLayout activeRoute="account-statement">
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-inter-cyan-container text-on-inter-cyan-container font-label text-label-sm">
              Cuenta VIP Activa
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              Contrato #JAC-2026-8492
            </span>
          </div>
          <h1 className="font-headline text-headline-md md:text-headline-lg text-on-surface">
            Estado de Cuenta
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:border-[#2898BA] hover:text-[#2898BA] text-gray-700 font-bold text-xs shadow-2xs transition-all cursor-pointer print:hidden"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Estado</span>
          </button>
          <button
            type="button"
            onClick={() => setPayModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white font-bold text-sm shadow-md transition-all cursor-pointer print:hidden"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add_card
            </span>
            <span>Reportar Pago</span>
          </button>
        </div>
      </section>

      {/* 5 Summary Cards */}
      <section
        aria-label="Resumen financiero"
        className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4 items-stretch"
      >
        <article className="bg-white border border-gray-100 shadow-sm rounded-2xl p-4 md:p-5 flex flex-col justify-between gap-1.5">
          <span className="font-label text-label-sm md:text-label-md text-on-surface-variant">
            Vehículo en Trámite
          </span>
          <p className="font-headline text-title-md md:text-headline-sm text-on-surface">
            {state.selectedModel}
          </p>
          <span className="font-body text-label-sm md:text-body-md text-inter-blue">
            Plan {formatFrequencyTitle(state.selectedFreq)} ({state.selectedPeriods})
          </span>
        </article>

        <article className="bg-white border border-gray-100 shadow-sm rounded-2xl p-4 md:p-5 flex flex-col justify-between gap-1.5">
          <span className="font-label text-label-sm md:text-label-md text-on-surface-variant">
            Monto Financiado
          </span>
          <p className="font-headline text-headline-sm md:text-headline-md text-on-surface tabular-nums">
            ${state.selectedPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <span className="font-body text-label-sm md:text-body-md text-on-surface-variant">
            Precio congelado
          </span>
        </article>

        <article className="bg-white border border-gray-100 shadow-sm rounded-2xl p-4 md:p-5 flex flex-col justify-between gap-1.5">
          <span className="font-label text-label-sm md:text-label-md text-on-surface-variant">
            Total Abonado
          </span>
          <p className="font-headline text-headline-sm md:text-headline-md text-success tabular-nums">
            ${financials.totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="font-body text-label-sm md:text-body-md text-on-surface-variant">
            Inicial + {financials.paidCount} cuotas
          </span>
        </article>

        <article className="bg-white border border-gray-100 shadow-sm rounded-2xl p-4 md:p-5 flex flex-col justify-between gap-1.5">
          <span className="font-label text-label-sm md:text-label-md text-on-surface-variant">
            Saldo Pendiente
          </span>
          <p className="font-headline text-headline-sm md:text-headline-md text-jac-red tabular-nums">
            ${financials.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <span className="font-body text-label-sm md:text-body-md text-on-surface-variant">
            {financials.remainingCount} cuotas restantes
          </span>
        </article>

        <article className="col-span-2 lg:col-span-1 bg-white border border-gray-100 shadow-sm rounded-2xl p-4 md:p-5 flex flex-col justify-between gap-1.5">
          <span className="font-label text-label-sm md:text-label-md text-on-surface-variant">
            Próximo Pago
          </span>
          <p className="font-headline text-title-md md:text-headline-sm text-on-surface tabular-nums">
            15 Ene 2027
          </p>
          <span className="font-mono text-mono-md text-inter-blue tabular-nums">
            ${state.selectedQuota.toFixed(2)}
          </span>
        </article>
      </section>

      {/* Visual Progress Bar */}
      <section className="bg-white border border-gray-100 shadow-sm rounded-2xl p-5 md:p-6 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-title text-title-md text-on-surface">
              Progreso hacia la entrega y liquidación de tu {state.selectedModel}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Concesionario de retiro asignado: {state.selectedOficina}
            </p>
          </div>
          <span className="font-headline text-headline-sm text-inter-blue tabular-nums">
            {financials.pct}% completado
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden">
          <div
            className="h-full bg-inter-blue rounded-full transition-all duration-300"
            style={{ width: `${financials.pct}%` }}
          />
        </div>
      </section>

      {/* Official Payment Accounts Executive Card */}
      <section className="bg-white border border-gray-200/80 shadow-sm rounded-2xl p-5 flex flex-col gap-3.5 print:hidden">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-[#2898BA]" />
          <h2 className="text-sm font-extrabold text-[#11181C]">
            Cuentas Oficiales de Pago — JAC Motors Venezuela (Corporación BEL)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {OFFICIAL_PAYMENT_ACCOUNTS.map((acc) => {
            const isCopied = copiedId === acc.id;
            return (
              <div
                key={acc.id}
                className="rounded-xl border border-gray-200/80 bg-[#f9fafb] p-3.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#2898BA] block">
                    {acc.title}
                  </span>
                  <p className="text-xs font-bold text-[#11181C] mt-0.5">{acc.bank}</p>
                  <p className="font-mono text-[11px] text-gray-500 mt-0.5 break-all">
                    {acc.detail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyAccount(acc.id, acc.copyValue)}
                  className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg border border-gray-200 bg-white hover:border-[#2898BA] hover:text-[#2898BA] text-[11px] font-bold text-gray-600 transition-colors cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar datos</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tab Switcher: Historial vs Cronograma Proyectado */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="inline-flex rounded-xl bg-white border border-gray-200 p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setTableTab('history')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tableTab === 'history'
                ? 'bg-[#2898BA] text-white'
                : 'text-gray-600 hover:text-[#11181C]'
            }`}
          >
            Historial y Recibos ({state.payments.length})
          </button>
          <button
            type="button"
            onClick={() => setTableTab('schedule')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              tableTab === 'schedule'
                ? 'bg-[#2F4E6E] text-white'
                : 'text-gray-600 hover:text-[#11181C]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Cronograma Completo ({projectedSchedule.length} cuotas)</span>
          </button>
        </div>
      </div>

      {/* Installments Table or Projected Schedule */}
      {tableTab === 'schedule' ? (
        <section
          aria-label="Cronograma completo de amortización"
          className="bg-white border border-gray-100 shadow-sm rounded-2xl overflow-x-auto"
        >
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead className="bg-surface-low border-b border-outline-variant">
              <tr>
                <th className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                  Cuota
                </th>
                <th className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                  Vencimiento Estimado
                </th>
                <th className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                  Monto USD
                </th>
                <th className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                  Ref. Bolívares (BCV)
                </th>
                <th className="px-5 py-3.5 font-label text-label-md text-on-surface-variant text-right">
                  Estatus
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {projectedSchedule.map((row) => (
                <tr key={row.num} className="hover:bg-surface-low">
                  <td className="px-5 py-3 font-mono text-mono-md text-on-surface">{row.label}</td>
                  <td className="px-5 py-3 text-body-md text-on-surface-variant tabular-nums">
                    {row.dueDate}
                  </td>
                  <td className="px-5 py-3 font-mono font-bold text-on-surface tabular-nums">
                    ${row.amount.toFixed(2)}
                  </td>
                  <td className="px-5 py-3 text-body-md text-on-surface-variant tabular-nums">
                    {formatBs(row.amount)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                        row.status === 'Pagada'
                          ? 'bg-success-container text-on-success-container'
                          : row.status === 'En revisión'
                            ? 'bg-warning-container text-on-warning-container'
                            : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
      <section
        aria-label="Historial de cuotas y pagos"
        className="bg-white border border-gray-100 shadow-sm rounded-2xl overflow-x-auto"
      >
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead className="bg-surface-low border-b border-outline-variant">
            <tr>
              <th scope="col" className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                N° de Cuota
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                Fecha
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                Monto (USD / Bs)
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                Método
              </th>
              <th scope="col" className="px-5 py-3.5 font-label text-label-md text-on-surface-variant">
                Estatus
              </th>
              <th
                scope="col"
                className="px-5 py-3.5 font-label text-label-md text-on-surface-variant text-right"
              >
                Acción
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {state.payments.map((payment) => (
              <tr
                key={payment.id}
                className={`hover:bg-surface-low ${
                  payment.date === 'Hoy' ? 'bg-inter-cyan-container/20' : ''
                }`}
              >
                <td className="px-5 py-3.5 font-mono text-mono-md text-on-surface">
                  {payment.installmentLabel}
                </td>
                <td className="px-5 py-3.5 font-body text-body-md text-on-surface-variant tabular-nums">
                  {payment.date}
                </td>
                <td className="px-5 py-3.5 font-body text-body-md text-on-surface tabular-nums">
                  ${payment.amountUsd.toFixed(2)} / {payment.amountBs}
                </td>
                <td className="px-5 py-3.5 font-body text-body-md text-on-surface-variant">
                  {payment.method}
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex px-2.5 py-0.5 rounded-full font-label text-label-md ${statusBadge(
                      payment.status,
                    )}`}
                  >
                    {payment.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  {payment.status === 'Pagada' ? (
                    <button
                      type="button"
                      onClick={() => setActiveReceipt(payment)}
                      className="font-label text-label-md text-inter-blue hover:underline cursor-pointer"
                    >
                      Descargar recibo
                    </button>
                  ) : payment.status === 'En revisión' ? (
                    <span className="font-body text-body-md text-on-surface-variant">
                      Ref. #{payment.reference ?? '904821'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPayModalOpen(true)}
                      className="px-3 py-1 rounded bg-inter-blue text-on-inter-blue font-label text-label-md hover:opacity-90 cursor-pointer"
                    >
                      Reportar pago
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      )}

      {/* Reportar Pago Modal */}
      {payModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-modal-title"
        >
          <form
            onSubmit={handleSubmitPayment}
            className="bg-white border border-gray-100 shadow-2xl rounded-2xl max-w-md w-full p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h2 id="pay-modal-title" className="font-headline text-headline-sm text-on-surface">
                Reportar Pago de Cuota
              </h2>
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                aria-label="Cerrar ventana"
                className="text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="bg-surface-low border border-outline-variant rounded p-3 flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface-variant">
                Cuota estimada ({state.selectedModel})
              </span>
              <span className="font-mono text-mono-md text-inter-blue tabular-nums">
                ${state.selectedQuota.toFixed(2)}
              </span>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Método de Pago</span>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="rounded border border-outline bg-surface px-3 py-2 font-body text-body-md text-on-surface focus:outline-none focus:border-inter-blue focus:ring-1 focus:ring-inter-blue"
              >
                <option>Transferencia Bancaria</option>
                <option>Pago Móvil Inter</option>
                <option>Zelle / Divisas</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">Número de Referencia</span>
              <input
                type="text"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Ej. 00482910"
                className="rounded border border-outline bg-surface px-3 py-2 font-mono text-mono-md text-on-surface focus:outline-none focus:border-inter-blue focus:ring-1 focus:ring-inter-blue"
              />
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white font-bold text-sm shadow-md cursor-pointer transition-all"
            >
              Enviar Comprobante
            </button>
          </form>
        </div>
      )}

      {/* Receipt Preview & Download Modal */}
      {activeReceipt && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
        >
          <div className="bg-white border border-gray-100 shadow-2xl rounded-2xl max-w-md w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <div>
                <span className="font-mono text-mono-sm text-inter-blue">
                  #{activeReceipt.receiptCode ?? 'REC-JAC-VIP'}
                </span>
                <h2 id="receipt-modal-title" className="font-headline text-headline-sm text-on-surface">
                  Recibo de Pago Oficial
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                aria-label="Cerrar recibo"
                className="text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="bg-surface-low border border-outline-variant rounded-md p-4 flex flex-col gap-2 text-body-md">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Titular:</span>
                <span className="font-medium text-on-surface">{state.clientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Concepto:</span>
                <span className="font-mono text-on-surface">{activeReceipt.installmentLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Fecha:</span>
                <span className="tabular-nums text-on-surface">{activeReceipt.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Método:</span>
                <span className="text-on-surface">{activeReceipt.method}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-outline-variant">
                <span className="font-label text-label-md text-on-surface">Monto Validado:</span>
                <span className="font-headline text-title-md text-success tabular-nums">
                  ${activeReceipt.amountUsd.toFixed(2)} ({activeReceipt.amountBs})
                </span>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="flex-1 py-2.5 rounded border border-outline-variant bg-surface text-on-surface font-label text-label-md hover:bg-surface-low cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => handleDownloadReceiptFile(activeReceipt)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded bg-inter-blue text-on-inter-blue font-label text-label-md hover:opacity-90 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  download
                </span>
                <span>Descargar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
