// Ganchos de datos en vivo para las pantallas del viaje.
import { useEffect, useRef, useState } from 'react';
import {
  escucharConductores, escucharOfertas, escucharUbicacion, escucharUsuario, guardarUbicacion,
  type Oferta, type UbicacionConductor, type Usuario,
} from './datos';
import { distanciaKm, type LatLng } from './geo';

export function useConductores(activo = true): UbicacionConductor[] {
  const [lista, setLista] = useState<UbicacionConductor[]>([]);
  useEffect(() => (activo ? escucharConductores(setLista) : undefined), [activo]);
  return lista;
}

export function useUbicacion(conductorId?: string): UbicacionConductor | null {
  const [u, setU] = useState<UbicacionConductor | null>(null);
  useEffect(() => (conductorId ? escucharUbicacion(conductorId, setU) : undefined), [conductorId]);
  return u;
}

export function useUsuario(id?: string): Usuario | null {
  const [u, setU] = useState<Usuario | null>(null);
  useEffect(() => (id ? escucharUsuario(id, setU) : undefined), [id]);
  return u;
}

export function useOfertas(viajeId?: string): Oferta[] {
  const [l, setL] = useState<Oferta[]>([]);
  useEffect(() => (viajeId ? escucharOfertas(viajeId, setL) : undefined), [viajeId]);
  return l;
}

// Reloj que avanza solo (para vencer ofertas y mostrar "hace 2 min").
export function useAhora(cadaMs = 1000): number {
  const [t, setT] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), cadaMs); return () => clearInterval(i); }, [cadaMs]);
  return t;
}

// GPS del conductor mientras está conectado o en viaje. Guarda la posición en Firebase solo cuando se mueve
// más de 25 m o pasan 30 s, para no gastar datos.
export function useGpsConductor(conductor: Usuario | null, activo: boolean, enLinea: boolean): LatLng | null {
  const [pos, setPos] = useState<LatLng | null>(null);
  const ultimo = useRef<{ p: LatLng; t: number } | null>(null);
  const datos = useRef({ conductor, enLinea });
  datos.current = { conductor, enLinea };

  useEffect(() => {
    if (!activo || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition((g) => {
      const p = { lat: g.coords.latitude, lng: g.coords.longitude };
      setPos(p);
      const u = ultimo.current;
      const ahora = Date.now();
      if (u && distanciaKm(u.p, p) < 0.025 && ahora - u.t < 30000) return;
      ultimo.current = { p, t: ahora };
      const { conductor: c, enLinea: e } = datos.current;
      if (c) void guardarUbicacion(c, p, e).catch(() => undefined);
    }, () => undefined, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [activo]);

  return pos;
}

export function textoMetros(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  return `${km.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`;
}

// Minutos aproximados en moto/carro dentro del pueblo (unos 20 km/h con calles y frenadas).
export function minutosLlegada(km: number): number {
  return Math.max(1, Math.round((km * 1.3) / 20 * 60));
}
