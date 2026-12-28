import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { JacLogo } from './JacLogo';
import { PortalLayout } from './PortalLayout';

interface AdminLoginGateProps {
  title?: string;
  subtitle?: string;
}

export function AdminLoginGate({
  title = 'Acceso al Panel de Administración',
  subtitle = 'Área exclusiva para administradores autorizados de JAC Motors Venezuela.',
}: AdminLoginGateProps) {
  const { loginAdmin, navigate } = useApp();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockedSeconds, setLockedSeconds] = useState<number>(0);

  useEffect(() => {
    if (lockedSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockedSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockedSeconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || lockedSeconds > 0) return;

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await loginAdmin(username, password, remember);
      if (!res.ok) {
        setErrorMsg(res.error || 'Usuario o contraseña incorrectos.');
        if (res.lockedSeconds && res.lockedSeconds > 0) {
          setLockedSeconds(res.lockedSeconds);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout activeRoute="admin" bgClass="jac-atmosphere-bg" maxWidthClass="max-w-5xl">
      <div className="w-full py-4 sm:py-8 flex items-center justify-center">
        <div className="w-full max-w-[920px] grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-gray-200/80 bg-white shadow-[0_26px_65px_-28px_rgba(10,22,40,0.45)]">
          {/* Left Executive Brand & Security Panel */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#0A1628] via-[#122943] to-[#1A4361] text-white p-7 sm:p-9 flex flex-col justify-between gap-6 relative overflow-hidden dark-keep-light">
            <div
              className="pointer-events-none absolute -right-20 -bottom-20 w-64 h-64 rounded-full bg-[#2898BA]/20 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -left-12 -top-12 w-44 h-44 rounded-full bg-[#C5A467]/15 blur-2xl"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <JacLogo variant="white" size="sm" />
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C5A467]/20 border border-[#C5A467]/45 text-[#F7E8C8] text-[10px] font-extrabold uppercase tracking-wider">
                  <Lock className="w-3 h-3" />
                  Restringido
                </span>
              </div>

              <div className="h-px bg-gradient-to-r from-[#C5A467]/60 via-white/15 to-transparent" />

              <div className="flex flex-col gap-2">
                <span className="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-[#67D4F2]">
                  CONTROL ADMINISTRATIVO B2B
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight leading-snug text-white">
                  {title}
                </h1>
                <p className="text-xs sm:text-sm text-sky-100/80 leading-relaxed">{subtitle}</p>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                {[
                  {
                    icon: ShieldCheck,
                    text: 'Gestión protegida de catálogo, fichas técnicas y tarifas de los 7 planes oficiales.',
                  },
                  {
                    icon: KeyRound,
                    text: 'Sesión cifrada con bloqueo automático ante intentos fallidos.',
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 rounded-2xl bg-white/[0.06] border border-white/10 p-3"
                    >
                      <Icon className="w-4 h-4 text-[#DFC48F] shrink-0 mt-0.5" />
                      <span className="text-[11.5px] text-slate-200/90 leading-snug">
                        {item.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 pt-4 border-t border-white/10 flex flex-col gap-2">
              <p className="text-[11px] text-slate-300/85 leading-snug">
                ¿Solo necesitas consultar vehículos o simular cuotas? El{' '}
                <strong className="text-white">Catálogo JAC</strong> y el{' '}
                <strong className="text-white">Simulador Multi-Plan</strong> siguen siendo de acceso
                libre.
              </p>
              <button
                type="button"
                onClick={() => navigate('shop')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-extrabold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Volver al Catálogo JAC</span>
              </button>
            </div>
          </div>

          {/* Right Credentials Form */}
          <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center bg-white">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-2xl bg-[#2898BA]/12 border border-[#2898BA]/30 flex items-center justify-center text-[#2898BA]">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#11181C] tracking-tight">
                  Iniciar Sesión de Administrador
                </h2>
                <p className="text-xs text-gray-500">
                  Introduce tus credenciales corporativas autorizadas para continuar.
                </p>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-2xl border border-red-200 bg-red-50 dark:bg-red-500/15 dark:border-red-400/35 px-4 py-3 flex items-start gap-2.5 text-xs font-bold text-red-700 dark:text-red-300 jac-fade-up"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-0.5">
                  <span>{errorMsg}</span>
                  {lockedSeconds > 0 && (
                    <span className="font-mono text-[11px] opacity-90">
                      Desbloqueo automático en {lockedSeconds} segundos...
                    </span>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-extrabold text-[#11181C]">
                  Usuario o Correo Corporativo
                </span>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    autoFocus
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={submitting || lockedSeconds > 0}
                    placeholder="Ej. admin o admin@jacvenezuela.com"
                    className="w-full rounded-xl border border-gray-200 bg-[#f8fafc] pl-10 pr-4 py-3 text-sm font-medium text-[#11181C] focus:outline-none focus:border-[#2898BA] focus:ring-2 focus:ring-[#2898BA]/20 disabled:opacity-60 transition-all"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-extrabold text-[#11181C]">Contraseña</span>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting || lockedSeconds > 0}
                    placeholder="Ingresa tu contraseña administrativa"
                    className="w-full rounded-xl border border-gray-200 bg-[#f8fafc] pl-10 pr-11 py-3 text-sm font-medium text-[#11181C] focus:outline-none focus:border-[#2898BA] focus:ring-2 focus:ring-[#2898BA]/20 disabled:opacity-60 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-400 hover:text-[#2898BA] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#2898BA] cursor-pointer"
                />
                <span className="text-xs font-semibold text-gray-600">
                  Mantener sesión administrativa activa en este equipo (8 horas)
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || lockedSeconds > 0}
                className="mt-2 w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#2898BA] to-[#1B7FA1] hover:from-[#1B7FA1] hover:to-[#156581] text-white text-sm font-extrabold shadow-[0_12px_26px_-10px_rgba(40,152,186,0.7)] disabled:opacity-55 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Verificando credenciales...'
                    : lockedSeconds > 0
                      ? `Bloqueado (${lockedSeconds}s)`
                      : 'Ingresar al Panel Admin'}
                </span>
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500">
              <span>Seguridad JAC Motors Venezuela · Acceso Auditado</span>
              <span className="font-mono text-[10.5px] text-gray-400">Sesión máx. 8h</span>
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
