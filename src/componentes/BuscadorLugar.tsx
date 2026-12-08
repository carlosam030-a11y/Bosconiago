// Pantalla para escoger origen y destino ESCRIBIENDO, como en Uber/inDrive:
// sitios conocidos de Bosconia (mercado, el cruce, plaza, hospital…), búsqueda por nombre o dirección,
// filtro por categoría, lugares recientes y, si no aparece, "Fijar en el mapa".
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Clock, Crosshair, Globe, MapPin, X } from 'lucide-react';
import { leerRecientes, listarLugares, type CategoriaLugar, type Punto } from '../lib/datos';
import { buscarEnInternet, CATEGORIAS, filtrarLugares, NOMBRE_CATEGORIA, type ResultadoInternet } from '../lib/lugares';
import type { LatLng } from '../lib/geo';
import { useDatos, useSesion } from '../lib/sesion';
import { IconoCategoria } from './Iconos';

type Campo = 'origen' | 'destino';

interface Props {
  campoInicial: Campo;
  origen: Punto | null;
  destino: Punto | null;
  gps: LatLng | null;
  alListo: (origen: Punto, destino: Punto) => void;
  alCambiar: (campo: Campo, p: Punto | null) => void;
  alFijarMapa: (campo: Campo) => void;
  alCerrar: () => void;
}

