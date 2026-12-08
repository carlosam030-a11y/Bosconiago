// Mapa de Bosconia con OpenStreetMap (gratis, sin cuenta). Muestra el punto de recogida (verde) y el destino (amarillo).
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BOSCONIA, RADIO_SERVICIO_KM, type LatLng } from '../lib/geo';

interface Props {
  origen: LatLng | null;
  destino: LatLng | null;
  alTocar?: (p: LatLng) => void;
  alto?: string;
}

// Íconos dibujados (no imágenes de internet), para que se vean aun sin señal.
function pin(color: string, letra: string) {
  return L.divIcon({
    className: 'pin-mapa',
    html: `<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 1C8.2 1 1 8 1 16.7 1 28.5 17 43 17 43s16-14.5 16-26.3C33 8 25.8 1 17 1z" fill="${color}" stroke="#fff" stroke-width="2"/><text x="17" y="22" text-anchor="middle" font-size="14" font-weight="700" font-family="system-ui" fill="#fff">${letra}</text></svg>`,
    iconSize: [34, 44],
    iconAnchor: [17, 43],
  });
}
const PIN_ORIGEN = pin('#12804a', 'A');
const PIN_DESTINO = pin('#d99a00', 'B');

export default function Mapa({ origen, destino, alTocar, alto = '46dvh' }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const capas = useRef<L.LayerGroup | null>(null);
  const tocar = useRef(alTocar);
  const [sinFondo, setSinFondo] = useState(false);
  tocar.current = alTocar;

  // Crear el mapa una sola vez.
  useEffect(() => {
    if (!caja.current || mapa.current) return;
    const centro = L.latLng(BOSCONIA.lat, BOSCONIA.lng);
    const limite = centro.toBounds(RADIO_SERVICIO_KM * 2000 + 2000);
    const m = L.map(caja.current, {
      center: centro, zoom: 15, minZoom: 13, maxZoom: 19, maxBounds: limite, maxBoundsViscosity: 0.8,
      zoomControl: false, attributionControl: true,
    });
    let errores = 0;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).on('tileerror', () => { errores += 1; if (errores > 3) setSinFondo(true); })
      .on('tileload', () => setSinFondo(false))
      .addTo(m);
    m.attributionControl.setPrefix(false);
    L.control.zoom({ position: 'topright' }).addTo(m);
    // Zona de servicio: un círculo suave que marca hasta dónde llega la app.
    L.circle(centro, { radius: RADIO_SERVICIO_KM * 1000, color: '#0b5d33', weight: 1.5, fill: false, dashArray: '6 6', interactive: false }).addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => tocar.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    capas.current = L.layerGroup().addTo(m);
    mapa.current = m;
    // Si el tamaño de la caja cambia (teclado, giro), el mapa se acomoda.
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(caja.current);
    return () => { ro.disconnect(); m.remove(); mapa.current = null; };
  }, []);

  // Dibujar los puntos y encuadrarlos.
  useEffect(() => {
    const m = mapa.current;
    const g = capas.current;
    if (!m || !g) return;
    g.clearLayers();
    const puntos: L.LatLng[] = [];
    if (origen) { L.marker([origen.lat, origen.lng], { icon: PIN_ORIGEN, interactive: false }).addTo(g); puntos.push(L.latLng(origen.lat, origen.lng)); }
    if (destino) { L.marker([destino.lat, destino.lng], { icon: PIN_DESTINO, interactive: false }).addTo(g); puntos.push(L.latLng(destino.lat, destino.lng)); }
    if (origen && destino) {
      L.polyline(puntos, { color: '#0b5d33', weight: 4, dashArray: '2 10', lineCap: 'round', interactive: false }).addTo(g);
      m.fitBounds(L.latLngBounds(puntos), { paddingTopLeft: [50, 90], paddingBottomRight: [50, 50], maxZoom: 17 });
    } else if (puntos.length === 1) {
      m.setView(puntos[0], Math.max(m.getZoom(), 16));
    }
  }, [origen?.lat, origen?.lng, destino?.lat, destino?.lng]);

  return (
    <div className={`mapa ${sinFondo ? 'mapa-sin-fondo' : ''}`} style={{ height: alto }}>
      <div ref={caja} className="mapa-lienzo" />
      {sinFondo && <div className="mapa-aviso">Sin señal: el mapa de calles no cargó, pero puede marcar los puntos igual.</div>}
    </div>
  );
}
