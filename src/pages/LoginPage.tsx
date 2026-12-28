import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ClubInterVipLogo, JacLogo } from '../components/JacLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useApp } from '../context/AppContext';

type DocType = 'V' | 'E' | 'J' | 'P';

function BackgroundMotifLayer() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.065]"
      viewBox="0 0 1440 620"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Left alloy wheel / steering ring */}
      <g stroke="#7dd3fc" strokeWidth="2.5">
        <circle cx="150" cy="150" r="88" />
        <circle cx="150" cy="150" r="56" strokeDasharray="10 10" />
        <circle cx="150" cy="150" r="16" />
        <line x1="150" y1="62" x2="150" y2="134" />
        <line x1="150" y1="166" x2="150" y2="238" />
        <line x1="62" y1="150" x2="134" y2="150" />
        <line x1="166" y1="150" x2="238" y2="150" />
      </g>

      {/* Top-left shield check */}
      <g stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M355 54 L405 74 V116 C405 148 383 172 355 184 C327 172 305 148 305 116 V74 L355 54 Z" />
        <path d="M336 118 L350 132 L378 102" />
      </g>

      {/* Center-top tachometer arc */}
      <g stroke="#5CC4E0" strokeWidth="2.2" strokeLinecap="round">
        <path d="M625 145 A105 105 0 0 1 815 145" />
        <path d="M655 145 A75 75 0 0 1 785 145" strokeDasharray="6 12" />
        <line x1="720" y1="145" x2="764" y2="96" />
        <circle cx="720" cy="145" r="8" />
      </g>

      {/* Top-right ignition key & badge */}
      <g stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="1075" cy="112" r="34" />
        <circle cx="1075" cy="112" r="12" />
        <path d="M1109 112 H1198 V132 M1168 112 V128" />
      </g>

      {/* Right aerodynamic speed chevrons */}
      <g stroke="#7dd3fc" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1260 190 L1300 230 L1260 270" />
        <path d="M1302 190 L1342 230 L1302 270" />
        <path d="M1344 190 L1384 230 L1344 270" />
      </g>

      {/* Lower-left card emblem */}
      <g stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="88" y="310" width="138" height="88" rx="18" />
        <line x1="88" y1="342" x2="226" y2="342" />
        <line x1="112" y1="368" x2="164" y2="368" />
      </g>

      {/* Lower-right hexagonal lug / torque icon */}
      <g stroke="#5CC4E0" strokeWidth="2.4" strokeLinejoin="round">
        <polygon points="1220,335 1272,365 1272,425 1220,455 1168,425 1168,365" />
        <circle cx="1220" cy="395" r="24" />
      </g>
    </svg>
  );
}

