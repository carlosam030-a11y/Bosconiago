// Mapa de Bosconia. Fondo de calles de OpenStreetMap con colores suavizados (CSS .capa-calles) para que se vea limpio.
// Pines dibujados en el código (no imágenes de internet): punto de recogida negro y destino amarillo.
// Modo "fijar": el pin queda quieto en el centro y la persona mueve el mapa debajo, como en Uber.
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BOSCONIA, RADIO_SERVICIO_KM, type LatLng } from '../lib/geo';

interface Props {
  origen?: LatLng | null;
  destino?: LatLng | null;
  alTocar?: (p: LatLng) => void;
  // Modo fijar en el mapa
  fijar?: 'origen' | 'destino' | null;
  alMover?: (p: LatLng) => void;
  centro?: LatLng | null; // a dónde llevar el mapa
  alto?: string;
  relleno?: { arriba?: number; abajo?: number }; // espacio que tapan otras cosas, para encuadrar bien la ruta
  children?: React.ReactNode;
}

const PIN_ORIGEN = L.divIcon({
  className: 'pin-mapa',
  html: '<svg width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="#111214" stroke="#fff" stroke-width="3"/><circle cx="14" cy="14" r="4.5" fill="#fff"/></svg>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export function svgPinDestino(tamano = 40) {
  return `<svg width="${tamano * 0.8}" height="${tamano}" viewBox="0 0 32 40"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 26.9 16 39 16 39s15-12.1 15-23.2C31 7.6 24.3 1 16 1z" fill="#ffc21a" stroke="#111214" stroke-width="2.5"/><rect x="11" y="11" width="10" height="10" rx="1.5" fill="#111214"/></svg>`;
}

const PIN_DESTINO = L.divIcon({ className: 'pin-mapa', html: svgPinDestino(40), iconSize: [32, 40], iconAnchor: [16, 39] });

export default function Mapa({ origen, destino, alTocar, fijar, alMover, centro, alto = '46dvh', relleno, children }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const capas = useRef<L.LayerGroup | null>(null);
  const tocar = useRef(alTocar);
  const mover = useRef(alMover);
  const [sinFondo, setSinFondo] = useState(false);
  const [moviendo, setMoviendo] = useState(false);
  tocar.current = alTocar;
  mover.current = alMover;

  // Crear el mapa una sola vez.
  useEffect(() => {
    if (!caja.current || mapa.current) return;
    const c = L.latLng(BOSCONIA.lat, BOSCONIA.lng);
    const m = L.map(caja.current, {
      center: c, zoom: 15, minZoom: 13, maxZoom: 19, maxBounds: c.toBounds(RADIO_SERVICIO_KM * 2000 + 3000), maxBoundsViscosity: 0.8,
      zoomControl: false,
    });
    m.attributionControl.setPrefix(false);
    let errores = 0;
    // OpenStreetMap (gratis, sin llave). CARTO empezó a pedir llave y dejó el mapa en blanco (2026-12-08).
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, className: 'capa-calles',
      attribution: '© OpenStreetMap',
    }).on('tileerror', () => { errores += 1; if (errores > 3) setSinFondo(true); })
      .on('tileload', () => setSinFondo(false))
      .addTo(m);
    // Zona de servicio: hasta dónde llega la app.
    L.circle(c, { radius: RADIO_SERVICIO_KM * 1000, color: '#111214', weight: 1.2, opacity: .5, fill: false, dashArray: '4 8', interactive: false }).addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => tocar.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    m.on('movestart', () => setMoviendo(true));
    m.on('moveend', () => { setMoviendo(false); const k = m.getCenter(); mover.current?.({ lat: k.lat, lng: k.lng }); });
    capas.current = L.layerGroup().addTo(m);
    mapa.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(caja.current);
    return () => { ro.disconnect(); m.remove(); mapa.current = null; };
  }, []);

  // Llevar el mapa a un punto.
  useEffect(() => {
    if (centro && mapa.current) mapa.current.setView([centro.lat, centro.lng], Math.max(mapa.current.getZoom(), 17), { animate: true });
  }, [centro?.lat, centro?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dibujar puntos y ruta (en modo fijar no se dibuja el punto que se está fijando).
  useEffect(() => {
    const m = mapa.current;
    const g = capas.current;
    if (!m || !g) return;
    g.clearLayers();
    const a = fijar === 'origen' ? null : origen;
    const b = fijar === 'destino' ? null : destino;
    if (a) L.marker([a.lat, a.lng], { icon: PIN_ORIGEN, interactive: false }).addTo(g);
    if (b) L.marker([b.lat, b.lng], { icon: PIN_DESTINO, interactive: false }).addTo(g);
    if (a && b && !fijar) {
      L.polyline(curva(a, b), { color: '#111214', weight: 4.5, opacity: .9, lineCap: 'round', interactive: false }).addTo(g);
      m.fitBounds(L.latLngBounds([[a.lat, a.lng], [b.lat, b.lng]]), {
        paddingTopLeft: [50, (relleno?.arriba ?? 0) + 60], paddingBottomRight: [50, (relleno?.abajo ?? 0) + 50], maxZoom: 17,
      });
    } else if (!fijar && (a || b)) {
      const p = (a ?? b)!;
      m.setView([p.lat, p.lng], Math.max(m.getZoom(), 16));
    }
  }, [origen?.lat, origen?.lng, destino?.lat, destino?.lng, fijar]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`mapa ${sinFondo ? 'mapa-sin-fondo' : ''} ${moviendo ? 'mapa-moviendo' : ''}`} style={{ height: alto }}>
      <div ref={caja} className="mapa-lienzo" />
      {fijar && (
        <>
          <div className="mapa-centro-sombra" />
          <div className="mapa-centro" dangerouslySetInnerHTML={{ __html: fijar === 'destino' ? svgPinDestino(48) : svgPinOrigenAlto() }} />
        </>
      )}
      {sinFondo && <div className="mapa-aviso">Sin señal: las calles no cargaron, pero puede marcar los puntos igual.</div>}
      {children}
    </div>
  );
}

function svgPinOrigenAlto() {
  return '<svg width="30" height="48" viewBox="0 0 30 48"><line x1="15" y1="22" x2="15" y2="47" stroke="#111214" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="14" r="12" fill="#111214" stroke="#fff" stroke-width="3"/><circle cx="15" cy="14" r="4.5" fill="#fff"/></svg>';
}

// Línea suavemente curva entre los dos puntos (se ve más natural que una recta, como en las apps de viajes).
function curva(a: LatLng, b: LatLng): L.LatLngExpression[] {
  const medio = { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
  const dx = b.lng - a.lng;
  const dy = b.lat - a.lat;
  const ctrl = { lat: medio.lat + dx * 0.18, lng: medio.lng - dy * 0.18 };
  const puntos: L.LatLngExpression[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const u = 1 - t;
    puntos.push([u * u * a.lat + 2 * u * t * ctrl.lat + t * t * b.lat, u * u * a.lng + 2 * u * t * ctrl.lng + t * t * b.lng]);
  }
  return puntos;
}
