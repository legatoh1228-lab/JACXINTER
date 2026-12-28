import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ThemeToggleProps {
  variant?: 'pill' | 'glass' | 'sidebar' | 'icon';
  collapsed?: boolean;
  className?: string;
}

export function ThemeToggle({
  variant = 'pill',
  collapsed = false,
  className = '',
}: ThemeToggleProps) {
  const { theme, toggleTheme } = useApp();
  const isDark = theme === 'dark';
  const label = isDark ? 'Modo Claro' : 'Modo Oscuro';
  const ariaLabel = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

  if (variant === 'glass') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={`inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white/90 transition-colors cursor-pointer backdrop-blur-xs ${className}`}
      >
        {isDark ? (
          <Sun className="w-3.5 h-3.5 text-amber-300" />
        ) : (
          <Moon className="w-3.5 h-3.5 text-sky-200" />
        )}
        <span>{label}</span>
      </button>
    );
  }

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={ariaLabel}
        title={collapsed ? ariaLabel : undefined}
        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/[0.06] hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer ${
          collapsed ? 'justify-center px-2' : 'text-left w-full'
        } ${className}`}
      >
        {isDark ? (
          <Sun className="w-[18px] h-[18px] text-amber-400 shrink-0" />
        ) : (
          <Moon className="w-[18px] h-[18px] text-[#2898BA] shrink-0" />
        )}
        {!collapsed && <span className="truncate flex-1">{label}</span>}
        {!collapsed && (
          <span
            aria-hidden="true"
            className={`w-8 h-4.5 rounded-full p-0.5 flex items-center transition-colors ${
              isDark ? 'bg-[#2898BA] justify-end' : 'bg-white/25 justify-start'
            }`}
          >
            <span className="w-3.5 h-3.5 rounded-full bg-white dark:bg-white shadow-xs block" />
          </span>
        )}
      </button>
    );
  }

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={`w-9 h-9 rounded-xl border border-gray-200 dark:border-[#253d58] bg-gray-50 dark:bg-[#152538] text-gray-700 dark:text-amber-300 hover:bg-gray-100 dark:hover:bg-[#1c2f46] flex items-center justify-center transition-colors cursor-pointer shrink-0 ${className}`}
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-[#2898BA]" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#253d58] bg-gray-50 dark:bg-[#152538] text-gray-700 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-[#1c2f46] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap ${className}`}
    >
      {isDark ? (
        <Sun className="w-3.5 h-3.5 text-amber-400" />
      ) : (
        <Moon className="w-3.5 h-3.5 text-[#2898BA]" />
      )}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
