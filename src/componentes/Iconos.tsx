// Íconos propios de los vehículos, dibujados con el mismo trazo para que se vean parejos.
import { Bus, Church, Hospital, House, Landmark, MapPin, School, ShoppingBasket, Store, Trees } from 'lucide-react';
import type { CategoriaLugar, TipoVehiculo } from '../lib/datos';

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

// Motocarro encarpado (cabina cubierta, como los mototaxis del pueblo).
export function IconoMotocarro({ tamano = 32 }: Props) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 31V16a5 5 0 0 1 5-5h17a6 6 0 0 1 6 6v14" />
      <path d="M16 16h8v7h-8z" />
      <path d="M29 16h7v7h-7" />
      <path d="M40 23l4 2v6h-4" />
      <path d="M7 31h37" />
      <circle cx="13" cy="35" r="4" />
      <circle cx="36" cy="35" r="4" />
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
      <rect width="512" height="512" rx="112" fill="#111214" />
      <path d="M256 96c-68 0-122 53-122 120 0 90 122 200 122 200s122-110 122-200c0-67-54-120-122-120z" fill="#ffc21a" />
      <circle cx="256" cy="214" r="46" fill="#111214" />
    </svg>
  );
}

// Ícono según el tipo de lugar (mercado, hospital, iglesia…).
export function IconoCategoria({ categoria, tamano = 16 }: { categoria: CategoriaLugar; tamano?: number }) {
  const C = ICONO_CATEGORIA[categoria] ?? MapPin;
  return <C size={tamano} />;
}

const ICONO_CATEGORIA: Record<CategoriaLugar, typeof MapPin> = {
  mercado: ShoppingBasket, salud: Hospital, plaza: Trees, transporte: Bus, educacion: School,
  iglesia: Church, gobierno: Landmark, comercio: Store, barrio: House, otro: MapPin,
};
