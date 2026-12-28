import React, { useState } from 'react';
import {
  Building2,
  Calculator,
  HelpCircle,
  Home,
  Lock,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { buildInternalWhatsAppUrl } from '../data/brochureCatalog';
import { AppRoute } from '../types';
import { JacLogo } from './JacLogo';
import { ThemeToggle } from './ThemeToggle';

interface PortalLayoutProps {
  activeRoute: AppRoute;
  children: React.ReactNode;
  maxWidthClass?: string;
  fullBleed?: boolean;
  bgClass?: string;
}

export function PortalLayout({
  activeRoute,
  children,
  maxWidthClass = 'max-w-7xl',
  fullBleed = false,
  bgClass = 'jac-atmosphere-bg',
}: PortalLayoutProps) {
  const { navigate, state, theme, adminSession } = useApp();
  const logoVariant = theme === 'dark' ? 'dark' : 'color';
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const generalWaUrl = buildInternalWhatsAppUrl(undefined, state.siteConfig.whatsappNumber);

  const handleNavClick = (target: AppRoute) => {
    setMobileDrawerOpen(false);
    navigate(target);
  };

  const navLinkClasses = (isActive: boolean) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] tracking-wide transition-all duration-150 cursor-pointer ${
      collapsed ? 'justify-center px-2' : 'text-left'
    } ${
      isActive
        ? 'bg-gradient-to-r from-[#2898BA] to-[#2086A4] text-white font-bold shadow-[0_8px_20px_-8px_rgba(40,152,186,0.75)]'
        : 'text-slate-300/85 hover:bg-white/[0.06] hover:text-white font-medium'
    }`;

  const routeMeta: Record<AppRoute, { label: string; subtitle: string }> = {
    shop: {
      label: 'Catálogo Interno JAC Motors',
      subtitle: 'JAC Motors Venezuela · Plan Llévatelo de Una 2027 y Planes Oficiales',
    },
    pricing: {
      label: 'Simulador Multi-Plan JAC',
      subtitle: 'Compara los 7 planes oficiales JAC Motors Venezuela y cotiza en USD / Bs (BCV)',
    },
    'how-it-works': {
      label: 'Guía Operativa Interna',
      subtitle: 'Planes vigentes, recaudos y canal directo de coordinación JAC',
    },
    'account-statement': { label: 'Catálogo Interno', subtitle: 'Uso exclusivo de personal' },
    profile: { label: 'Catálogo Interno', subtitle: 'Uso exclusivo de personal' },
    login: { label: 'Catálogo Interno', subtitle: 'Uso exclusivo de personal' },
    register: { label: 'Catálogo Interno', subtitle: 'Uso exclusivo de personal' },
    admin: {
      label: 'Panel de Administrador',
      subtitle: 'Control total de catálogo JAC, planes y tarifas, sedes, citas y configuración',
    },
    'admin-print': { label: 'Planillas', subtitle: 'Formatos internos' },
  };

  return (
    <div className={`${bgClass} text-[#11181C] font-body min-h-screen flex flex-col`}>
      {/* Desktop Fixed Left Executive Deep-Navy Sidebar (sin autenticación ni botones de cliente final) */}
      <aside
        aria-label="Barra lateral de navegación interna"
        className={`hidden lg:flex flex-col fixed top-0 left-0 h-screen z-40 bg-[#0B1623] text-white border-r border-white/10 shadow-[6px_0_32px_-14px_rgba(7,15,26,0.45)] py-5 transition-all duration-300 dark-keep-light ${
          collapsed ? 'w-[72px] px-2.5' : 'w-[272px] px-4'
        }`}
      >
        {/* Top Logo + Collapse Button */}
        <div
          className={`flex items-center shrink-0 pb-4 ${
            collapsed ? 'flex-col gap-3 justify-center' : 'justify-between gap-2'
          }`}
        >
          {!collapsed ? (
            <button
              type="button"
              onClick={() => handleNavClick('shop')}
              className="cursor-pointer hover:opacity-90 transition-opacity flex flex-col items-start gap-1"
            >
              <JacLogo variant="white" size="sm" />
              <span className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#DFC48F]">
                JAC MOTORS VENEZUELA
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNavClick('shop')}
              aria-label="Catálogo Interno Inicio"
              className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center cursor-pointer overflow-hidden p-1"
            >
              <img src="/jac-icon.png" alt="JAC" className="w-full h-full object-contain rounded-full" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expandir menú' : 'Colapsar menú'}
            title={collapsed ? 'Expandir menú' : 'Colapsar menú'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <div className="border-t border-white/10 my-2" />

        {/* Navigation Links */}
        <nav aria-label="Navegación principal" className="flex flex-col gap-1 flex-1">
          {!collapsed && (
            <span className="px-3 pt-1 pb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400/80">
              Herramienta B2B
            </span>
          )}
          <button
            type="button"
            onClick={() => handleNavClick('shop')}
            title={collapsed ? 'Catálogo Unificado' : undefined}
            className={navLinkClasses(activeRoute === 'shop')}
          >
            <Home
              className="w-[18px] h-[18px] shrink-0"
              strokeWidth={activeRoute === 'shop' ? 2.2 : 1.75}
            />
            {!collapsed && <span className="truncate">Catálogo JAC</span>}
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('pricing')}
            title={collapsed ? 'Simulador de Planes' : undefined}
            className={navLinkClasses(activeRoute === 'pricing')}
          >
            <Calculator
              className="w-[18px] h-[18px] shrink-0"
              strokeWidth={activeRoute === 'pricing' ? 2.2 : 1.75}
            />
            {!collapsed && <span className="truncate">Simulador de Planes</span>}
          </button>

          <button
            type="button"
            onClick={() => handleNavClick('how-it-works')}
            title={collapsed ? 'Guía Operativa' : undefined}
            className={navLinkClasses(activeRoute === 'how-it-works')}
          >
            <HelpCircle
              className="w-[18px] h-[18px] shrink-0"
              strokeWidth={activeRoute === 'how-it-works' ? 2.2 : 1.75}
            />
            {!collapsed && <span className="truncate">Guía Operativa</span>}
          </button>

          <div className="border-t border-white/10 my-2" />
          {!collapsed && (
            <span className="px-3 pt-0.5 pb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#DFC48F]/85">
              Administración
            </span>
          )}
          <button
            type="button"
            onClick={() => handleNavClick('admin')}
            title={collapsed ? (adminSession ? 'Panel Admin (Sesión activa)' : 'Panel Admin (Requiere acceso)') : undefined}
            className={navLinkClasses(activeRoute === 'admin')}
          >
            <Settings
              className="w-[18px] h-[18px] shrink-0"
              strokeWidth={activeRoute === 'admin' ? 2.2 : 1.75}
            />
            {!collapsed && (
              <span className="flex-1 truncate flex items-center justify-between gap-2">
                <span className="truncate">Panel Admin</span>
                {adminSession ? (
                  <span
                    title={`Sesión activa: ${adminSession.username}`}
                    className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
                  />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#DFC48F]/80 shrink-0" />
                )}
              </span>
            )}
          </button>

          {/* Bottom Internal Badge + General WhatsApp + Theme Toggle */}
          <div className="mt-auto pt-3 border-t border-white/10 flex flex-col gap-2.5">
            {!collapsed && (
              <div className="rounded-2xl bg-gradient-to-br from-[#13253A] to-[#0E1C2D] border border-[#C5A467]/30 px-3.5 py-3 text-white shadow-sm">
                <div className="flex items-center gap-1.5 text-[9.5px] font-extrabold uppercase tracking-[0.16em] text-[#DFC48F]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Catálogo Interno</span>
                </div>
                <p className="text-[11px] text-slate-300/90 leading-snug mt-1.5">
                  Uso exclusivo para empleados y agentes de{' '}
                  <strong className="text-white">JAC Motors Venezuela</strong>.
                </p>
              </div>
            )}

            <a
              href={generalWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={collapsed ? 'Consulta rápida WhatsApp' : undefined}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#25d366] hover:bg-[#1fb857] text-white text-xs font-extrabold shadow-md transition-colors ${
                collapsed ? 'justify-center px-2' : ''
              }`}
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              {!collapsed && <span className="truncate">Consulta WhatsApp</span>}
            </a>

            <ThemeToggle
              variant="sidebar"
              collapsed={collapsed}
              className="!text-slate-300 hover:!bg-white/[0.06] hover:!text-white"
            />
          </div>
        </nav>
      </aside>

      {/* Mobile Fixed Top Header */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 h-14 bg-white border-b border-gray-200/80 px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Abrir menú"
          className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-600 hover:bg-gray-100 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('shop')}
          className="cursor-pointer flex flex-col items-center"
        >
          <JacLogo variant={logoVariant} size="xs" />
          <span className="text-[8.5px] font-extrabold uppercase tracking-[0.2em] text-[#4F759E] mt-0.5">
            CATÁLOGO INTERNO
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <ThemeToggle variant="icon" className="!w-8 !h-8" />
          <a
            href={generalWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Consulta rápida WhatsApp"
            className="w-8 h-8 rounded-xl bg-[#25d366] text-white flex items-center justify-center shadow-xs"
          >
            <MessageCircle className="w-4 h-4" />
          </a>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex">
          <div className="w-72 max-w-[85vw] bg-[#0B1623] text-white h-full border-r border-white/10 flex flex-col justify-between p-5 shadow-2xl dark-keep-light">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex flex-col items-start gap-1">
                  <JacLogo variant="white" size="sm" />
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#DFC48F]">
                    CATÁLOGO INTERNO B2B
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Cerrar menú"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-xl bg-white/[0.05] border border-[#C5A467]/30 p-3">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#DFC48F] block">
                  Uso Exclusivo Personal y Agentes
                </span>
                <p className="text-xs text-slate-300 mt-1">
                  JAC Motors Venezuela · Portafolio y Simulador Oficial.
                </p>
              </div>

              <nav aria-label="Menú móvil" className="flex flex-col gap-1">
                {[
                  { route: 'shop' as AppRoute, label: 'Catálogo JAC', icon: Home },
                  { route: 'pricing' as AppRoute, label: 'Simulador de Planes', icon: Calculator },
                  { route: 'how-it-works' as AppRoute, label: 'Guía Operativa', icon: HelpCircle },
                  { route: 'admin' as AppRoute, label: 'Panel Admin', icon: Settings },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      type="button"
                      onClick={() => handleNavClick(item.route)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm cursor-pointer ${
                        active
                          ? 'bg-[#2898BA] text-white font-bold'
                          : 'text-slate-300 hover:bg-white/10 font-medium'
                      }`}
                    >
                      <Icon className="w-[18px] h-[18px]" />
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.route === 'admin' && !adminSession && (
                        <Lock className="w-3.5 h-3.5 text-[#DFC48F]/80 shrink-0" />
                      )}
                      {item.route === 'admin' && adminSession && (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-white/10 flex flex-col gap-2">
              <a
                href={generalWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#25d366] text-white text-xs font-extrabold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Consulta Interna WhatsApp</span>
              </a>
              <ThemeToggle
                variant="sidebar"
                className="!text-slate-300 hover:!bg-white/10 hover:!text-white"
              />
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <main
        className={`flex-1 min-w-0 pt-14 pb-20 lg:pt-0 lg:pb-0 transition-all duration-300 ${
          collapsed ? 'lg:ml-[72px]' : 'lg:ml-[272px]'
        }`}
      >
        {/* Executive Internal Top Header Bar (Desktop) */}
        <div className="hidden lg:flex items-center justify-between gap-4 px-8 h-14 bg-white/95 backdrop-blur-md border-b border-gray-200/80 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-sm font-extrabold text-[#11181C] tracking-tight truncate">
              {routeMeta[activeRoute]?.label}
            </span>
            <span className="h-4 w-px bg-gray-200 shrink-0" aria-hidden="true" />
            <span className="text-xs font-medium text-gray-500 truncate">
              {routeMeta[activeRoute]?.subtitle}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F7F2E7] border border-[#C5A467]/45 px-3 py-1 text-[11px] font-bold text-[#7A5D28] dark:bg-[#C5A467]/15 dark:text-[#DFC48F]">
              <Building2 className="w-3.5 h-3.5 text-[#C5A467]" />
              <span>Catálogo Interno · Uso Exclusivo</span>
            </span>
            <a
              href={generalWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#25d366] hover:bg-[#1fb857] text-white px-3.5 py-1.5 text-xs font-extrabold shadow-xs transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Interno</span>
            </a>
          </div>
        </div>

        {fullBleed ? (
          <div className="w-full">{children}</div>
        ) : (
          <div
            className={`${maxWidthClass} w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 flex flex-col gap-6 md:gap-8`}
          >
            {children}
          </div>
        )}
      </main>

      {/* Mobile Fixed Bottom 4-Tab Bar (sin botón de login) */}
      <nav
        aria-label="Navegación móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white border-t border-gray-200/80 shadow-[0_-1px_6px_rgba(0,0,0,0.06)] grid grid-cols-4"
      >
        {(
          [
            { route: 'shop' as AppRoute, label: 'Catálogo', icon: Home },
            { route: 'pricing' as AppRoute, label: 'Simulador', icon: Calculator },
            { route: 'how-it-works' as AppRoute, label: 'Guía B2B', icon: HelpCircle },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeRoute === tab.route;
          return (
            <button
              key={tab.route}
              type="button"
              onClick={() => handleNavClick(tab.route)}
              className={`flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors ${
                active ? 'text-[#2898BA]' : 'text-gray-500'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.8} />
              <span className="text-[11px] font-semibold leading-none">{tab.label}</span>
            </button>
          );
        })}

        <a
          href={generalWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-1 text-[#16a34a] transition-colors"
        >
          <MessageCircle className="w-5 h-5" strokeWidth={2.2} />
          <span className="text-[11px] font-bold leading-none">WhatsApp</span>
        </a>
      </nav>
    </div>
  );
}
