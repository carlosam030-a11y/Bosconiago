// Lugares de Bosconia (solo administrador): los sitios que la gente busca escribiendo
// (mercado, el cruce, plaza, hospital, barrios…). Se ubican una vez en el mapa y quedan para todos.
import { useEffect, useState } from 'react';
import { ArrowLeft, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { borrarLugar, guardarLugar, listarLugares, type CategoriaLugar } from '../lib/datos';
import { buscarEnInternet, CATEGORIAS, LUGARES_SUGERIDOS, NOMBRE_CATEGORIA, normalizar, ubicarResultado, type ResultadoInternet } from '../lib/lugares';
import { BOSCONIA, dentroDeBosconia, type LatLng } from '../lib/geo';
import { useDatos } from '../lib/sesion';
import { IconoCategoria } from '../componentes/Iconos';
import { Aviso } from '../componentes/Comunes';
import Mapa from '../componentes/Mapa';

type Borrador = { id?: string; nombre: string; categoria: CategoriaLugar; direccion: string; lat: number; lng: number };

export default function AdminLugares() {
  const lugares = useDatos(listarLugares) ?? [];
  const [editando, setEditando] = useState<Borrador | null>(null);
  const faltan = LUGARES_SUGERIDOS.filter((s) => !lugares.some((l) => normalizar(l.nombre) === normalizar(s.nombre)));

  const nuevo = (nombre = '', categoria: CategoriaLugar = 'otro') => setEditando({ nombre, categoria, direccion: '', ...BOSCONIA });

  return (
    <>
      <p className="apagado nota-tarifas">Los pasajeros escriben “mercado”, “hospital” o “el cruce” y les sale el sitio. Ubique aquí los lugares más pedidos de Bosconia.</p>
      <button className="boton boton-principal" onClick={() => nuevo()}><Plus size={18} /> Agregar lugar</button>

      {faltan.length > 0 && (
        <>
          <div className="subtitulo">Sugeridos para ubicar</div>
          <div className="chips">
            {faltan.map((s) => <button key={s.nombre} onClick={() => nuevo(s.nombre, s.categoria)}>+ {s.nombre}</button>)}
          </div>
        </>
      )}

      <div className="subtitulo">Lugares cargados ({lugares.length})</div>
      {lugares.length === 0 && <section className="tarjeta vacio">Todavía no hay lugares. Empiece por los sugeridos.</section>}
      {lugares.length > 0 && (
        <section className="tarjeta lista-simple">
          {lugares.map((l) => (
            <div key={l.id} className="lugar-fila">
              <span className="icono-lugar grande"><IconoCategoria categoria={l.categoria} tamano={18} /></span>
              <span className="opcion-texto"><strong>{l.nombre}</strong><small>{NOMBRE_CATEGORIA[l.categoria]}{l.direccion ? ' · ' + l.direccion : ''}</small></span>
              <button className="boton-icono" aria-label={`Editar ${l.nombre}`} onClick={() => setEditando({ ...l, direccion: l.direccion ?? '' })}><Pencil size={17} /></button>
            </div>
          ))}
        </section>
      )}

      {editando && <EditorLugar inicial={editando} alCerrar={() => setEditando(null)} />}
    </>
  );
}

function EditorLugar({ inicial, alCerrar }: { inicial: Borrador; alCerrar: () => void }) {
  const [b, setB] = useState<Borrador>(inicial);
  const [centro, setCentro] = useState<LatLng>({ lat: inicial.lat, lng: inicial.lng });
  const [irA, setIrA] = useState<LatLng | null>({ lat: inicial.lat, lng: inicial.lng });
  const [buscar, setBuscar] = useState('');
  const [resultados, setResultados] = useState<ResultadoInternet[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    setResultados([]);
    if (buscar.trim().length < 3) return;
    const c = new AbortController();
    const t = setTimeout(() => { buscarEnInternet(buscar, c.signal).then(setResultados).catch(() => setResultados([])); }, 500);
    return () => { clearTimeout(t); c.abort(); };
  }, [buscar]);

  async function guardar() {
    setError('');
    if (!dentroDeBosconia(centro)) { setError('El punto está fuera de Bosconia.'); return; }
    try {
      await guardarLugar({ id: b.id, nombre: b.nombre, categoria: b.categoria, direccion: b.direccion.trim() || undefined, lat: centro.lat, lng: centro.lng });
      alCerrar();
    } catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="buscador" role="dialog" aria-label="Lugar">
      <div className="buscador-cabeza">
        <div className="buscador-titulo">
          <button className="boton-icono" onClick={alCerrar} aria-label="Volver"><ArrowLeft size={20} /></button>
          {b.id ? 'Editar lugar' : 'Nuevo lugar'}
        </div>
      </div>
      <div className="buscador-lista" style={{ padding: 0 }}>
        <Mapa fijar="destino" centro={irA} alMover={setCentro} alto="42dvh" />
        <div className="contenido formulario">
          <div className="campo-con-icono campo"><Search size={18} />
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar en Google (ej: Iglesia del Carmen)" style={{ paddingLeft: 40 }} />
          </div>
          {resultados.length > 0 && (
            <section className="tarjeta lista-simple">
              {resultados.map((r) => (
                <button key={r.prediccion.placeId} className="fila-lugar" style={{ padding: '10px 0' }}
                  onClick={() => void ubicarResultado(r).then((p) => {
                    if (!p) return;
                    setIrA({ lat: p.lat, lng: p.lng }); setBuscar('');
                    setB((x) => ({ ...x, nombre: x.nombre || p.nombre, direccion: x.direccion || (p.direccion ?? '').replace(/, Colombia$/, '') }));
                  })}>
                  <span className="opcion-texto"><strong>{r.nombre}</strong><small>{r.detalle}</small></span>
                </button>
              ))}
            </section>
          )}
          <Aviso>Mueva el mapa hasta que el pin quede encima del sitio.</Aviso>
          <label className="campo"><span>Nombre del lugar</span>
            <input value={b.nombre} onChange={(e) => setB({ ...b, nombre: e.target.value })} placeholder="Ej: Mercado público" />
          </label>
          <div className="campo"><span>Tipo de lugar</span>
            <div className="chips">
              {CATEGORIAS.map((c) => (
                <button type="button" key={c.id} className={b.categoria === c.id ? 'activo' : ''} onClick={() => setB({ ...b, categoria: c.id })}>{c.nombre}</button>
              ))}
            </div>
          </div>
          <label className="campo"><span>Dirección <small>(opcional)</small></span>
            <input value={b.direccion} onChange={(e) => setB({ ...b, direccion: e.target.value })} placeholder="Ej: Calle 10 # 5-20" />
          </label>
          {error && <Aviso tipo="error">{error}</Aviso>}
          <button className="boton boton-principal" onClick={() => void guardar()}>Guardar lugar</button>
          {b.id && (
            <button className="boton boton-rojo" onClick={() => void borrarLugar(b.id!).then(alCerrar)}><Trash2 size={18} /> Borrar lugar</button>
          )}
        </div>
      </div>
    </div>
  );
}

