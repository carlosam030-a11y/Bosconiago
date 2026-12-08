// Cuentas del mapa: zona de servicio, distancias y precio sugerido.
import type { Tarifa } from './datos';

export interface LatLng { lat: number; lng: number; }

// Centro del casco urbano de Bosconia, Cesar.
export const BOSCONIA: LatLng = { lat: 9.9711, lng: -73.8882 };

// La app solo trabaja dentro de este radio alrededor de Bosconia (incluye las salidas por las carreteras).
export const RADIO_SERVICIO_KM = 6;

export function distanciaKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Por las calles siempre se anda más que en línea recta: se suma un 30 %.
// En carretera, hacia otro pueblo, la vía es más derecha: se suma un 20 %.
export function distanciaPorCalleKm(a: LatLng, b: LatLng): number {
  const recta = distanciaKm(a, b);
  return recta * (recta > RADIO_SERVICIO_KM ? 1.2 : 1.3);
}

export function dentroDeBosconia(p: LatLng): boolean {
  return distanciaKm(BOSCONIA, p) <= RADIO_SERVICIO_KM;
}

// Los viajes SALEN de Bosconia, pero pueden ir a pueblos cercanos (El Copey, Pueblo Nuevo, La Loma, Caracolí…).
// Carlos 2026-12-08: moto y motocarro solo hasta 30 km (más o menos hasta Caracolí). Más lejos (Valledupar, El Difícil…)
// solo lo ven los conductores de CARRO. Se puede cambiar en Ajustes (config.radio_moto_km).
export const RADIO_DESTINOS_KM = 30;

export function destinoPermitido(p: LatLng): boolean {
  return distanciaKm(BOSCONIA, p) <= RADIO_VIAJES_CARRO_KM;
}

// Viajes en carro fuera de Bosconia (Valledupar, Pueblo Nuevo, El Copey, La Loma…): hasta 160 km (Carlos 2026-12-08).
export const RADIO_VIAJES_CARRO_KM = 160;

// Moto y motocarro solo llegan hasta los pueblos cercanos.
export function alcanzaMoto(p: LatLng, radioKm = RADIO_DESTINOS_KM): boolean {
  return distanciaKm(BOSCONIA, p) <= radioKm;
}

// Precio sugerido (Carlos 2026-12-08): dentro de Bosconia la carrera vale la MÍNIMA (moto $3.000, motocarro $4.000) y el
// pasajero solo puede subirla. Hacia los pueblos cercanos: mínima + valor por km de lo que pase del pueblo, redondeado a $500.
export function precioSugerido(t: Tarifa, _km: number, destino?: LatLng): number {
  if (!destino || dentroDeBosconia(destino)) return t.minima;
  const fuera = Math.max(0, distanciaKm(BOSCONIA, destino) - RADIO_SERVICIO_KM) * 1.2;
  return Math.max(t.minima, Math.round((t.minima + t.por_km * fuera) / 500) * 500);
}

export function textoDistancia(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`;
}
