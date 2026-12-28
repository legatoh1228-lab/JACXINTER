import { useState } from 'react';

interface VehicleImageProps {
  src: string;
  alt: string;
  modelName: string;
  className?: string;
}

export function VehicleImage({
  src,
  alt,
  modelName,
  className = 'w-full h-48 object-contain',
}: VehicleImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center gap-2 rounded-xl bg-gray-50 border border-gray-100 text-gray-500 p-4`}
        role="img"
        aria-label={alt}
      >
        <span className="material-symbols-outlined text-[42px] text-[#2898BA]/80" aria-hidden="true">
          directions_car
        </span>
        <span className="font-bold text-sm text-gray-900">{modelName}</span>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#2898BA]">
          JAC Motors
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
