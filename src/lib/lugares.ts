// Búsqueda de lugares: primero los sitios que cargó el administrador (funcionan sin señal),
// después los resultados del mapa abierto de internet (OpenStreetMap, servicio Photon), solo dentro de Bosconia.
import type { CategoriaLugar, Lugar } from './datos';
import { BOSCONIA, RADIO_SERVICIO_KM, dentroDeBosconia } from './geo';

export const CATEGORIAS: { id: CategoriaLugar; nombre: string }[] = [
  { id: 'mercado', nombre: 'Mercado' },
  { id: 'salud', nombre: 'Salud' },
  { id: 'plaza', nombre: 'Plazas y parques' },
  { id: 'transporte', nombre: 'Transporte' },
  { id: 'educacion', nombre: 'Colegios' },
  { id: 'iglesia', nombre: 'Iglesias' },
  { id: 'gobierno', nombre: 'Oficinas públicas' },
  { id: 'comercio', nombre: 'Comercio' },
  { id: 'barrio', nombre: 'Barrios' },
  { id: 'otro', nombre: 'Otros' },
];

export const NOMBRE_CATEGORIA = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.nombre])) as Record<CategoriaLugar, string>;

// Sitios que normalmente busca la gente. El administrador los ubica una vez y quedan para todos.
export const LUGARES_SUGERIDOS: { nombre: string; categoria: CategoriaLugar }[] = [
  { nombre: 'Mercado público', categoria: 'mercado' },
  { nombre: 'El Cruce (la T de Bosconia)', categoria: 'transporte' },
  { nombre: 'Plaza principal', categoria: 'plaza' },
  { nombre: 'Hospital', categoria: 'salud' },
  { nombre: 'Terminal de transporte', categoria: 'transporte' },
  { nombre: 'Iglesia principal', categoria: 'iglesia' },
  { nombre: 'Alcaldía', categoria: 'gobierno' },
  { nombre: 'Estación de Policía', categoria: 'gobierno' },
  { nombre: 'Registraduría', categoria: 'gobierno' },
  { nombre: 'Bomba de gasolina', categoria: 'comercio' },
];

// Quita tildes y mayúsculas para que "hospital" encuentre "Hospital San José" y "plaza" encuentre "Pláza".
export function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9#ñ\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function filtrarLugares(lugares: Lugar[], texto: string, categoria?: CategoriaLugar | null): Lugar[] {
  const palabras = normalizar(texto).split(' ').filter(Boolean);
  return lugares.filter((l) => {
    if (categoria && l.categoria !== categoria) return false;
    const donde = normalizar(`${l.nombre} ${l.direccion ?? ''} ${NOMBRE_CATEGORIA[l.categoria]}`);
    return palabras.every((p) => donde.includes(p));
  });
}

export interface ResultadoInternet {
  nombre: string;
  detalle: string;
  lat: number;
  lng: number;
}

// Caja alrededor de Bosconia para que el buscador no traiga sitios de otros pueblos.
function cajaBosconia(): string {
  const dLat = RADIO_SERVICIO_KM / 111;
  const dLng = RADIO_SERVICIO_KM / (111 * Math.cos((BOSCONIA.lat * Math.PI) / 180));
  return [BOSCONIA.lng - dLng, BOSCONIA.lat - dLat, BOSCONIA.lng + dLng, BOSCONIA.lat + dLat].join(',');
}

export async function buscarEnInternet(texto: string, senal?: AbortSignal): Promise<ResultadoInternet[]> {
  const q = texto.trim();
  if (q.length < 3) return [];
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&bbox=${cajaBosconia()}&limit=8&lat=${BOSCONIA.lat}&lon=${BOSCONIA.lng}`;
  // Si el servicio no responde en 6 segundos, se deja de esperar.
  const limite = new AbortController();
  const reloj = setTimeout(() => limite.abort(), 6000);
  senal?.addEventListener('abort', () => limite.abort());
  let r: Response;
  try { r = await fetch(url, { signal: limite.signal }); } finally { clearTimeout(reloj); }
  if (!r.ok) return [];
  const datos = (await r.json()) as { features?: { geometry: { coordinates: [number, number] }; properties: Record<string, string | undefined> }[] };
  const vistos = new Set<string>();
  const salida: ResultadoInternet[] = [];
  for (const f of datos.features ?? []) {
    const [lng, lat] = f.geometry.coordinates;
    if (!dentroDeBosconia({ lat, lng })) continue;
    const pr = f.properties;
    const calle = [pr.street, pr.housenumber].filter(Boolean).join(' ');
    const nombre = pr.name || calle;
    if (!nombre) continue;
    const detalle = [pr.name ? calle : '', pr.district || pr.locality, pr.city || 'Bosconia'].filter(Boolean).join(' · ');
    const clave = nombre + detalle;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    salida.push({ nombre, detalle, lat, lng });
  }
  return salida;
}
