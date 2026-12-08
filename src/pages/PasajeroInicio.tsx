// Pantallas del pasajero, inspiradas en Uber e inDrive:
// 1) Inicio: mapa grande y "¿A dónde vas?" con atajos a sitios conocidos.
// 2) Buscador: escribir el sitio o la dirección, filtrar por categoría (o fijar en el mapa).
// 3) Fijar en el mapa: el pin queda en el centro y se mueve el mapa.
// 4) Confirmar: vehículo, precio ofrecido (regateo), referencia y nota para el conductor.
// 5) Esperando: buscando conductor, subir la oferta o cancelar.
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Banknote, ChevronRight, Clock, Crosshair, Minus, Package, Plus, Search, X } from 'lucide-react';
import {
  cambiarOferta, cancelarViaje, guardarReciente, NOMBRE_PAGO, SERVICIO, leerConfig, leerRecientes, listarLugares, NOMBRE_VEHICULO, pedirViaje, pesos, viajeActivoDe,
  type MetodoPago, type Punto, type TipoVehiculo, type Viaje,
} from '../lib/datos';
import { alcanzaMoto, BOSCONIA, dentroDeBosconia, destinoPermitido, distanciaPorCalleKm, precioSugerido, textoDistancia, type LatLng } from '../lib/geo';
import { useDatos, useSesion } from '../lib/sesion';
import { IconoCategoria, IconoVehiculo } from '../componentes/Iconos';
import { Aviso, Barra } from '../componentes/Comunes';
import Mapa from '../componentes/Mapa';
import BuscadorLugar from '../componentes/BuscadorLugar';
import ResultadosLugar from '../componentes/ResultadosLugar';

const TIPOS: { tipo: TipoVehiculo; detalle: string }[] = [
  { tipo: 'moto', detalle: '1 pasajero · el más rápido' },
  { tipo: 'motocarro', detalle: 'Hasta 3 pasajeros o carga' },
  { tipo: 'carro', detalle: 'Viajes fuera de Bosconia · hasta 4' },
];

type Vista = 'inicio' | 'buscar' | 'fijar' | 'confirmar';
type Campo = 'origen' | 'destino';

export default function PasajeroInicio() {
  const { usuario } = useSesion();
  const viaje = useDatos(() => viajeActivoDe(usuario?.id ?? ''), [usuario?.id]);
  if (viaje === undefined) return <div className="pantalla"><Barra /></div>;
  return viaje ? <Esperando viaje={viaje} /> : <PedirViaje />;
}

// Lee el GPS una vez al abrir.
function useGps() {
  const [gps, setGps] = useState<LatLng | null>(null);
  const [estado, setEstado] = useState<'buscando' | 'ok' | 'fuera' | 'error'>('buscando');
  const leer = () => {
    if (!navigator.geolocation) { setEstado('error'); return; }
    setEstado('buscando');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (!dentroDeBosconia(p)) { setEstado('fuera'); return; }
        setGps(p); setEstado('ok');
      },
      () => setEstado('error'),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  };
  useEffect(leer, []);
  return { gps, estado, leer };
}