export default function BuscadorLugar({ campoInicial, origen, destino, gps, alListo, alCambiar, alFijarMapa, alCerrar }: Props) {
  const { usuario } = useSesion();
  const lugares = useDatos(listarLugares) ?? [];
  const recientes = useMemo(() => (usuario ? leerRecientes(usuario.id) : []), [usuario]);
  const [campo, setCampo] = useState<Campo>(campoInicial);
  const [textos, setTextos] = useState({ origen: origen?.nombre ?? '', destino: destino?.nombre ?? '' });
  const [categoria, setCategoria] = useState<CategoriaLugar | null>(null);
  const [enInternet, setEnInternet] = useState<ResultadoInternet[]>([]);
  const [buscando, setBuscando] = useState(false);
  const entradas = { origen: useRef<HTMLInputElement>(null), destino: useRef<HTMLInputElement>(null) };

  const texto = textos[campo];
  const textoDiferido = useDeferredValue(texto);
  // Si el texto es el nombre del punto ya escogido, mostramos todo (la persona está mirando, no buscando).
  const escogido = campo === 'origen' ? origen : destino;
  const buscandoTexto = escogido?.nombre === texto ? '' : textoDiferido;

  useEffect(() => { entradas[campo].current?.focus(); }, [campo]); // eslint-disable-line react-hooks/exhaustive-deps

  // Resultados del mapa de internet (con señal), medio segundo después de dejar de escribir.
  useEffect(() => {
    setEnInternet([]);
    if (buscandoTexto.trim().length < 3) return;
    const control = new AbortController();
    const t = setTimeout(() => {
      setBuscando(true);
      buscarEnInternet(buscandoTexto + ' Bosconia', control.signal)
        .then(setEnInternet).catch(() => setEnInternet([])).finally(() => setBuscando(false));
    }, 550);
    return () => { clearTimeout(t); control.abort(); };
  }, [buscandoTexto]);

  const locales = filtrarLugares(lugares, buscandoTexto, categoria);
  const categoriasUsadas = CATEGORIAS.filter((c) => lugares.some((l) => l.categoria === c.id));

  function escoger(p: Punto) {
    alCambiar(campo, p);
    setTextos((t) => ({ ...t, [campo]: p.nombre ?? '' }));
    const o = campo === 'origen' ? p : origen;
    const d = campo === 'destino' ? p : destino;
    if (o && d) alListo(o, d);
    else setCampo(campo === 'origen' ? 'destino' : 'origen');
  }

  function escribir(c: Campo, v: string) {
    setTextos((t) => ({ ...t, [c]: v }));
    const actual = c === 'origen' ? origen : destino;
    if (actual && actual.nombre !== v) alCambiar(c, null);
  }

  const verRecientes = campo === 'destino' && !buscandoTexto && !categoria && recientes.length > 0;

  return (
    <div className="buscador" role="dialog" aria-label="Escoger ruta">
      <div className="buscador-cabeza">
        <div className="buscador-titulo">
          <button className="boton-icono" onClick={alCerrar} aria-label="Volver"><ArrowLeft size={20} /></button>
          ¿A dónde vas?
        </div>
        <div className="campos-ruta">
          <span className="marca-a" />
          <CampoRuta refInput={entradas.origen} valor={textos.origen} marcador={gps && !origen ? 'Mi ubicación actual' : 'Dónde lo recogen'}
            alEnfocar={() => setCampo('origen')} alEscribir={(v) => escribir('origen', v)} />
          <span className="marca-b" />
          <CampoRuta refInput={entradas.destino} valor={textos.destino} marcador="Escriba a dónde va"
            alEnfocar={() => setCampo('destino')} alEscribir={(v) => escribir('destino', v)} />
        </div>
        {categoriasUsadas.length > 0 && (
          <div className="chips chips-fila">
            <button className={!categoria ? 'activo' : ''} onClick={() => setCategoria(null)}>Todo</button>
            {categoriasUsadas.map((c) => (
              <button key={c.id} className={categoria === c.id ? 'activo' : ''} onClick={() => setCategoria(categoria === c.id ? null : c.id)}>{c.nombre}</button>
            ))}
          </div>
        )}
      </div>

      <div className="buscador-lista">
        {campo === 'origen' && gps && !buscandoTexto && (
          <Fila icono={<Crosshair size={18} />} titulo="Mi ubicación actual" detalle="Según el GPS del teléfono"
            alTocar={() => escoger({ ...gps, nombre: 'Mi ubicación actual', referencia: origen?.referencia ?? '' })} />
        )}
        <Fila icono={<MapPin size={18} />} titulo="Fijar en el mapa" detalle="Mueva el mapa hasta el punto exacto" alTocar={() => alFijarMapa(campo)} />

        {verRecientes && (
          <>
            <div className="lista-titulo">Recientes</div>
            {recientes.map((r) => (
              <Fila key={r.nombre} icono={<Clock size={18} />} titulo={r.nombre ?? ''} detalle={r.referencia || 'Bosconia'} alTocar={() => escoger({ ...r, referencia: '' })} />
            ))}
          </>
        )}

        {locales.length > 0 && <div className="lista-titulo">{categoria ? NOMBRE_CATEGORIA[categoria] : 'Lugares de Bosconia'}</div>}
        {locales.map((l) => (
          <Fila key={l.id} icono={<IconoCategoria categoria={l.categoria} tamano={18} />} titulo={l.nombre}
            detalle={l.direccion || NOMBRE_CATEGORIA[l.categoria]}
            alTocar={() => escoger({ lat: l.lat, lng: l.lng, nombre: l.nombre, referencia: '' })} />
        ))}

        {!categoria && enInternet.length > 0 && (
          <>
            <div className="lista-titulo">Más resultados en el mapa</div>
            {enInternet.map((r) => (
              <Fila key={r.nombre + r.lat} icono={<Globe size={18} />} titulo={r.nombre} detalle={r.detalle}
                alTocar={() => escoger({ lat: r.lat, lng: r.lng, nombre: r.nombre, referencia: '' })} />
            ))}
          </>
        )}

        {buscandoTexto.trim().length >= 2 && locales.length === 0 && enInternet.length === 0 && (
          <div className="lista-vacia">
            {buscando ? 'Buscando…' : <>“{buscandoTexto}” todavía no está en la lista de lugares de Bosconia. Toque <strong>Fijar en el mapa</strong>, mueva el mapa hasta el sitio y escriba el nombre o la dirección para el conductor.</>}
          </div>
        )}
        {!buscandoTexto && lugares.length === 0 && (
          <div className="lista-vacia">Escriba el nombre del sitio o la dirección (por ejemplo “mercado”, “hospital”, “calle 10”).</div>
        )}
      </div>
    </div>
  );
}

function CampoRuta({ refInput, valor, marcador, alEnfocar, alEscribir }: {
  refInput: React.RefObject<HTMLInputElement>; valor: string; marcador: string; alEnfocar: () => void; alEscribir: (v: string) => void;
}) {
  return (
    <div className="campo-ruta">
      <input ref={refInput} value={valor} placeholder={marcador} onFocus={(e) => { alEnfocar(); e.target.select(); }}
        onChange={(e) => alEscribir(e.target.value)} enterKeyHint="search" autoComplete="off" />
      {valor && <button aria-label="Borrar" onMouseDown={(e) => e.preventDefault()} onClick={() => { alEscribir(''); refInput.current?.focus(); }}><X size={18} /></button>}
    </div>
  );
}

function Fila({ icono, titulo, detalle, alTocar }: { icono: React.ReactNode; titulo: string; detalle: string; alTocar: () => void }) {
  return (
    <button className="fila-lugar" onClick={alTocar}>
      <span className="icono-lugar grande">{icono}</span>
      <span className="opcion-texto"><strong>{titulo}</strong><small>{detalle}</small></span>
    </button>
  );
}
