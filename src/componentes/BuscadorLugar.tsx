// Pantalla para escoger origen y destino ESCRIBIENDO, como en Uber/inDrive:
// sitios conocidos de Bosconia (mercado, el cruce, plaza, hospital…), búsqueda por nombre o dirección,
// filtro por categoría, lugares recientes y, si no aparece, "Fijar en el mapa".
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Crosshair, X } from 'lucide-react';
import { listarLugares, type CategoriaLugar, type Punto } from '../lib/datos';
import { CATEGORIAS } from '../lib/lugares';
import type { LatLng } from '../lib/geo';
import { useDatos } from '../lib/sesion';
import ResultadosLugar, { Fila } from './ResultadosLugar';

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
  const lugares = useDatos(listarLugares) ?? [];
  const [campo, setCampo] = useState<Campo>(campoInicial);
  const [textos, setTextos] = useState({ origen: origen?.nombre ?? '', destino: destino?.nombre ?? '' });
  const [categoria, setCategoria] = useState<CategoriaLugar | null>(null);
  const entradas = { origen: useRef<HTMLInputElement>(null), destino: useRef<HTMLInputElement>(null) };

  const texto = textos[campo];
  // Si el texto es el nombre del punto ya escogido, mostramos todo (la persona está mirando, no buscando).
  const escogido = campo === 'origen' ? origen : destino;
  const buscandoTexto = escogido?.nombre === texto ? '' : texto;

  useEffect(() => { entradas[campo].current?.focus(); }, [campo]); // eslint-disable-line react-hooks/exhaustive-deps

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
        <ResultadosLugar texto={buscandoTexto} categoria={categoria} verRecientes={campo === 'destino'}
          ampliado={campo === 'destino'} alSugerir={(t) => escribir(campo, t)}
          alEscoger={escoger} alFijarMapa={() => alFijarMapa(campo)}
          extraArriba={campo === 'origen' && gps && !buscandoTexto ? (
            <Fila icono={<Crosshair size={18} />} titulo="Mi ubicación actual" detalle="Según el GPS del teléfono"
              alTocar={() => escoger({ ...gps, nombre: 'Mi ubicación actual', referencia: origen?.referencia ?? '' })} />
          ) : null} />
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
