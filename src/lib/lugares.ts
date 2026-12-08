// Búsqueda de lugares: primero los sitios que cargó el administrador (funcionan sin señal),
// después los resultados de Google Maps, solo dentro de Bosconia.
import type { CategoriaLugar, Lugar } from './datos';
import { BOSCONIA, RADIO_DESTINOS_KM, RADIO_SERVICIO_KM, dentroDeBosconia, destinoPermitido } from './geo';
import { cargarGoogle } from './google';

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

// Los destinos se aceptan hasta los pueblos cercanos (El Copey, Pueblo Nuevo, La Loma, Caracolí), pero no se muestran
// como atajos (Carlos 2026-12-08): la persona solo escribe a dónde va.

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
  prediccion: google.maps.places.PlacePrediction;
}

// Caja alrededor de Bosconia para que el buscador no traiga sitios de otros pueblos.
function cajaBosconia(km = RADIO_SERVICIO_KM): google.maps.LatLngBoundsLiteral {
  const dLat = km / 111;
  const dLng = km / (111 * Math.cos((BOSCONIA.lat * Math.PI) / 180));
  return { west: BOSCONIA.lng - dLng, south: BOSCONIA.lat - dLat, east: BOSCONIA.lng + dLng, north: BOSCONIA.lat + dLat };
}

// Una "sesión" de búsqueda: Google cobra menos si las letras que se escriben y el sitio escogido van juntos.
let sesion: google.maps.places.AutocompleteSessionToken | null = null;

// Búsqueda de Google mientras se escribe (iglesias, tiendas, direcciones de Bosconia).
// ampliado = buscar también en los pueblos cercanos (para el destino del viaje).
export async function buscarEnInternet(texto: string, senal?: AbortSignal, ampliado = false): Promise<ResultadoInternet[]> {
  const q = texto.trim();
  if (q.length < 3) return [];
  await cargarGoogle();
  const { AutocompleteSuggestion, AutocompleteSessionToken } = (await google.maps.importLibrary('places')) as google.maps.PlacesLibrary;
  sesion ??= new AutocompleteSessionToken();
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: q, sessionToken: sesion, locationRestriction: cajaBosconia(ampliado ? RADIO_DESTINOS_KM : RADIO_SERVICIO_KM), origin: BOSCONIA,
    language: 'es', region: 'co', includedRegionCodes: ['co'],
  });
  if (senal?.aborted) return [];
  const radioPueblo = RADIO_SERVICIO_KM * 1000;
  const radioMax = (ampliado ? RADIO_DESTINOS_KM : RADIO_SERVICIO_KM) * 1000;
  return suggestions
    .map((s) => s.placePrediction)
    .filter((p): p is google.maps.places.PlacePrediction => !!p)
    // Google a veces trae sitios de otras partes del país: se dejan solo los cercanos (Carlos 2026-12-08).
    .filter((p) => p.distanceMeters != null && p.distanceMeters <= radioMax)
    // Fuera de Bosconia NO se muestran sitios ni direcciones específicas: solo el pueblo como tal (El Copey, La Loma…).
    .filter((p) => p.distanceMeters! <= radioPueblo || p.types.some((t) => TIPOS_PUEBLO.includes(t)))
    .map((p) => ({
      nombre: p.mainText?.text ?? p.text.text,
      // Sin "Bosconia, Cesar, Colombia": ya se sabe que es aquí.
      detalle: p.distanceMeters! > radioPueblo ? 'Pueblo cercano'
        : (p.secondaryText?.text ?? '').replace(/,?\s*Colombia$/i, '').replace(/,?\s*Cesar$/i, '').replace(/,?\s*Bosconia$/i, '').trim(),
      prediccion: p,
    }));
}

const TIPOS_PUEBLO = ['locality', 'sublocality', 'sublocality_level_1', 'administrative_area_level_2', 'administrative_area_level_3', 'neighborhood', 'colloquial_area'];

// Al escoger un resultado de Google se pide dónde queda exactamente.
export async function ubicarResultado(r: ResultadoInternet, ampliado = false): Promise<{ lat: number; lng: number; nombre: string; direccion?: string } | null> {
  const lugar = r.prediccion.toPlace();
  await lugar.fetchFields({ fields: ['location', 'displayName', 'formattedAddress'] });
  sesion = null; // la sesión termina al escoger
  const loc = lugar.location;
  if (!loc) return null;
  const p = { lat: loc.lat(), lng: loc.lng() };
  if (!(ampliado ? destinoPermitido(p) : dentroDeBosconia(p))) return null;
  return { ...p, nombre: lugar.displayName || r.nombre, direccion: lugar.formattedAddress ?? undefined };
}
