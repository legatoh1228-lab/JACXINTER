import React from 'react';

interface JacLogoProps {
  variant?: 'color' | 'white' | 'dark' | 'mono';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'hero';
  showRif?: boolean;
  showVenezuela?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-4',
  sm: 'h-5',
  md: 'h-6',
  lg: 'h-8',
  hero: 'h-7 sm:h-11 md:h-14',
};

/**
 * Official JAC Motors Venezuela wordmark sourced from jacvenezuela.com (/jac-logo.png).
 * Uses CSS alpha-masking for crisp corporate blue on light surfaces and direct white PNG on dark/hero surfaces.
 */
export function JacLogo({
  variant = 'color',
  size = 'md',
  showRif = false,
  showVenezuela = false,
  className = '',
}: JacLogoProps) {
  const isLightOnDark = variant === 'white' || variant === 'dark';

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      {isLightOnDark ? (
        <img
          src="/jac-logo.png"
          alt="JAC Motors Venezuela"
          className={`${SIZE_MAP[size]} w-auto aspect-[456/92] object-contain brightness-0 invert`}
        />
      ) : (
        <span
          role="img"
          aria-label="JAC Motors Venezuela"
          className={`block ${SIZE_MAP[size]} aspect-[456/92] ${
            variant === 'mono'
              ? 'bg-zinc-500 dark:bg-slate-400'
              : 'bg-gradient-to-r from-[#2F4E6E] via-[#2086A4] to-[#2898BA] dark:from-[#E6F4F8] dark:via-[#67d4f2] dark:to-[#2898BA]'
          }`}
          style={{
            WebkitMaskImage: "url('/jac-logo.png')",
            maskImage: "url('/jac-logo.png')",
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
          }}
        />
      )}

      {showVenezuela && (
        <span
          className={`text-[9.5px] font-extrabold tracking-[0.26em] uppercase leading-none mt-1.5 ${
            isLightOnDark
              ? 'text-white/95'
              : variant === 'mono'
                ? 'text-zinc-500'
                : 'text-[#4F759E] dark:text-[#C8DBDD]'
          }`}
        >
          VENEZUELA
        </span>
      )}
      {showRif && (
        <span
          className={`text-[10px] font-medium tracking-wide leading-none mt-1 ${
            isLightOnDark ? 'text-white/80' : 'text-gray-400'
          }`}
        >
          J-30904657-8
        </span>
      )}
    </div>
  );
}

export function ClubInterVipLogo({
  size = 'md',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const heightClass = size === 'sm' ? 'h-8' : size === 'lg' ? 'h-12 sm:h-13' : 'h-10';

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <svg
        viewBox="0 0 218 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${heightClass} w-auto`}
        aria-label="Club Inter VIP"
      >
        {/* Iconic open-right frame around "club" styled in luminous JAC Cyan-Sky */}
        <path
          d="M90 10 H10 V64 H70"
          stroke="#5CC4E0"
          strokeWidth="5.5"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {/* "club" */}
        <text
          x="19"
          y="48"
          fill="#8CE0F5"
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight="800"
          fontSize="33"
          letterSpacing="-1.2"
        >
          club
        </text>
        {/* "inter" */}
        <text
          x="95"
          y="48"
          fill="#FFFFFF"
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight="800"
          fontSize="36"
          letterSpacing="-1.4"
        >
          inter
        </text>
        {/* "VIP" italic tag */}
        <text
          x="76"
          y="69"
          fill="#FFFFFF"
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight="800"
          fontStyle="italic"
          fontSize="16"
          letterSpacing="1.6"
        >
          VIP
        </text>
      </svg>
    </div>
  );
}

