import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Smartphone,
  User,
} from 'lucide-react';
import { JacLogo } from '../components/JacLogo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useApp } from '../context/AppContext';

export function RegisterPage() {
  const { navigate, registerVipAccount, theme } = useApp();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [countryCode, setCountryCode] = useState('+58');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdAccount, setCreatedAccount] = useState<{
    fullName: string;
    phone: string;
    token: string;
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanFirst = firstName.trim();
    const cleanLast = lastName.trim();
    const cleanPhone = phone.trim();

    if (cleanFirst.length < 2) {
      setErrorMsg('Ingresa tu nombre.');
      return;
    }
    if (cleanLast.length < 2) {
      setErrorMsg('Ingresa tu apellido.');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      setErrorMsg('Ingresa un número de teléfono válido.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden. Verifica e intenta nuevamente.');
      return;
    }

    const fullName = `${cleanFirst} ${cleanLast}`;
    const fullPhone = `${countryCode} ${cleanPhone}`;
    const result = registerVipAccount({
      fullName,
      phone: fullPhone,
      password,
    });

    if (!result.ok) {
      setErrorMsg(result.error || 'No se pudo completar el registro.');
      return;
    }

    setCreatedAccount({
      fullName,
      phone: fullPhone,
      token: result.token,
    });
  };

  return (
    <main className="relative min-h-screen bg-[#f4f5f7] text-[#11181C] flex flex-col items-center justify-center px-4 py-8 sm:px-6">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle variant="pill" />
      </div>
      <section
        aria-label="Crear cuenta JAC Motors Club Inter VIP"
        className="w-full max-w-[460px] bg-white rounded-2xl border border-gray-100 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)] px-6 sm:px-8 py-8 flex flex-col gap-6"
      >
        {/* Centered JAC Logo */}
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={() => navigate('login')}
            className="cursor-pointer hover:opacity-90 transition-opacity"
          >
            <JacLogo variant={theme === 'dark' ? 'dark' : 'color'} size="lg" />
          </button>
          <span className="text-[11px] font-semibold text-gray-400">
            Registro de Cliente • Club Inter VIP
          </span>
        </div>

        {/* Left Back Arrow + Centered Title */}
        <div className="relative flex items-center justify-center">
          <button
            type="button"
            onClick={() => navigate('login')}
            aria-label="Volver a iniciar sesión"
            className="absolute left-0 p-1.5 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-extrabold text-[#11181C]">Crear Cuenta</h1>
        </div>

        {createdAccount ? (
          <div className="flex flex-col gap-5">
            <div className="rounded-xl border border-[#2898BA]/25 bg-[#2898BA]/[0.07] p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#2898BA] shrink-0 mt-0.5" />
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-bold text-[#1B4E63]">
                  ¡Cuenta creada, {createdAccount.fullName}!
                </p>
                <p className="text-xs text-[#1B4E63]/80">
                  Tu cuenta JAC Motors Venezuela ya está activa para iniciar tu solicitud CrediJAC
                  y completar tus recaudos.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#f9fafb] border border-gray-100 p-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500">Tu Token Único VIP</span>
                <span className="px-2 py-0.5 rounded-full bg-[#2898BA]/10 text-[#2898BA] text-[11px] font-bold">
                  Activo
                </span>
              </div>
              <p className="font-mono text-lg font-bold text-[#2898BA] tracking-wide">
                {createdAccount.token}
              </p>
              <p className="font-mono text-xs text-gray-500">{createdAccount.phone}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('shop')}
                className="w-full py-3 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white text-sm font-bold shadow-md transition-all cursor-pointer"
              >
                Explorar Catálogo
              </button>
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="w-full py-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-800 text-sm font-bold transition-colors cursor-pointer"
              >
                Ir a mi Perfil
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Row 1: Nombre + Apellido */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                  <User className="w-3.5 h-3.5 text-gray-500" />
                  <span>Nombre</span>
                </span>
                <input
                  type="text"
                  required
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Ej. María"
                  className="w-full border-b border-gray-200 focus:border-[#2898BA] bg-transparent pb-2 text-sm text-[#11181C] placeholder:text-gray-400 focus:outline-none transition-colors"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                  <User className="w-3.5 h-3.5 text-gray-500" />
                  <span>Apellido</span>
                </span>
                <input
                  type="text"
                  required
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Ej. Silva"
                  className="w-full border-b border-gray-200 focus:border-[#2898BA] bg-transparent pb-2 text-sm text-[#11181C] placeholder:text-gray-400 focus:outline-none transition-colors"
                />
              </label>
            </div>

            {/* Row 2: Phone */}
            <div className="flex flex-col gap-2">
              <label
                htmlFor="reg-phone"
                className="flex items-center gap-1.5 text-xs font-semibold text-gray-700"
              >
                <Smartphone className="w-3.5 h-3.5 text-gray-500" />
                <span>Número de teléfono</span>
              </label>
              <div className="grid grid-cols-[auto_1fr] gap-3 items-center">
                <div className="flex items-center gap-1.5 border-b border-gray-200 focus-within:border-[#2898BA] pb-2">
                  <svg
                    className="w-5 h-3.5 shrink-0 rounded-[2px] border border-gray-200"
                    viewBox="0 0 24 16"
                    aria-hidden="true"
                  >
                    <rect width="24" height="5.33" y="0" fill="#FFCC00" />
                    <rect width="24" height="5.33" y="5.33" fill="#00247D" />
                    <rect width="24" height="5.34" y="10.66" fill="#CF142B" />
                    <circle cx="9.5" cy="8" r="0.6" fill="#FFFFFF" />
                    <circle cx="11" cy="7.3" r="0.6" fill="#FFFFFF" />
                    <circle cx="13" cy="7.3" r="0.6" fill="#FFFFFF" />
                    <circle cx="14.5" cy="8" r="0.6" fill="#FFFFFF" />
                  </svg>
                  <select
                    aria-label="Código de país"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="bg-transparent text-sm font-semibold text-[#11181C] focus:outline-none cursor-pointer"
                  >
                    <option value="+58">+58</option>
                    <option value="+1">+1</option>
                    <option value="+57">+57</option>
                    <option value="+34">+34</option>
                  </select>
                </div>
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="414 555 0192"
                  className="w-full border-b border-gray-200 focus:border-[#2898BA] bg-transparent pb-2 text-sm text-[#11181C] placeholder:text-gray-400 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Row 3: Password + Confirm */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-password"
                  className="flex items-center gap-1.5 text-xs font-semibold text-gray-700"
                >
                  <Lock className="w-3.5 h-3.5 text-gray-500" />
                  <span>Contraseña</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mín. 6 caracteres"
                    className="w-full border-b border-gray-200 focus:border-[#2898BA] bg-transparent pb-2 pr-8 text-sm text-[#11181C] placeholder:text-gray-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-0 bottom-2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reg-confirm-password"
                  className="flex items-center gap-1.5 text-xs font-semibold text-gray-700"
                >
                  <Lock className="w-3.5 h-3.5 text-gray-500" />
                  <span>Confirmar</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    id="reg-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite contraseña"
                    className={`w-full border-b bg-transparent pb-2 pr-8 text-sm text-[#11181C] placeholder:text-gray-400 focus:outline-none ${
                      confirmPassword && confirmPassword !== password
                        ? 'border-red-500'
                        : confirmPassword && password.length >= 6 && confirmPassword === password
                          ? 'border-emerald-500'
                          : 'border-gray-200 focus:border-[#2898BA]'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? 'Ocultar confirmación de contraseña'
                        : 'Mostrar confirmación de contraseña'
                    }
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-0 bottom-2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {confirmPassword && confirmPassword !== password && (
              <p className="text-xs font-semibold text-red-600 -mt-2">
                Las contraseñas no coinciden.
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#2898BA] hover:bg-[#2086A4] text-white text-sm font-bold tracking-wide shadow-md hover:shadow-lg active:scale-[0.98] transition-all cursor-pointer mt-1"
            >
              Crear Cuenta
            </button>

            <div className="pt-1 text-center text-xs text-gray-400">
              ¿Ya tienes una cuenta?{' '}
              <button
                type="button"
                onClick={() => navigate('login')}
                className="font-bold text-[#2898BA] hover:underline cursor-pointer"
              >
                Iniciar Sesión
              </button>
            </div>
          </form>
        )}
      </section>

      <footer className="mt-6 text-center">
        <p className="text-xs text-gray-400">
          JAC Motors Venezuela (Corporación BEL) × Club Inter VIP
        </p>
      </footer>
    </main>
  );
}
