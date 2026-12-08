// Íconos propios de los vehículos, dibujados con el mismo trazo para que se vean parejos.
import type { TipoVehiculo } from '../lib/datos';

interface Props { tamano?: number; }

export function IconoMoto({ tamano = 32 }: Props) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="33" r="6" />
      <circle cx="37" cy="33" r="6" />
      <path d="M11 33l7-9h12l7 9" />
      <path d="M16 19h10l3 5H17z" />
      <path d="M20 33h8l-2-6h-4z" />
      <path d="M30 24l3-9h5" />
    </svg>
  );
}

export function IconoMotocarro({ tamano = 32 }: Props) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M17 31V15a3 3 0 0 1 3-3h17a4 4 0 0 1 4 4v15" />
      <path d="M17 20h24" />
      <path d="M17 31H7l4-9h6" />
      <circle cx="9" cy="34" r="4.5" />
      <circle cx="35" cy="34" r="4.5" />
      <path d="M13.5 34h17M39.5 34H43" />
    </svg>
  );
}

export function IconoCarro({ tamano = 32 }: Props) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 30v-6l5-9h26l5 9v6" />
      <path d="M6 30h36v4H6z" />
      <circle cx="14" cy="35" r="4" />
      <circle cx="34" cy="35" r="4" />
      <path d="M12 24h24" />
    </svg>
  );
}

export function IconoVehiculo({ tipo, tamano }: { tipo: TipoVehiculo; tamano?: number }) {
  if (tipo === 'moto') return <IconoMoto tamano={tamano} />;
  if (tipo === 'motocarro') return <IconoMotocarro tamano={tamano} />;
  return <IconoCarro tamano={tamano} />;
}

export function Logo({ tamano = 40 }: Props) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 512 512" aria-hidden>
      <rect width="512" height="512" rx="112" fill="#f5b400" />
      <path d="M256 92c-70 0-126 55-126 124 0 92 126 204 126 204s126-112 126-204c0-69-56-124-126-124z" fill="#0b5d33" />
      <circle cx="256" cy="214" r="52" fill="#f5b400" />
      <path d="M232 190l50 24-50 24z" fill="#0b5d33" />
    </svg>
  );
}
