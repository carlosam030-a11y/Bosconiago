// Lista de resultados mientras la persona escribe a dónde va (se usa abajo en el inicio y en el buscador).
// Orden: lugares cargados por el administrador (sin señal también), luego el mapa de internet dentro de Bosconia.
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Clock, MapPin, Navigation } from 'lucide-react';
import { leerRecientes, listarLugares, type CategoriaLugar, type Punto } from '../lib/datos';
import { buscarEnInternet, filtrarLugares, NOMBRE_CATEGORIA, ubicarResultado, type ResultadoInternet } from '../lib/lugares';
import { useDatos, useSesion } from '../lib/sesion';
import { IconoCategoria } from './Iconos';

interface Props {
  texto: string;
  categoria?: CategoriaLugar | null;
  verRecientes?: boolean;
  alEscoger: (p: Punto) => void;
  alFijarMapa: () => void;
  extraArriba?: React.ReactNode;
  ampliado?: boolean; // destino: también se aceptan los pueblos cercanos (sin mostrarlos como atajos)
}

export default function ResultadosLugar({ texto, categoria = null, verRecientes = true, alEscoger, alFijarMapa, extraArriba, ampliado = false }: Props) {
  const { usuario } = useSesion();
  const lugares = useDatos(listarLugares) ?? [];
  const recientes = useMemo(() => (usuario ? leerRecientes(usuario.id) : []), [usuario]);
  const buscar = useDeferredValue(texto.trim());
  const [enInternet, setEnInternet] = useState<ResultadoInternet[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [ubicando, setUbicando] = useState('');

  async function escogerDeGoogle(r: ResultadoInternet) {
    setUbicando(r.nombre);
    try {
      const p = await ubicarResultado(r, ampliado);
      if (p) alEscoger({ lat: p.lat, lng: p.lng, nombre: p.nombre, referencia: '' });
      else setFallo(true);
    } catch { setFallo(true); } finally { setUbicando(''); }
  }

  useEffect(() => {
    setEnInternet([]);
    setBuscando(false);
    setFallo(false);
    if (buscar.length < 3) return;
    const control = new AbortController();
    const t = setTimeout(() => {
      setBuscando(true);
      buscarEnInternet(buscar, control.signal, ampliado)
        .then((r) => { if (!control.signal.aborted) setEnInternet(r); })
        .catch(() => { if (!control.signal.aborted) setFallo(true); })
        .finally(() => { if (!control.signal.aborted) setBuscando(false); });
    }, 650);
    return () => { clearTimeout(t); control.abort(); };
  }, [buscar, ampliado]);

  const locales = filtrarLugares(lugares, buscar, categoria);
  const mostrarRecientes = verRecientes && !buscar && !categoria && recientes.length > 0;

  return (
    <div className="resultados">
      {extraArriba}
      {locales.length > 0 && <div className="lista-titulo">{categoria ? NOMBRE_CATEGORIA[categoria] : buscar ? 'Lugares de Bosconia' : 'Sitios más pedidos'}</div>}
      {locales.slice(0, buscar ? 20 : 8).map((l) => (
        <Fila key={l.id} icono={<IconoCategoria categoria={l.categoria} tamano={18} />} titulo={l.nombre}
          detalle={l.direccion || NOMBRE_CATEGORIA[l.categoria]}
          alTocar={() => alEscoger({ lat: l.lat, lng: l.lng, nombre: l.nombre, referencia: '' })} />
      ))}

      {mostrarRecientes && (
        <>
          <div className="lista-titulo">Recientes</div>
          {recientes.map((r) => (
            <Fila key={r.nombre} icono={<Clock size={18} />} titulo={r.nombre ?? ''} detalle={r.referencia || 'Bosconia'} alTocar={() => alEscoger({ ...r, referencia: '' })} />
          ))}
        </>
      )}

      {!categoria && enInternet.length > 0 && (
        <>
          <div className="lista-titulo">Resultados</div>
          {enInternet.map((r) => (
            <Fila key={r.prediccion.placeId} icono={<MapPin size={18} />} titulo={ubicando === r.nombre ? 'Ubicando…' : r.nombre} detalle={r.detalle}
              alTocar={() => void escogerDeGoogle(r)} />
          ))}
        </>
      )}

      {buscar.length >= 2 && locales.length === 0 && enInternet.length === 0 && (
        <div className="lista-vacia">{buscando ? 'Buscando…' : fallo ? 'No se pudo buscar en este momento (revise la señal). Ubíquelo en el mapa:' : `No encontramos “${buscar}”. Ubíquelo en el mapa:`}</div>
      )}
      <Fila icono={<Navigation size={18} />} titulo="Fijar en el mapa" detalle="Mueva el mapa hasta el punto exacto" alTocar={alFijarMapa} />
    </div>
  );
}

export function Fila({ icono, titulo, detalle, alTocar }: { icono: React.ReactNode; titulo: string; detalle: string; alTocar: () => void }) {
  return (
    <button className="fila-lugar" onMouseDown={(e) => e.preventDefault()} onClick={alTocar}>
      <span className="icono-lugar grande">{icono}</span>
      <span className="opcion-texto"><strong>{titulo}</strong><small>{detalle}</small></span>
    </button>
  );
}
