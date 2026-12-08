// Carga de Google Maps (mapa + búsqueda de sitios), como usan Uber e inDrive.
// La llave es pública: Google solo la acepta desde bosconiago.web.app y bosconiago.firebaseapp.com
// (restricción puesta en Google Cloud, proyecto bosconiago, cuenta de facturación "BosconiaGo").
export const LLAVE_GOOGLE_MAPS = 'AIzaSyBRAeQ5oQfpmZlUDb4DifYXQz21wVXtt3M';

let promesa: Promise<typeof google> | null = null;

export function cargarGoogle(): Promise<typeof google> {
  if (promesa) return promesa;
  promesa = new Promise((ok, mal) => {
    const w = window as unknown as { google?: typeof google; __bgoListo?: () => void; gm_authFailure?: () => void };
    if (w.google?.maps?.importLibrary) { ok(w.google); return; }
    w.__bgoListo = () => ok(w.google!);
    w.gm_authFailure = () => window.dispatchEvent(new Event('google-maps-fallo'));
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${LLAVE_GOOGLE_MAPS}&v=weekly&language=es&region=CO&loading=async&callback=__bgoListo`;
    s.async = true;
    s.onerror = () => { promesa = null; mal(new Error('No se pudo cargar el mapa. Revise la señal.')); };
    document.head.appendChild(s);
  });
  return promesa;
}
