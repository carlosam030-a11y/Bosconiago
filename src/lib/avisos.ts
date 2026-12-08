// Sonido y vibración para avisar (nueva solicitud, nueva oferta, el conductor llegó).
// El navegador solo deja sonar después de que la persona toque la pantalla una vez: por eso se "despierta" al primer toque.
let ctx: AudioContext | null = null;

function contexto(): AudioContext | null {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => contexto(), { once: true });
}

// Dos o tres notas cortas, claras, que se oyen en la calle.
export function sonar(tipo: 'solicitud' | 'oferta' | 'llego' = 'solicitud') {
  try { navigator.vibrate?.(tipo === 'llego' ? [300, 120, 300, 120, 300] : [200, 100, 200]); } catch { /* sin vibración */ }
  const c = contexto();
  if (!c) return;
  const notas = tipo === 'solicitud' ? [880, 1175, 1568] : tipo === 'oferta' ? [1047, 1319] : [784, 988, 784, 988];
  notas.forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + i * 0.16;
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.16);
  });
}

// Mantener la pantalla encendida mientras el conductor está conectado o en un viaje.
let candado: { release: () => Promise<void> } | null = null;
export async function pantallaEncendida(si: boolean) {
  try {
    const wl = (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    if (si && wl && !candado) candado = await wl.request('screen');
    if (!si && candado) { await candado.release(); candado = null; }
  } catch { candado = null; }
}

// Enlaces para llamar, escribir por WhatsApp y abrir la ruta en Google Maps (gratis: abre la app de mapas del teléfono).
export const enlaceLlamar = (tel: string) => `tel:+57${tel}`;
export const enlaceWhatsapp = (tel: string, texto = '') => `https://wa.me/57${tel}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
export const enlaceRuta = (p: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`;
