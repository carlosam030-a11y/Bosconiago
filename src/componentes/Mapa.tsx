// Mapa de Bosconia con Google Maps (el mismo mapa que la gente ya conoce de Uber/inDrive).
// Pines dibujados en el código: recogida = círculo negro, destino = pin amarillo con cuadro negro.
// Modo "fijar": el pin queda quieto en el centro y la persona mueve el mapa debajo, como en Uber.
import { useEffect, useRef, useState } from 'react';
import { cargarGoogle } from '../lib/google';
import { BOSCONIA, RADIO_SERVICIO_KM, type LatLng } from '../lib/geo';

interface Props {
  origen?: LatLng | null;
  destino?: LatLng | null;
  alTocar?: (p: LatLng) => void;
  fijar?: 'origen' | 'destino' | null;
  alMover?: (p: LatLng) => void;
  centro?: LatLng | null;
  alto?: string;
  relleno?: { arriba?: number; abajo?: number };
  children?: React.ReactNode;
}

const SVG_ORIGEN = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="#111214" stroke="#fff" stroke-width="3"/><circle cx="14" cy="14" r="4.5" fill="#fff"/></svg>';

export function svgPinDestino(tamano = 40) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamano * 0.8}" height="${tamano}" viewBox="0 0 32 40"><path d="M16 1C7.7 1 1 7.6 1 15.8 1 26.9 16 39 16 39s15-12.1 15-23.2C31 7.6 24.3 1 16 1z" fill="#ffc21a" stroke="#111214" stroke-width="2.5"/><rect x="11" y="11" width="10" height="10" rx="1.5" fill="#111214"/></svg>`;
}

const svgUrl = (svg: string) => 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);

// Estilo del mapa: limpio, sin tanta propaganda de negocios, calles claras.
const ESTILO: google.maps.MapTypeStyle[] = [
  { featureType: 'poi.business', stylers: [{ visibility: 'simplified' }] },
  { featureType: 'poi', elementType: 'labels.icon', stylers: [{ saturation: -60 }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#fdfcf8' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#ffe8a3' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#f2c94c' }] },
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#f2f1ec' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#c9e4f0' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

export default function Mapa({ origen, destino, alTocar, fijar, alMover, centro, alto = '46dvh', relleno, children }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<google.maps.Map | null>(null);
  const dibujos = useRef<(google.maps.Marker | google.maps.Polyline)[]>([]);
  const tocar = useRef(alTocar);
  const mover = useRef(alMover);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState('');
  const [moviendo, setMoviendo] = useState(false);
  tocar.current = alTocar;
  mover.current = alMover;

  // Crear el mapa una sola vez.
  useEffect(() => {
    let vivo = true;
    const fallo = () => setError('Google no aceptó la llave del mapa. Avísele al administrador.');
    window.addEventListener('google-maps-fallo', fallo);
    cargarGoogle().then(async () => {
      if (!vivo || !caja.current || mapa.current) return;
      const { Map, Circle } = (await google.maps.importLibrary('maps')) as google.maps.MapsLibrary;
      const inicio = centro ?? origen ?? BOSCONIA;
      const m = new Map(caja.current, {
        center: inicio, zoom: 16, minZoom: 13, maxZoom: 20,
        disableDefaultUI: true, zoomControl: false, clickableIcons: false, gestureHandling: 'greedy',
        styles: ESTILO, backgroundColor: '#f2f1ec',
      });
      new Circle({ map: m, center: BOSCONIA, radius: RADIO_SERVICIO_KM * 1000, strokeColor: '#111214', strokeOpacity: .35, strokeWeight: 1.5, fillOpacity: 0, clickable: false });
      m.addListener('click', (e: google.maps.MapMouseEvent) => { if (e.latLng) tocar.current?.({ lat: e.latLng.lat(), lng: e.latLng.lng() }); });
      m.addListener('dragstart', () => setMoviendo(true));
      m.addListener('idle', () => { setMoviendo(false); const c = m.getCenter(); if (c) mover.current?.({ lat: c.lat(), lng: c.lng() }); });
      mapa.current = m;
      setListo(true);
    }).catch((e: Error) => setError(e.message));
    return () => { vivo = false; window.removeEventListener('google-maps-fallo', fallo); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Llevar el mapa a un punto.
  useEffect(() => {
    const m = mapa.current;
    if (!listo || !m || !centro) return;
    m.panTo(centro);
    if ((m.getZoom() ?? 0) < 17) m.setZoom(17);
  }, [listo, centro?.lat, centro?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dibujar puntos y ruta (en modo fijar no se dibuja el punto que se está fijando).
  useEffect(() => {
    const m = mapa.current;
    if (!listo || !m) return;
    dibujos.current.forEach((d) => d.setMap(null));
    dibujos.current = [];
    const a = fijar === 'origen' ? null : origen;
    const b = fijar === 'destino' ? null : destino;
    if (a) dibujos.current.push(new google.maps.Marker({ map: m, position: a, clickable: false, icon: { url: svgUrl(SVG_ORIGEN), anchor: new google.maps.Point(14, 14) } }));
    if (b) dibujos.current.push(new google.maps.Marker({ map: m, position: b, clickable: false, icon: { url: svgUrl(svgPinDestino(40)), anchor: new google.maps.Point(16, 39) } }));
    if (a && b && !fijar) {
      dibujos.current.push(new google.maps.Polyline({ map: m, path: curva(a, b), strokeColor: '#111214', strokeWeight: 5, strokeOpacity: .9, clickable: false }));
      const limites = new google.maps.LatLngBounds();
      limites.extend(a); limites.extend(b);
      m.fitBounds(limites, { top: (relleno?.arriba ?? 0) + 70, bottom: (relleno?.abajo ?? 0) + 60, left: 50, right: 50 });
      google.maps.event.addListenerOnce(m, 'idle', () => { if ((m.getZoom() ?? 0) > 17) m.setZoom(17); });
    } else if (!fijar && (a || b)) {
      m.panTo((a ?? b)!);
    }
  }, [listo, origen?.lat, origen?.lng, destino?.lat, destino?.lng, fijar]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`mapa ${moviendo ? 'mapa-moviendo' : ''}`} style={{ height: alto }}>
      <div ref={caja} className="mapa-lienzo" />
      {fijar && (
        <>
          <div className="mapa-centro-sombra" />
          <div className="mapa-centro" dangerouslySetInnerHTML={{ __html: fijar === 'destino' ? svgPinDestino(48) : svgPinOrigenAlto() }} />
        </>
      )}
      {error && <div className="mapa-aviso">{error}</div>}
      {children}
    </div>
  );
}

function svgPinOrigenAlto() {
  return '<svg width="30" height="48" viewBox="0 0 30 48"><line x1="15" y1="22" x2="15" y2="47" stroke="#111214" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="14" r="12" fill="#111214" stroke="#fff" stroke-width="3"/><circle cx="15" cy="14" r="4.5" fill="#fff"/></svg>';
}

// Línea suavemente curva entre los dos puntos (se ve más natural que una recta).
function curva(a: LatLng, b: LatLng): LatLng[] {
  const medio = { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
  const ctrl = { lat: medio.lat + (b.lng - a.lng) * 0.18, lng: medio.lng - (b.lat - a.lat) * 0.18 };
  const puntos: LatLng[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const u = 1 - t;
    puntos.push({ lat: u * u * a.lat + 2 * u * t * ctrl.lat + t * t * b.lat, lng: u * u * a.lng + 2 * u * t * ctrl.lng + t * t * b.lng });
  }
  return puntos;
}
