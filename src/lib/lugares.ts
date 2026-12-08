// Búsqueda de lugares: primero los sitios que cargó el administrador (funcionan sin señal),
// después los resultados de Google Maps, solo dentro de Bosconia.
import type { CategoriaLugar, Lugar } from './datos';
import { BOSCONIA, RADIO_DESTINOS_KM, RADIO_VIAJES_CARRO_KM, RADIO_SERVICIO_KM, dentroDeBosconia, destinoPermitido } from './geo';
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
// Lo ya buscado se guarda para no volver a pedirlo a Google (cada búsqueda cuenta en el tope diario de 300).
const yaBuscado = new Map<string, ResultadoInternet[]>();

export async function buscarEnInternet(texto: string, senal?: AbortSignal, ampliado = false): Promise<ResultadoInternet[]> {
  const q = texto.trim();
  if (q.length < 3) return [];
  const clave = (ampliado ? 'a|' : 'b|') + normalizar(q);
  const guardado = yaBuscado.get(clave);
  if (guardado) return guardado;
  const r = await buscarEnGoogle(q, senal, ampliado);
  if (!senal?.aborted) yaBuscado.set(clave, r);
  return r;
}

async function buscarEnGoogle(q: string, senal: AbortSignal | undefined, ampliado: boolean): Promise<ResultadoInternet[]> {
  await cargarGoogle();
  const { AutocompleteSuggestion, AutocompleteSessionToken } = (await google.maps.importLibrary('places')) as google.maps.PlacesLibrary;
  sesion ??= new AutocompleteSessionToken();
  const base = { input: q, sessionToken: sesion, origin: BOSCONIA, language: 'es', region: 'co', includedRegionCodes: ['co'] };
  // Google devuelve máximo 5 sugerencias. Si se busca en todo el radio de los pueblos, "parque" trae parques de otros
  // pueblos y se pierden los de Bosconia (Carlos 2026-12-08: no salía el Parque San Martín). Por eso son DOS búsquedas:
  // 1) sitios y direcciones solo dentro de Bosconia; 2) si es destino, solo PUEBLOS cercanos (sin sitios de allá).
  const [aqui, pueblos] = await Promise.all([
    AutocompleteSuggestion.fetchAutocompleteSuggestions({ ...base, locationRestriction: cajaBosconia(RADIO_SERVICIO_KM) }),
    ampliado && q.length >= 4
      ? AutocompleteSuggestion.fetchAutocompleteSuggestions({ ...base, locationRestriction: cajaBosconia(RADIO_VIAJES_CARRO_KM), includedPrimaryTypes: ['(cities)'] })
          .catch(() => ({ suggestions: [] as google.maps.places.AutocompleteSuggestion[] }))
      : Promise.resolve({ suggestions: [] as google.maps.places.AutocompleteSuggestion[] }),
  ]);
  if (senal?.aborted) return [];
  const radioPueblo = RADIO_SERVICIO_KM * 1000;
  const preds = (l: google.maps.places.AutocompleteSuggestion[]) => l.map((s) => s.placePrediction).filter((p): p is google.maps.places.PlacePrediction => !!p);
  const limpiarDetalle = (t: string) => t.replace(/,?\s*Colombia$/i, '').replace(/,?\s*Cesar$/i, '').replace(/,?\s*Bosconia$/i, '').trim();

  const locales = preds(aqui.suggestions)
    // Si Google dice la distancia y es lejos, se descarta (a veces se cuela algo de otra parte).
    .filter((p) => p.distanceMeters == null || p.distanceMeters <= radioPueblo + 1500)
    .map((p) => ({ nombre: p.mainText?.text ?? p.text.text, detalle: limpiarDetalle(p.secondaryText?.text ?? ''), prediccion: p }));
  const vistos = new Set(locales.map((r) => r.prediccion.placeId));
  const cercanos = preds(pueblos.suggestions)
    .filter((p) => !vistos.has(p.placeId) && (p.distanceMeters == null || (p.distanceMeters > radioPueblo && p.distanceMeters <= RADIO_VIAJES_CARRO_KM * 1000)))
    .map((p) => ({ nombre: p.mainText?.text ?? p.text.text, detalle: (p.distanceMeters ?? 0) > RADIO_DESTINOS_KM * 1000 ? 'Viaje en carro' : 'Pueblo cercano', prediccion: p }));
  return [...locales, ...cercanos];
}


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