export function LoginPage() {
  const { navigate, validateVipToken, setAdminUser, state, theme } = useApp();
  const isDark = theme === 'dark';

  const [activeMode, setActiveMode] = useState<'vip' | 'admin'>('vip');
  const [vipInputMode, setVipInputMode] = useState<'cedula' | 'token'>('cedula');

  const [docType, setDocType] = useState<DocType>('V');
  const [docNumber, setDocNumber] = useState('');
  const [vipToken, setVipToken] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [feedback, setFeedback] = useState<{ message: string; isSuccess: boolean } | null>(null);

  const handleModeSwitch = (mode: 'vip' | 'admin') => {
    setActiveMode(mode);
    setFeedback(null);
  };

  const handleVipLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (vipInputMode === 'cedula') {
      const cleanedDigits = docNumber.replace(/[^\d]/g, '');
      if (cleanedDigits.length < 5) {
        setFeedback({
          message: 'Por favor ingresa un número de documento válido.',
          isSuccess: false,
        });
        return;
      }
      if (!acceptedPrivacy) {
        setFeedback({
          message: 'Debes aceptar la Política de Privacidad para continuar.',
          isSuccess: false,
        });
        return;
      }

      const formattedCedula = `${docType}-${docNumber.trim()}`;
      validateVipToken(formattedCedula);
    } else {
      if (!vipToken.trim()) {
        setFeedback({
          message: 'Por favor ingresa tu Token Único Club Inter VIP.',
          isSuccess: false,
        });
        return;
      }
      if (!acceptedPrivacy) {
        setFeedback({
          message: 'Debes aceptar la Política de Privacidad para continuar.',
          isSuccess: false,
        });
        return;
      }
      validateVipToken(vipToken.trim());
    }

    setFeedback({
      message: 'Identidad Club Inter VIP verificada. Bienvenido a JAC Motors Venezuela...',
      isSuccess: true,
    });
    setTimeout(() => {
      navigate('shop');
    }, 380);
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!adminEmail.trim() || !adminPassword.trim()) {
      setFeedback({
        message: 'Ingresa tu usuario corporativo y contraseña.',
        isSuccess: false,
      });
      return;
    }
    setAdminUser(adminEmail.trim());
    setFeedback({
      message: 'Credenciales verificadas. Ingresando al Panel Administrativo...',
      isSuccess: true,
    });
    setTimeout(() => {
      navigate('admin');
    }, 350);
  };

  const waSupportUrl = `https://wa.me/${state.siteConfig.whatsappNumber || '584120000001'
    }?text=Hola%20JAC%20Motors%20Venezuela%2C%20necesito%20ayuda%20para%20validar%20mi%20acceso%20Club%20Inter%20VIP.`;

  return (
    <main
      className={`relative min-h-screen w-full overflow-hidden flex flex-col text-white selection:bg-[#2898BA]/25 selection:text-[#11181C] transition-colors duration-300 ${
        isDark
          ? 'bg-gradient-to-b from-[#174a5e] via-[#0e2638] to-[#08111b]'
          : 'bg-gradient-to-b from-[#2898BA] via-[#2086A4] to-[#2F4E6E]'
      }`}
    >
      {/* Upper Deep Automotive Carbon Stage + Sweeping Asymmetric Curve into JAC Crimson */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[55%] min-h-[420px] sm:min-h-[440px] bg-[linear-gradient(155deg,#08111b_0%,#182f48_48%,#224666_100%)]">
        {/* Atmospheric JAC Crimson Spotlights */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 58% 54% at 50% 12%, rgba(40, 152, 186, 0.30) 0%, transparent 70%), radial-gradient(ellipse 40% 45% at 10% 80%, rgba(92, 196, 224, 0.16) 0%, transparent 65%), radial-gradient(ellipse 38% 40% at 92% 28%, rgba(255, 255, 255, 0.06) 0%, transparent 65%)',
          }}
        />
        <BackgroundMotifLayer />

        {/* Dynamic JAC Motors Sweeping Horizon Wave */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 150"
          preserveAspectRatio="none"
          className="absolute -bottom-[1px] left-0 w-full h-[76px] sm:h-[115px] md:h-[135px]"
        >
          {/* Subtle glowing crimson kinetic ribbon behind main curve */}
          <path
            d="M0,98 C340,22 720,8 1090,46 C1260,64 1370,84 1440,98 L1440,150 L0,150 Z"
            fill={isDark ? 'rgba(92, 196, 224, 0.14)' : 'rgba(200, 219, 221, 0.22)'}
          />
          {/* Primary vibrant JAC Crimson sweep */}
          <path
            d="M0,108 C380,26 820,16 1440,92 L1440,150 L0,150 Z"
            fill={isDark ? '#174a5e' : '#2898BA'}
          />
          {/* Crisp subtle highlight along the crest */}
          <path
            d="M0,108 C380,26 820,16 1440,92"
            fill="none"
            stroke="rgba(200, 219, 221, 0.45)"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Lower Ambient Glow Behind Card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%]"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(ellipse 65% 55% at 50% 20%, rgba(40, 152, 186, 0.16) 0%, transparent 68%)'
            : 'radial-gradient(ellipse 65% 55% at 50% 20%, rgba(200, 219, 221, 0.28) 0%, transparent 68%)',
        }}
      />

      {/* Discreet Top Bar */}
      <header className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-end gap-2.5">
        <ThemeToggle variant="glass" />
        <button
          type="button"
          onClick={() => handleModeSwitch(activeMode === 'vip' ? 'admin' : 'vip')}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 px-3.5 py-1.5 text-xs font-semibold text-sky-100 transition-colors cursor-pointer backdrop-blur-xs"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#5CC4E0]" />
          <span>{activeMode === 'vip' ? 'Acceso Administrativo' : 'Acceso Club Inter VIP'}</span>
        </button>
      </header>

      {/* Main Centered Content Stage */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-4 pb-10">
        {/* Co-branded Header & Welcome Copy */}
        <div className="w-full max-w-xl text-center flex flex-col items-center mb-8 sm:mb-9">
          {/* Club Inter VIP × JAC Motors Lockup */}
          <div className="flex items-center justify-center gap-4 sm:gap-6 mb-5">
            <ClubInterVipLogo size="lg" />
            <span
              aria-hidden="true"
              className="h-9 sm:h-11 w-px bg-gradient-to-b from-transparent via-sky-200/40 to-transparent"
            />
            <JacLogo variant="white" size="lg" showVenezuela />
          </div>

          {/* Alliance Micro Pill */}
          <div className="inline-flex items-center gap-2 rounded-full bg-[#C5A467]/20 border border-[#C5A467]/45 px-4 py-1 mb-4 backdrop-blur-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DFC48F] shadow-[0_0_8px_#DFC48F]" />
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#F7E8C8]">
              {activeMode === 'vip'
                ? 'Portal Exclusivo de Personal · Convenio Corporativo'
                : 'Gerencia y RRHH · JAC Motors Venezuela'}
            </span>
          </div>

          {activeMode === 'vip' ? (
            <>
              <h1 className="text-2xl sm:text-[34px] font-extrabold tracking-tight text-white leading-tight">
                Programa Ejecutivo de Movilidad
              </h1>
              <p className="text-lg sm:text-[22px] font-normal text-sky-100/95 tracking-tight mt-1.5">
                Beneficio exclusivo para nuestro personal
              </p>
              <p className="text-sm sm:text-[15px] text-sky-50/80 max-w-[460px] leading-relaxed mt-3">
                Ingresa tu cédula o ficha corporativa para acceder a tarifas preferenciales (−8%),
                financiamiento CrediJAC y opción de descuento directo por nómina.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl sm:text-[32px] font-extrabold tracking-tight text-white leading-tight">
                Panel Gerencial y RRHH
              </h1>
              <p className="text-lg sm:text-xl font-normal text-sky-100/90 mt-1.5">
                Administración del Convenio Corporativo
              </p>
              <p className="text-sm sm:text-[15px] text-sky-50/80 max-w-[430px] leading-relaxed mt-2.5">
                Gestiona expedientes de colaboradores, citas Test Drive, catálogo oficial y
                dictámenes de crédito.
              </p>
            </>
          )}
        </div>

        {/* Elevated White Card Overlapping the Horizon Wave */}
        <section
          aria-label={
            activeMode === 'vip'
              ? 'Validación de identidad Club Inter VIP'
              : 'Inicio de sesión administrativo'
          }
          className="w-full max-w-[530px] bg-white dark:bg-[#101d2c] text-[#11181C] dark:text-[#f0f6fa] rounded-[28px] shadow-[0_28px_70px_-18px_rgba(11,22,35,0.52)] ring-1 ring-white/70 dark:ring-[#253d58] px-6 sm:px-10 py-8 sm:py-9 flex flex-col gap-5 transition-colors duration-300"
        >
          {/* Feedback Banner */}
          {feedback && (
            <div
              role="status"
              className={`rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs sm:text-[13px] font-semibold ${feedback.isSuccess
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
                }`}
            >
              {feedback.isSuccess ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {activeMode === 'vip' ? (
            <form onSubmit={handleVipLogin} className="flex flex-col gap-6">
              {vipInputMode === 'cedula' ? (
                <div className="flex flex-col gap-2.5">
                  <div className="grid grid-cols-[112px_1fr] sm:grid-cols-[148px_1fr] gap-3.5">
                    {/* Document Type Selector */}
                    <div className="relative rounded-xl border border-gray-300/90 bg-gray-50/40 hover:border-gray-400 focus-within:bg-white focus-within:border-[#2898BA] focus-within:ring-4 focus-within:ring-[#2898BA]/12 px-3.5 pt-2 pb-2.5 transition-all">
                      <label
                        htmlFor="vip-doc-type"
                        className="block text-[11px] font-semibold text-gray-500 leading-tight mb-0.5"
                      >
                        Tipo doc.
                      </label>
                      <select
                        id="vip-doc-type"
                        value={docType}
                        onChange={(e) => setDocType(e.target.value as DocType)}
                        className="w-full appearance-none bg-transparent pr-6 text-[15px] font-bold text-[#11181C] focus:outline-none cursor-pointer"
                      >
                        <option value="V">V</option>
                        <option value="E">E</option>
                        <option value="J">J</option>
                        <option value="P">P</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 bottom-3 w-4 h-4 text-gray-500" />
                    </div>

                    {/* Document Number Input */}
                    <div className="rounded-xl border border-gray-300/90 bg-gray-50/40 hover:border-gray-400 focus-within:bg-white focus-within:border-[#2898BA] focus-within:ring-4 focus-within:ring-[#2898BA]/12 px-4 pt-2 pb-2.5 transition-all">
                      <label
                        htmlFor="vip-doc-number"
                        className="block text-[11px] font-semibold text-gray-500 leading-tight mb-0.5"
                      >
                        Número de documento
                      </label>
                      <input
                        id="vip-doc-number"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        required
                        value={docNumber}
                        onChange={(e) => setDocNumber(e.target.value)}
                        placeholder="Ej. 19.482.310"
                        className="w-full bg-transparent text-[15px] font-semibold text-[#11181C] placeholder:font-normal placeholder:text-gray-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setVipInputMode('token');
                        setFeedback(null);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#2898BA] transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>¿Prefieres validar con tu Ficha / Token Corporativo?</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <div className="rounded-xl border border-gray-300/90 bg-gray-50/40 hover:border-gray-400 focus-within:bg-white focus-within:border-[#2898BA] focus-within:ring-4 focus-within:ring-[#2898BA]/12 px-4 pt-2 pb-2.5 transition-all">
                    <label
                      htmlFor="vip-token-input"
                      className="block text-[11px] font-semibold text-gray-500 leading-tight mb-0.5"
                    >
                      Token o Ficha Corporativa de Personal
                    </label>
                    <input
                      id="vip-token-input"
                      type="text"
                      autoComplete="off"
                      required
                      value={vipToken}
                      onChange={(e) => setVipToken(e.target.value)}
                      placeholder="INTER-VIP-84920"
                      className="w-full bg-transparent font-mono text-[15px] font-semibold text-[#11181C] placeholder:font-sans placeholder:font-normal placeholder:text-gray-400 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setVipInputMode('cedula');
                        setFeedback(null);
                      }}
                      className="text-xs font-semibold text-[#2898BA] hover:underline cursor-pointer"
                    >
                      Volver a validar con cédula
                    </button>
                  </div>
                </div>
              )}

              {/* Privacy Policy Acceptance */}
              <div className="flex items-center justify-center">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none group">
                  <span className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      checked={acceptedPrivacy}
                      onChange={(e) => {
                        setAcceptedPrivacy(e.target.checked);
                        if (e.target.checked && feedback && !feedback.isSuccess) {
                          setFeedback(null);
                        }
                      }}
                      className="peer sr-only"
                    />
                    <span className="w-5 h-5 rounded-md border border-gray-300 bg-white peer-checked:bg-[#2898BA] peer-checked:border-[#2898BA] peer-focus-visible:ring-4 peer-focus-visible:ring-[#2898BA]/20 group-hover:border-[#2898BA]/70 transition-all flex items-center justify-center">
                      {acceptedPrivacy && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </span>
                  </span>
                  <span className="text-sm text-gray-700 font-medium">
                    Acepto la{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setPrivacyModalOpen(true);
                      }}
                      className="font-bold text-[#2086A4] hover:text-[#2898BA] hover:underline cursor-pointer"
                    >
                      Política de Privacidad
                    </button>
                  </span>
                </label>
              </div>

              {/* Primary JAC Crimson Pill CTA */}
              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#2086A4] via-[#2898BA] to-[#2086A4] hover:from-[#26415c] hover:via-[#2186a5] hover:to-[#26415c] text-white text-[15px] font-bold tracking-wide shadow-[0_14px_28px_-10px_rgba(40,152,186,0.58)] hover:shadow-[0_18px_34px_-10px_rgba(40,152,186,0.68)] active:scale-[0.985] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Continuar</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Subtle Secondary Card Links */}
              <div className="border-t border-gray-100 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="text-gray-500 font-medium">
                  ¿No tienes cuenta?{' '}
                  <button
                    type="button"
                    onClick={() => navigate('register')}
                    className="font-bold text-[#2898BA] hover:underline cursor-pointer"
                  >
                    Crear cuenta
                  </button>
                </p>
                <a
                  href={waSupportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-gray-500 hover:text-[#2898BA] transition-colors"
                >
                  ¿Necesitas ayuda?
                </a>
              </div>
            </form>
          ) : (
            /* Corporate Admin Login Form */
            <form onSubmit={handleAdminLogin} className="flex flex-col gap-5">
              <div className="rounded-xl border border-gray-300/90 bg-gray-50/40 hover:border-gray-400 focus-within:bg-white focus-within:border-[#2898BA] focus-within:ring-4 focus-within:ring-[#2898BA]/12 px-4 pt-2 pb-2.5 transition-all">
                <label
                  htmlFor="admin-email"
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 leading-tight mb-0.5"
                >
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  <span>Correo Corporativo</span>
                </label>
                <input
                  id="admin-email"
                  type="text"
                  autoComplete="username"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="compliance@jacvenezuela.com"
                  className="w-full bg-transparent text-[15px] font-medium text-[#11181C] placeholder:text-gray-400 focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-gray-300/90 bg-gray-50/40 hover:border-gray-400 focus-within:bg-white focus-within:border-[#2898BA] focus-within:ring-4 focus-within:ring-[#2898BA]/12 px-4 pt-2 pb-2.5 transition-all">
                <label
                  htmlFor="admin-password"
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500 leading-tight mb-0.5"
                >
                  <Lock className="w-3.5 h-3.5 text-gray-400" />
                  <span>Contraseña</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Ingresa tu contraseña"
                    className="w-full bg-transparent pr-9 text-[15px] font-medium text-[#11181C] placeholder:text-gray-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-0 p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-gray-400 text-center -mt-1">
                Uso exclusivo para Crédito, Compliance y Gerencia JAC Motors Venezuela.
              </p>

              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-full bg-[#2F4E6E] hover:bg-[#1e3750] text-white text-[15px] font-bold tracking-wide shadow-lg active:scale-[0.985] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Ingresar al Panel Admin</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </section>

        {/* Bottom Brand Attribution */}
        <footer className="mt-7 text-center">
          <p className="text-xs font-medium text-white/80">
            JAC Motors Venezuela (Corporación BEL) × Portal Corporativo de Personal
          </p>
        </footer>
      </div>

      {/* Privacy Policy Modal */}
      {privacyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setPrivacyModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white text-[#11181C] p-6 sm:p-7 shadow-2xl border border-gray-100 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#2898BA]">
                  JAC Motors Venezuela × Club Inter VIP
                </span>
                <h2 id="privacy-modal-title" className="text-lg font-extrabold text-[#11181C] mt-0.5">
                  Política de Privacidad
                </h2>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setPrivacyModalOpen(false)}
                className="p-1.5 rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs sm:text-[13px] text-gray-600 leading-relaxed space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
              <p>
                Tu número de documento se utiliza únicamente para verificar tu membresía activa en{' '}
                <strong className="text-[#11181C]">Club Inter VIP</strong> y agilizar tu proceso de
                financiamiento CrediJAC con{' '}
                <strong className="text-[#11181C]">JAC Motors Venezuela (Corporación BEL)</strong>.
              </p>
              <p>
                La información suministrada en tu expediente digital y recaudos es tratada de forma
                confidencial por el departamento de Crédito y Compliance, y nunca será compartida con
                terceros ajenos a la alianza comercial.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPrivacyModalOpen(false)}
                className="px-4 py-2 rounded-full text-xs font-bold text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAcceptedPrivacy(true);
                  setPrivacyModalOpen(false);
                  setFeedback(null);
                }}
                className="px-5 py-2.5 rounded-full bg-[#2898BA] hover:bg-[#2086A4] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
              >
                Aceptar política
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