function PedirViaje() {
  const { usuario } = useSesion();
  const { gps, estado: estadoGps, leer: leerGps } = useGps();
  const lugares = useDatos(listarLugares) ?? [];
  const [vista, setVista] = useState<Vista>('inicio');
  const [origen, setOrigen] = useState<Punto | null>(null);
  const [destino, setDestino] = useState<Punto | null>(null);
  const [campo, setCampo] = useState<Campo>('destino');
  const [centroMapa, setCentroMapa] = useState<LatLng | null>(null);
  const [texto, setTexto] = useState('');
  const [enfocado, setEnfocado] = useState(false);
  const escribiendo = enfocado || texto.length > 0;

  // Cuando el GPS responde, ese es el punto de recogida (si la persona no ha escogido otro).
  useEffect(() => {
    if (gps && !origen) setOrigen({ ...gps, nombre: 'Mi ubicación actual', referencia: '' });
  }, [gps]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiar = (c: Campo, p: Punto | null) => (c === 'origen' ? setOrigen(p) : setDestino(p));

  function irConfirmar(o: Punto | null, d: Punto | null) {
    if (!o) { setCampo('origen'); setVista('buscar'); return; }
    if (!d) { setCampo('destino'); setVista('buscar'); return; }
    setVista('confirmar');
  }

  function fijarEnMapa(c: Campo) {
    setCampo(c);
    const actual = c === 'origen' ? origen : destino;
    setCentroMapa(actual ?? gps ?? origen ?? BOSCONIA);
    setVista('fijar');
  }

  // Atajos del inicio: primero lo reciente del pasajero, luego los sitios más buscados del pueblo.
  const recientes = useMemo(() => (usuario ? leerRecientes(usuario.id) : []), [usuario]);
  const atajos = useMemo(() => {
    const orden = ['mercado', 'transporte', 'salud', 'plaza', 'gobierno', 'iglesia', 'educacion', 'comercio', 'barrio', 'otro'];
    return [...lugares].sort((a, b) => orden.indexOf(a.categoria) - orden.indexOf(b.categoria)).slice(0, 10);
  }, [lugares]);

  if (vista === 'fijar') {
    return <FijarEnMapa campo={campo} inicial={centroMapa ?? BOSCONIA} punto={campo === 'origen' ? origen : destino}
      alCancelar={() => setVista(origen && destino ? 'confirmar' : 'buscar')}
      alConfirmar={(p) => {
        cambiar(campo, p);
        const o = campo === 'origen' ? p : origen;
        const d = campo === 'destino' ? p : destino;
        if (o && d) setVista('confirmar');
        else { setCampo(o ? 'destino' : 'origen'); setVista('buscar'); }
      }} />;
  }

  if (vista === 'confirmar' && origen && destino) {
    return <Confirmar origen={origen} destino={destino}
      alCambiarReferencia={(r) => setOrigen({ ...origen, referencia: r })}
      alEditar={(c) => { setCampo(c); setVista('buscar'); }}
      alVolver={() => setVista('inicio')} />;
  }

  return (
    <div className="pantalla">
      <Barra />
      <Mapa origen={origen} alto={escribiendo ? '24dvh' : '56dvh'} centro={centroMapa}>
        <button className="boton-flotante redondo" style={{ right: 12, bottom: 34 }} aria-label="Mi ubicación"
          onClick={() => { leerGps(); if (gps) setCentroMapa({ ...gps }); }}>
          <Crosshair size={20} />
        </button>
      </Mapa>
      <div className="hoja">
        <main className="contenido">
          <h1 className="saludo">Hola, {usuario?.nombre.split(' ')[0]}</h1>
          <button className="origen-linea" onClick={() => { setCampo('origen'); setVista('buscar'); }}>
            <span className="marca-a" />
            <span>Recoger en <strong>{origen?.nombre ?? (estadoGps === 'buscando' ? 'buscando su ubicación…' : 'toque para escoger')}</strong></span>
            <span className="enlace-suave">Cambiar</span>
          </button>
          <div className={`campo-destino ${escribiendo ? 'activo' : ''}`}>
            <Search size={22} />
            <input value={texto} placeholder="¿A dónde vas?" enterKeyHint="search" autoComplete="off"
              onFocus={() => setEnfocado(true)} onBlur={() => { if (!texto) setEnfocado(false); }}
              onChange={(e) => setTexto(e.target.value)} />
            {escribiendo && (
              <button aria-label="Cerrar búsqueda" onMouseDown={(e) => e.preventDefault()} onClick={() => { setTexto(''); setEnfocado(false); (document.activeElement as HTMLElement | null)?.blur(); }}>
                <X size={20} />
              </button>
            )}
          </div>

          {escribiendo ? (
            <ResultadosLugar texto={texto} ampliado
              alEscoger={(d) => { setDestino(d); setTexto(''); setEnfocado(false); irConfirmar(origen, d); }}
              alFijarMapa={() => { setEnfocado(false); setTexto(''); fijarEnMapa('destino'); }} />
          ) : (
            <div className="atajos">
              {recientes.slice(0, 3).map((r) => (
                <button key={'r' + r.nombre} className="atajo" onClick={() => { const d = { ...r, referencia: '' }; setDestino(d); irConfirmar(origen, d); }}>
                  <span className="icono-lugar"><Clock size={15} /></span><span>{r.nombre}</span>
                </button>
              ))}
              {atajos.map((l) => (
                <button key={l.id} className="atajo" onClick={() => { const d = { lat: l.lat, lng: l.lng, nombre: l.nombre, referencia: '' }; setDestino(d); irConfirmar(origen, d); }}>
                  <span className="icono-lugar"><IconoCategoria categoria={l.categoria} tamano={15} /></span><span>{l.nombre}</span>
                </button>
              ))}
            </div>
          )}

          {!escribiendo && estadoGps === 'error' && <Aviso tipo="alerta">No pudimos leer su ubicación. Active el GPS o escoja dónde lo recogen al buscar.</Aviso>}
          {!escribiendo && estadoGps === 'fuera' && <Aviso tipo="alerta">Usted está fuera de Bosconia. Escoja dónde lo recogen dentro del pueblo.</Aviso>}

          {!escribiendo && <button className="tarjeta tarjeta-enlace" disabled>
            <span className="opcion-icono"><Package size={24} /></span>
            <span className="opcion-texto"><strong>Enviar un paquete</strong><small>Entregas dentro de Bosconia (próximamente)</small></span>
            <ChevronRight size={20} />
          </button>}
        </main>
      </div>

      {vista === 'buscar' && (
        <BuscadorLugar campoInicial={campo} origen={origen} destino={destino} gps={gps}
          alCambiar={cambiar} alFijarMapa={fijarEnMapa} alCerrar={() => setVista('inicio')}
          alListo={(o, d) => { setOrigen(o); setDestino(d); setVista('confirmar'); }} />
      )}
    </div>
  );
}

// ---------- Fijar en el mapa ----------

function FijarEnMapa({ campo, inicial, punto, alCancelar, alConfirmar }: {
  campo: Campo; inicial: LatLng; punto: Punto | null; alCancelar: () => void; alConfirmar: (p: Punto) => void;
}) {
  const [centro, setCentro] = useState<LatLng>(inicial);
  const [nombre, setNombre] = useState(punto?.nombre && punto.nombre !== 'Mi ubicación actual' ? punto.nombre : '');
  const [referencia, setReferencia] = useState(punto?.referencia ?? '');
  const dentro = campo === 'origen' ? dentroDeBosconia(centro) : destinoPermitido(centro);
  const inicialFijo = useMemo(() => inicial, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pantalla">
      <Barra />
      <Mapa fijar={campo} centro={inicialFijo} alMover={setCentro} alto="58dvh">
        <button className="boton-flotante" style={{ left: 12, top: 12 }} onClick={alCancelar}><ArrowLeft size={18} /> Volver</button>
      </Mapa>
      <div className="hoja">
        <main className="contenido">
          <div className="paso-titulo">
            <h1>{campo === 'origen' ? '¿Dónde lo recogemos?' : '¿A dónde va?'}</h1>
            <p>Mueva el mapa hasta que el pin quede en el punto exacto.</p>
          </div>
          <label className="campo"><span>Dirección o nombre del sitio <small>(opcional)</small></span>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Calle 10 # 5-20, Tienda Don Pepe" maxLength={70} />
          </label>
          <label className="campo"><span>Referencia para el conductor <small>(opcional)</small></span>
            <input value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="Ej: casa azul, portón negro" maxLength={80} />
          </label>
          {!dentro && <Aviso tipo="alerta">{campo === 'origen' ? 'Los viajes salen desde Bosconia. Ubique la recogida dentro del pueblo.' : 'Ese destino está muy lejos. Se puede ir hasta los pueblos cercanos.'}</Aviso>}
          <button className="boton boton-principal" disabled={!dentro}
            onClick={() => alConfirmar({ ...centro, nombre: nombre.trim() || (campo === 'origen' ? 'Punto de recogida' : 'Punto en el mapa'), referencia: referencia.trim() })}>
            Confirmar {campo === 'origen' ? 'punto de recogida' : 'destino'}
          </button>
        </main>
      </div>
    </div>
  );
}

// ---------- Confirmar viaje ----------

function Confirmar({ origen, destino, alCambiarReferencia, alEditar, alVolver }: {
  origen: Punto; destino: Punto; alCambiarReferencia: (r: string) => void; alEditar: (c: Campo) => void; alVolver: () => void;
}) {
  const { usuario } = useSesion();
  const config = useDatos(leerConfig);
  // Qué servicios llegan a ese destino: moto/motocarro dentro de Bosconia y pueblos cercanos; carro solo viajes fuera.
  const enElPueblo = dentroDeBosconia(destino);
  const disponible = (t: TipoVehiculo) => (SERVICIO[t] === 'viaje' ? !enElPueblo : alcanzaMoto(destino));
  const [tipo, setTipo] = useState<TipoVehiculo>(() => (alcanzaMoto(destino) ? 'moto' : 'carro'));
  const [oferta, setOferta] = useState<number | null>(null);
  const [pasajeros, setPasajeros] = useState(1);
  const [salida, setSalida] = useState('ahora');
  const esViaje = SERVICIO[tipo] === 'viaje';
  const [nota, setNota] = useState('');
  const [pago, setPago] = useState<MetodoPago>('efectivo');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const km = distanciaPorCalleKm(origen, destino);
  const tarifa = config?.tarifas[tipo];
  const sugerido = tarifa && !esViaje ? precioSugerido(tarifa, km) : 0;
  const precio = oferta ?? sugerido;
  useEffect(() => { setOferta(null); }, [tipo]);
  useEffect(() => { if (!disponible(tipo)) setTipo(alcanzaMoto(destino) ? 'moto' : 'carro'); }, [destino.lat, destino.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pedir() {
    if (!usuario || !tarifa) return;
    setEnviando(true);
    setError('');
    try {
      await pedirViaje(usuario, {
        tipo_vehiculo: tipo, origen, destino, distancia_km: Math.round(km * 10) / 10,
        precio_sugerido: sugerido, precio_ofrecido: precio, nota: nota.trim() || undefined, pago,
        ...(esViaje ? { pasajeros, salida } : {}),
      });
      guardarReciente(usuario.id, destino);
      if (origen.nombre && origen.nombre !== 'Mi ubicación actual') guardarReciente(usuario.id, origen);
    } catch (e) {
      setError((e as Error).message);
      setEnviando(false);
    }
  }

  return (
    <div className="pantalla">
      <Barra />
      <Mapa origen={origen} destino={destino} alto="38dvh" relleno={{ arriba: 30, abajo: 20 }}>
        <button className="boton-flotante" style={{ left: 12, top: 12 }} onClick={alVolver}><ArrowLeft size={18} /> Inicio</button>
      </Mapa>
      <div className="hoja">
        <main className="contenido">
          <section className="tarjeta ruta-resumen">
            <button className="ruta-fila" onClick={() => alEditar('origen')}>
              <span className="marca-a" style={{ margin: '0 6px' }} />
              <span className="opcion-texto"><small>Recogida</small><strong>{origen.nombre || 'Punto de recogida'}</strong></span>
              <ChevronRight size={18} />
            </button>
            <button className="ruta-fila" onClick={() => alEditar('destino')}>
              <span className="marca-b" style={{ margin: '0 6px' }} />
              <span className="opcion-texto"><small>Destino · {textoDistancia(km)} aprox.</small><strong>{destino.nombre || 'Destino'}</strong></span>
              <ChevronRight size={18} />
            </button>
          </section>

          <label className="campo"><span>Referencia para encontrarlo <small>(opcional)</small></span>
            <input value={origen.referencia} onChange={(e) => alCambiarReferencia(e.target.value)} placeholder="Ej: frente a la iglesia, casa azul" maxLength={80} />
          </label>

          <div className="lista-vehiculos">
            {TIPOS.map(({ tipo: t, detalle }) => {
              const tf = config?.tarifas[t];
              const ok = disponible(t);
              return (
                <button key={t} className={`opcion-vehiculo ${tipo === t ? 'activo' : ''}`} disabled={!ok} onClick={() => setTipo(t)}>
                  <span className="opcion-icono"><IconoVehiculo tipo={t} tamano={34} /></span>
                  <span className="opcion-texto">
                    <strong>{NOMBRE_VEHICULO[t]}</strong>
                    <small>{ok ? detalle : SERVICIO[t] === 'viaje' ? 'Solo viajes fuera de Bosconia' : 'No llega tan lejos'}</small>
                  </span>
                  {ok && (SERVICIO[t] === 'viaje' ? <span className="precio precio-convenir">A convenir</span> : tf && <span className="precio">{pesos(precioSugerido(tf, km))}</span>)}
                </button>
              );
            })}
          </div>

          {!esViaje && tarifa && (
            <section className="tarjeta oferta">
              <div className="oferta-cabeza"><span>Ofrezca su precio</span><small>Sugerido {pesos(sugerido)}</small></div>
              <div className="oferta-control">
                <button aria-label="Bajar 500" disabled={precio - 500 < tarifa.minima} onClick={() => setOferta(precio - 500)}><Minus size={22} /></button>
                <strong>{pesos(precio)}</strong>
                <button aria-label="Subir 500" onClick={() => setOferta(precio + 500)}><Plus size={22} /></button>
              </div>
              <div className="oferta-pie"><Banknote size={16} /> Los conductores aceptan o le proponen otro precio</div>
            </section>
          )}

          {esViaje && (
            <section className="tarjeta formulario">
              <div className="oferta-cabeza"><span>Viaje en carro</span><small>{textoDistancia(km)} aprox.</small></div>
              <p className="apagado" style={{ fontSize: '.9rem' }}>Los conductores de carro ven su solicitud y le envían cuánto cobran. Usted escoge el que más le convenga.</p>
              <div className="campo"><span>¿Cuántos viajan?</span>
                <div className="chips">
                  {[1, 2, 3, 4].map((n) => <button key={n} className={pasajeros === n ? 'activo' : ''} onClick={() => setPasajeros(n)}>{n}</button>)}
                </div>
              </div>
              <div className="campo"><span>¿Cuándo sale?</span>
                <div className="chips">
                  <button className={salida === 'ahora' ? 'activo' : ''} onClick={() => setSalida('ahora')}>Ahora</button>
                  <button className={salida !== 'ahora' ? 'activo' : ''} onClick={() => setSalida(salida === 'ahora' ? '08:00' : salida)}>A una hora</button>
                  {salida !== 'ahora' && <input type="time" className="hora" value={salida} onChange={(e) => setSalida(e.target.value || '08:00')} />}
                </div>
              </div>
              <label className="campo"><span>Su precio <small>(opcional: déjelo vacío para que ellos propongan)</small></span>
                <input inputMode="numeric" value={precio ? precio.toLocaleString('es-CO') : ''} placeholder="A convenir"
                  onChange={(e) => setOferta(Number(e.target.value.replace(/\D/g, '')) || 0)} />
              </label>
            </section>
          )}

          <div className="campo"><span>¿Cómo va a pagar?</span>
            <div className="chips">
              {(Object.keys(NOMBRE_PAGO) as MetodoPago[]).map((m) => (
                <button key={m} className={pago === m ? 'activo' : ''} onClick={() => setPago(m)}>{NOMBRE_PAGO[m]}</button>
              ))}
            </div>
            <small>El conductor lo ve antes de aceptar. Si es transferencia, le paga directamente a él al llegar.</small>
          </div>

          <label className="campo"><span>Comentario para el conductor <small>(opcional)</small></span>
            <input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej: llevo una maleta, voy con un niño" maxLength={100} />
          </label>

          {error && <Aviso tipo="error">{error}</Aviso>}
          <button className="boton boton-acento" disabled={!tarifa || enviando} onClick={() => void pedir()}>
            {enviando ? 'Enviando…' : `Pedir ${NOMBRE_VEHICULO[tipo].toLowerCase()} · ${precio ? pesos(precio) : 'a convenir'}`}
          </button>
        </main>
      </div>
    </div>
  );
}

// ---------- Esperando conductor ----------

function Esperando({ viaje }: { viaje: Viaje }) {
  const config = useDatos(leerConfig);
  const [error, setError] = useState('');
  const minima = config?.tarifas[viaje.tipo_vehiculo].minima ?? 0;
  const origen = useMemo(() => ({ lat: viaje.origen.lat, lng: viaje.origen.lng }), [viaje.origen.lat, viaje.origen.lng]);
  const destino = useMemo(() => ({ lat: viaje.destino.lat, lng: viaje.destino.lng }), [viaje.destino.lat, viaje.destino.lng]);

  async function subir(valor: number) {
    setError('');
    try { await cambiarOferta(viaje.id, viaje.precio_ofrecido + valor); } catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="pantalla">
      <Barra />
      <Mapa origen={origen} destino={destino} alto="36dvh" relleno={{ abajo: 20 }} />
      <div className="hoja">
        <main className="contenido">
          <section className="buscando">
            <div className="buscando-icono"><IconoVehiculo tipo={viaje.tipo_vehiculo} tamano={34} /></div>
            <h2>Buscando {NOMBRE_VEHICULO[viaje.tipo_vehiculo].toLowerCase()}…</h2>
            {SERVICIO[viaje.tipo_vehiculo] === 'viaje' && <p className="apagado">{viaje.pasajeros ?? 1} {viaje.pasajeros === 1 || !viaje.pasajeros ? 'pasajero' : 'pasajeros'} · sale {!viaje.salida || viaje.salida === 'ahora' ? 'ahora' : 'a las ' + viaje.salida}</p>}
            <p className="apagado">Los conductores cercanos ven su oferta. Aquí le saldrán sus respuestas con foto, placa y perfil.</p>
            <div className="buscando-precio">{viaje.precio_ofrecido ? pesos(viaje.precio_ofrecido) : 'A convenir'}</div>
            <small className="apagado">{textoDistancia(viaje.distancia_km)} aprox. · pago: {NOMBRE_PAGO[viaje.pago] ?? 'Efectivo'}</small>
          </section>

          <section className="tarjeta ruta-resumen">
            <div className="ruta-fila"><span className="marca-a" style={{ margin: '0 6px' }} />
              <span className="opcion-texto"><small>Recogida{viaje.origen.referencia ? ' · ' + viaje.origen.referencia : ''}</small><strong>{viaje.origen.nombre || 'Punto de recogida'}</strong></span></div>
            <div className="ruta-fila"><span className="marca-b" style={{ margin: '0 6px' }} />
              <span className="opcion-texto"><small>Destino</small><strong>{viaje.destino.nombre || 'Destino'}</strong></span></div>
          </section>

          {SERVICIO[viaje.tipo_vehiculo] === 'ciudad' && <div className="subtitulo">¿Nadie acepta? Suba su oferta</div>}
          {SERVICIO[viaje.tipo_vehiculo] === 'ciudad' && <div className="chips chips-grandes">
            <button onClick={() => void subir(500)}>+ {pesos(500)}</button>
            <button onClick={() => void subir(1000)}>+ {pesos(1000)}</button>
            <button onClick={() => void subir(2000)}>+ {pesos(2000)}</button>
            {viaje.precio_ofrecido - 500 >= minima && <button onClick={() => void subir(-500)}>− {pesos(500)}</button>}
          </div>}
          {error && <Aviso tipo="error">{error}</Aviso>}

          <button className="boton boton-rojo" onClick={() => void cancelarViaje(viaje.id, 'pasajero')}><X size={18} /> Cancelar viaje</button>
          <Aviso>Versión de prueba: los conductores todavía no reciben la solicitud. Eso es el siguiente paso.</Aviso>
        </main>
      </div>
    </div>
  );
}