export function SuvsPillLogo({ active }: { active: boolean }) {
  return (
    <div className="inline-flex items-center justify-center gap-2 select-none">
      <svg
        viewBox="0 0 130 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-7 w-auto"
        aria-label="SUVs JAC"
      >
        <path
          d="M10 25 L16 15 H36 L44 21 H52 L53 25 H10 Z"
          fill={active ? '#FFFFFF' : '#94A3B8'}
          stroke={active ? '#FFFFFF' : '#64748B'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="19" cy="28" r="3.8" fill={active ? '#2086A4' : '#475569'} />
        <circle cx="43" cy="28" r="3.8" fill={active ? '#2086A4' : '#475569'} />
        <text
          x="61"
          y="27"
          fill={active ? '#FFFFFF' : '#4E6C8B'}
          className={!active ? 'dark:fill-[#bed0e0]' : undefined}
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="19"
          letterSpacing="-0.3"
        >
          SUVs
        </text>
      </svg>
    </div>
  );
}

export function SedanesPillLogo({ active }: { active: boolean }) {
  return (
    <div className="inline-flex items-center justify-center select-none">
      <svg
        viewBox="0 0 165 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-7 w-auto"
        aria-label="Sedanes JAC"
      >
        <path
          d="M8 25 L16 18 L24 14 H39 L47 20 H54 L55 25 H8 Z"
          fill={active ? '#2898BA' : '#94A3B8'}
          stroke={active ? '#2F4E6E' : '#64748B'}
          className={active ? 'dark:stroke-[#67D4F2]' : 'dark:fill-[#64748B] dark:stroke-[#94A3B8]'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="19" cy="28" r="3.6" fill={active ? '#2F4E6E' : '#64748B'} className={active ? 'dark:fill-[#67D4F2]' : 'dark:fill-[#94A3B8]'} />
        <circle cx="44" cy="28" r="3.6" fill={active ? '#2F4E6E' : '#64748B'} className={active ? 'dark:fill-[#67D4F2]' : 'dark:fill-[#94A3B8]'} />
        <text
          x="62"
          y="27"
          fill={active ? '#2898BA' : '#64748B'}
          className={active ? 'dark:fill-[#5CC4E0]' : 'dark:fill-[#bed0e0]'}
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="18.5"
          letterSpacing="-0.4"
        >
          SEDANES
        </text>
      </svg>
    </div>
  );
}

export function PickupsPillLogo({ active }: { active: boolean }) {
  return (
    <div className="inline-flex items-center justify-center select-none">
      <svg
        viewBox="0 0 172 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-7 w-auto"
        aria-label="Pick-Ups JAC"
      >
        <path
          d="M8 25 V19 H26 L31 13 H44 L51 19 H55 V25 H8 Z"
          fill={active ? '#2898BA' : '#94A3B8'}
          stroke={active ? '#2F4E6E' : '#64748B'}
          className={active ? 'dark:stroke-[#67D4F2]' : 'dark:fill-[#64748B] dark:stroke-[#94A3B8]'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="28" r="3.9" fill={active ? '#2F4E6E' : '#64748B'} className={active ? 'dark:fill-[#67D4F2]' : 'dark:fill-[#94A3B8]'} />
        <circle cx="44" cy="28" r="3.9" fill={active ? '#2F4E6E' : '#64748B'} className={active ? 'dark:fill-[#67D4F2]' : 'dark:fill-[#94A3B8]'} />
        <text
          x="62"
          y="27"
          fill={active ? '#2F4E6E' : '#64748B'}
          className={active ? 'dark:fill-white' : 'dark:fill-[#bed0e0]'}
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="18.5"
          letterSpacing="-0.4"
        >
          PICK-UPS
        </text>
      </svg>
    </div>
  );
}

export function CamionesPillLogo({ active }: { active: boolean }) {
  return (
    <div className="inline-flex items-center justify-center select-none">
      <svg
        viewBox="0 0 182 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-7 w-auto"
        aria-label="Camiones JAC"
      >
        <path
          d="M8 25 V12 H36 V25 H8 Z M36 16 H47 L52 21 V25 H36 V16 Z"
          fill={active ? '#2898BA' : '#94A3B8'}
          stroke={active ? '#2F4E6E' : '#64748B'}
          className={active ? 'dark:stroke-[#67D4F2]' : 'dark:fill-[#64748B] dark:stroke-[#94A3B8]'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="28" r="3.9" fill={active ? '#2F4E6E' : '#64748B'} className={active ? 'dark:fill-[#67D4F2]' : 'dark:fill-[#94A3B8]'} />
        <circle cx="44" cy="28" r="3.9" fill={active ? '#2F4E6E' : '#64748B'} className={active ? 'dark:fill-[#67D4F2]' : 'dark:fill-[#94A3B8]'} />
        <text
          x="60"
          y="27"
          fill={active ? '#2898BA' : '#64748B'}
          className={active ? 'dark:fill-[#5CC4E0]' : 'dark:fill-[#bed0e0]'}
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight="900"
          fontStyle="italic"
          fontSize="18.5"
          letterSpacing="-0.4"
        >
          CAMIONES
        </text>
      </svg>
    </div>
  );
}
