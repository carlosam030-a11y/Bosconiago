import { useEffect, useState } from 'react';
import { Users, Bike, Settings, Check, X, Plus, Phone, IdCard, MapPinned, Wallet, Gift } from 'lucide-react';
import {
  cambiarClaveLarga, cambiarEstadoConductor, conDocumentos, escucharGratis, escucharRecargasPendientes, guardarConfig, marcarGratisPagada, PROMO_INICIAL, RECARGA_AUTO_INICIAL, leerConfig, listarUsuarios, NOMBRE_VEHICULO, pesos, recargarSaldo,
  type Config, type EstadoConductor, type Promo, type Tarifa, type TipoVehiculo, type Usuario, type Viaje,
} from '../lib/datos';
import { repartoGratis } from '../componentes/Fidelidad';
import { useDatos, useSesion } from '../lib/sesion';
import { IconoVehiculo } from '../componentes/Iconos';
import { Aviso, Pantalla, Ventana } from '../componentes/Comunes';
import PerfilConductor from '../componentes/PerfilConductor';
import AdminLugares from './AdminLugares';
import AdminRecargas from './AdminRecargas';
import CampoFoto from '../componentes/CampoFoto';

type Pestana = 'conductores' | 'recargas' | 'pasajeros' | 'lugares' | 'ajustes';
type Filtro = 'pendiente' | 'aprobado' | 'otros';

const NOMBRE_ESTADO: Record<EstadoConductor, string> = {
  pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado', suspendido: 'Suspendido',
};

export default function AdminInicio() {
  const usuarios = useDatos(listarUsuarios) ?? [];
  const [pestana, setPestana] = useState<Pestana>('conductores');
  const conductores = usuarios.filter((u) => u.rol === 'conductor');
  const pasajeros = usuarios.filter((u) => u.rol === 'pasajero');
  const pendientes = conductores.filter((c) => c.estado_conductor === 'pendiente').length;
  const enLinea = conductores.filter((c) => c.en_linea).length;
  const [porAprobar, setPorAprobar] = useState(0);
  const [gratis, setGratis] = useState<Viaje[]>([]);
  useEffect(() => escucharGratis(setGratis), []);
  const gratisPorPagar = gratis.filter((v) => v.estado === 'terminado' && !v.gratis_pagada);
  useEffect(() => escucharRecargasPendientes((l) => setPorAprobar(l.filter((r) => r.estado === 'manual').length)), []);

  return (
    <Pantalla>
      <h1 className="saludo">Administración</h1>
      <div className="indicadores">
        <div className="indicador"><strong>{conductores.length}</strong><span>Conductores</span></div>
        <div className="indicador"><strong>{enLinea}</strong><span>Conectados</span></div>
        <div className="indicador"><strong className={pendientes ? 'color-amarillo' : ''}>{pendientes}</strong><span>Por aprobar</span></div>
        <div className="indicador"><strong>{pasajeros.length}</strong><span>Pasajeros</span></div>
      </div>

      {gratisPorPagar.length > 0 && pestana !== 'pasajeros' && (
        <button className="tarjeta tarjeta-enlace" onClick={() => setPestana('pasajeros')}>
          <span className="opcion-icono"><Gift size={22} /></span>
          <span className="opcion-texto"><strong>{gratisPorPagar.length === 1 ? '1 carrera gratis por pagar' : `${gratisPorPagar.length} carreras gratis por pagar`}</strong><small>Toque para ver a qué conductor le debe</small></span>
        </button>
      )}
      <nav className="pestanas cinco">
        <button className={pestana === 'conductores' ? 'activo' : ''} onClick={() => setPestana('conductores')}><Bike size={18} /> Conductores</button>
        <button className={pestana === 'recargas' ? 'activo' : ''} onClick={() => setPestana('recargas')}><Wallet size={18} /> <span>Recargas{porAprobar > 0 && <span className="contador">{porAprobar}</span>}</span></button>
        <button className={pestana === 'pasajeros' ? 'activo' : ''} onClick={() => setPestana('pasajeros')}><Users size={18} /> Pasajeros</button>
        <button className={pestana === 'lugares' ? 'activo' : ''} onClick={() => setPestana('lugares')}><MapPinned size={18} /> Lugares</button>
        <button className={pestana === 'ajustes' ? 'activo' : ''} onClick={() => setPestana('ajustes')}><Settings size={18} /> Ajustes</button>
      </nav>

      {pestana === 'conductores' && <Conductores lista={conductores} />}
      {pestana === 'recargas' && <AdminRecargas />}
      {pestana === 'pasajeros' && <><CarrerasGratis lista={gratis} /><Pasajeros lista={pasajeros} /></>}
      {pestana === 'lugares' && <AdminLugares />}
      {pestana === 'ajustes' && <Ajustes />}
    </Pantalla>
  );
}

function Conductores({ lista }: { lista: Usuario[] }) {
  const { usuario: admin } = useSesion();
  const aprobar = (id: string) => cambiarEstadoConductor(id, 'aprobado', undefined, admin?.nombre ?? 'Administrador');
  const [escogido, setFiltro] = useState<Filtro | null>(null);
  // Si nadie ha escogido filtro, abre en "Por aprobar" cuando hay pendientes.
  const filtro: Filtro = escogido ?? (lista.some((c) => c.estado_conductor === 'pendiente') ? 'pendiente' : 'aprobado');
  const [recargar, setRecargar] = useState<Usuario | null>(null);
  const [ver, setVer] = useState<Usuario | null>(null);
  const [rechazar, setRechazar] = useState<{ u: Usuario; estado: 'rechazado' | 'suspendido' } | null>(null);
  const visibles = lista.filter((c) => {
    const e = c.estado_conductor ?? 'pendiente';
    return filtro === 'otros' ? e === 'rechazado' || e === 'suspendido' : e === filtro;
  });

  return (
    <>
      <div className="chips">
        <button className={filtro === 'pendiente' ? 'activo' : ''} onClick={() => setFiltro('pendiente')}>Por aprobar</button>
        <button className={filtro === 'aprobado' ? 'activo' : ''} onClick={() => setFiltro('aprobado')}>Aprobados</button>
        <button className={filtro === 'otros' ? 'activo' : ''} onClick={() => setFiltro('otros')}>Rechazados / suspendidos</button>
      </div>

      {visibles.length === 0 && <section className="tarjeta vacio">No hay conductores en esta lista.</section>}

      {visibles.map((c) => (
        <section key={c.id} className="tarjeta conductor">
          <div className="conductor-cabeza">
            {c.perfil?.fotos.perfil
              ? <img className="avatar" src={c.perfil.fotos.perfil} alt="" />
              : c.vehiculo && <span className="opcion-icono"><IconoVehiculo tipo={c.vehiculo.tipo} tamano={30} /></span>}
            <div className="opcion-texto">
              <strong>{c.nombre}</strong>
              <small>{c.vehiculo ? `${NOMBRE_VEHICULO[c.vehiculo.tipo]} · ${c.vehiculo.placa} · ${c.vehiculo.marca} · ${c.vehiculo.color}` : ''}</small>
            </div>
            <span className={`etiqueta etiqueta-${c.estado_conductor}`}>{NOMBRE_ESTADO[c.estado_conductor ?? 'pendiente']}</span>
          </div>
          <div className="conductor-datos">
            <a href={`https://wa.me/57${c.telefono}`} target="_blank" rel="noreferrer" className="enlace"><Phone size={14} /> {c.telefono}</a>
            {c.estado_conductor === 'aprobado' && (
              <span>Saldo <strong>{pesos(c.saldo ?? 0)}</strong>{c.en_linea && <span className="punto-verde"> · conectado</span>}</span>
            )}
          </div>
          {c.motivo_estado && c.estado_conductor !== 'aprobado' && <small className="apagado">Motivo: {c.motivo_estado}</small>}
          <div className="acciones">
            <button className="boton boton-chico boton-gris" onClick={() => { setVer(c); void conDocumentos(c).then(setVer).catch(() => undefined); }}><IdCard size={16} /> Perfil y documentos</button>
            {c.estado_conductor === 'pendiente' && (
              <>
                <button className="boton boton-chico boton-rojo" onClick={() => setRechazar({ u: c, estado: 'rechazado' })}><X size={16} /> Rechazar</button>
                <button className="boton boton-chico boton-verde" onClick={() => void aprobar(c.id)}><Check size={16} /> Aprobar</button>
              </>
            )}
            {c.estado_conductor === 'aprobado' && (
              <>
                <button className="boton boton-chico boton-gris" onClick={() => setRechazar({ u: c, estado: 'suspendido' })}>Suspender</button>
                <button className="boton boton-chico boton-verde" onClick={() => setRecargar(c)}><Plus size={16} /> Recargar saldo</button>
              </>
            )}
            {(c.estado_conductor === 'rechazado' || c.estado_conductor === 'suspendido') && (
              <button className="boton boton-chico boton-verde" onClick={() => void aprobar(c.id)}><Check size={16} /> Aprobar</button>
            )}
          </div>
        </section>
      ))}

      {ver && (
        <Ventana titulo="Perfil y documentos" alCerrar={() => setVer(null)}>
          <PerfilConductor conductor={ver} completo />
          <a className="enlace" href={`https://wa.me/57${ver.telefono}`} target="_blank" rel="noreferrer"><Phone size={14} /> Escribirle por WhatsApp</a>
          <div className="acciones">
            <button className="boton boton-chico boton-gris" onClick={() => setVer(null)}>Cerrar</button>
            {ver.estado_conductor !== 'aprobado' && (
              <button className="boton boton-chico boton-verde" onClick={() => void aprobar(ver.id).then(() => setVer(null))}><Check size={16} /> Aprobar</button>
            )}
          </div>
        </Ventana>
      )}
      {recargar && <VentanaRecarga conductor={recargar} alCerrar={() => setRecargar(null)} />}
      {rechazar && <VentanaMotivo {...rechazar} alCerrar={() => setRechazar(null)} />}
    </>
  );
}

const RECARGAS_RAPIDAS = [10000, 20000, 50000, 100000];

function VentanaRecarga({ conductor, alCerrar }: { conductor: Usuario; alCerrar: () => void }) {
  const { usuario } = useSesion();
  const [valor, setValor] = useState('');
  const [error, setError] = useState('');
  const numero = Number(valor.replace(/\D/g, ''));

  async function aplicar() {
    setError('');
    try {
      await recargarSaldo(conductor.id, numero, usuario?.nombre ?? 'Administrador');
      alCerrar();
    } catch (e) { setError((e as Error).message); }
  }

  return (
    <Ventana titulo={`Recargar a ${conductor.nombre}`} alCerrar={alCerrar}>
      <p className="apagado">Saldo actual: {pesos(conductor.saldo ?? 0)}</p>
      <div className="chips">
        {RECARGAS_RAPIDAS.map((v) => <button key={v} className={numero === v ? 'activo' : ''} onClick={() => setValor(String(v))}>{pesos(v)}</button>)}
      </div>
      <label className="campo"><span>Valor de la recarga</span>
        <input inputMode="numeric" value={valor ? Number(valor.replace(/\D/g, '')).toLocaleString('es-CO') : ''}
          onChange={(e) => setValor(e.target.value.replace(/\D/g, ''))} placeholder="0" />
      </label>
      {numero > 0 && <p>Saldo nuevo: <strong>{pesos((conductor.saldo ?? 0) + numero)}</strong></p>}
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="acciones">
        <button className="boton boton-chico boton-gris" onClick={alCerrar}>Cancelar</button>
        <button className="boton boton-chico boton-verde" disabled={!numero} onClick={() => void aplicar()}>Recargar</button>
      </div>
    </Ventana>
  );
}

function VentanaMotivo({ u, estado, alCerrar }: { u: Usuario; estado: 'rechazado' | 'suspendido'; alCerrar: () => void }) {
  const [motivo, setMotivo] = useState('');
  return (
    <Ventana titulo={`${estado === 'rechazado' ? 'Rechazar' : 'Suspender'} a ${u.nombre}`} alCerrar={alCerrar}>
      <label className="campo"><span>Motivo (lo verá el conductor)</span>
        <textarea rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
      </label>
      <div className="acciones">
        <button className="boton boton-chico boton-gris" onClick={alCerrar}>Cancelar</button>
        <button className="boton boton-chico boton-rojo" disabled={!motivo.trim()}
          onClick={() => void cambiarEstadoConductor(u.id, estado, motivo.trim()).then(alCerrar)}>
          {estado === 'rechazado' ? 'Rechazar' : 'Suspender'}
        </button>
      </div>
    </Ventana>
  );
}

// Carreras gratis (la 31): el pasajero no pagó y Carlos le paga al conductor. Aquí se marca cuando ya le pagó.
function CarrerasGratis({ lista }: { lista: Viaje[] }) {
  const { usuario } = useSesion();
  const config = useDatos(leerConfig);
  const [verPagadas, setVerPagadas] = useState(false);
  const terminadas = lista.filter((v) => v.estado === 'terminado');
  const visibles = terminadas.filter((v) => !!v.gratis_pagada === verPagadas);
  const enCurso = lista.filter((v) => ['buscando', 'aceptado', 'en_curso'].includes(v.estado)).length;
  if (!lista.length) return null;
  return (
    <>
      <div className="subtitulo"><Gift size={16} /> Carreras gratis</div>
      <div className="chips">
        <button className={!verPagadas ? 'activo' : ''} onClick={() => setVerPagadas(false)}>Por pagar ({terminadas.filter((v) => !v.gratis_pagada).length})</button>
        <button className={verPagadas ? 'activo' : ''} onClick={() => setVerPagadas(true)}>Pagadas</button>
      </div>
      {enCurso > 0 && <small className="apagado">{enCurso} en curso ahora mismo.</small>}
      {visibles.length === 0 && <section className="tarjeta vacio">{verPagadas ? 'Todavía no ha pagado ninguna.' : 'No debe ninguna carrera gratis.'}</section>}
      {visibles.map((v) => {
        const { carlos } = repartoGratis(v, config?.promo);
        const c = v.conductor;
        return (
          <section key={v.id} className="tarjeta formulario">
            <div className="fila-mov" style={{ border: 0, padding: 0 }}>
              <div>
                <strong>Pagarle {pesos(carlos)} a {c?.nombre ?? 'el conductor'}</strong>
                <small>{c ? `${c.placa} · ` : ''}{new Date(v.terminado ?? v.creado).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })} · pasajero {v.pasajero_nombre}</small>
                <small>{v.origen.nombre || 'Recogida'} → {v.destino.nombre || 'Destino'}</small>
              </div>
            </div>
            {c && (
              <div className="contacto">
                <a className="boton boton-gris" href={`https://wa.me/57${c.telefono}?text=${encodeURIComponent(`Hola ${c.nombre.split(' ')[0]}, soy Carlos de BosconiaGo. Le voy a pagar ${pesos(carlos)} de la carrera gratis con ${v.pasajero_nombre}.`)}`} target="_blank" rel="noreferrer"><Phone size={16} /> WhatsApp</a>
                {!v.gratis_pagada && <button className="boton boton-verde" onClick={() => void marcarGratisPagada(v, usuario?.nombre ?? 'Administrador')}><Check size={16} /> Ya le pagué</button>}
              </div>
            )}
            {v.gratis_pagada && <small className="color-verde">Pagada el {new Date(v.gratis_pagada.fecha).toLocaleDateString('es-CO')} por {v.gratis_pagada.por}</small>}
          </section>
        );
      })}
      <div className="subtitulo">Pasajeros</div>
    </>
  );
}

function Pasajeros({ lista }: { lista: Usuario[] }) {
  if (lista.length === 0) return <section className="tarjeta vacio">Aún no hay pasajeros registrados.</section>;
  return (
    <section className="tarjeta lista-simple">
      {lista.map((p) => (
        <div key={p.id} className="fila-mov">
          <div>
            <strong>{p.nombre}</strong>
            <small>Desde {new Date(p.creado).toLocaleDateString('es-CO')}</small>
          </div>
          <a href={`https://wa.me/57${p.telefono}`} target="_blank" rel="noreferrer" className="enlace"><Phone size={14} /> {p.telefono}</a>
        </div>
      ))}
    </section>
  );
}

function Ajustes() {
  const config = useDatos(leerConfig);
  const [borrador, setBorrador] = useState<Config | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  if (!config) return null;
  const c = borrador ?? config;

  const numero = (t: string) => Number(t.replace(/\D/g, '') || 0);
  const ra = { ...RECARGA_AUTO_INICIAL, ...(c.recarga_auto ?? {}) };
  const pr: Promo = { ...PROMO_INICIAL, ...(c.promo ?? {}) };
  const cambiarPromo = (x: Partial<Promo>) => { setBorrador({ ...c, promo: { ...pr, ...x } }); setMensaje(null); };
  const cambiarNequi = (x: Partial<NonNullable<Config['nequi']>>) => {
    setBorrador({ ...c, nequi: { numero: '', titular: '', ...(c.nequi ?? {}), ...x } });
    setMensaje(null);
  };
  const cambiarAuto = (x: Partial<typeof ra>) => { setBorrador({ ...c, recarga_auto: { ...ra, ...x } }); setMensaje(null); };
  const cambiarTarifa = (tipo: TipoVehiculo, campo: keyof Tarifa, valor: string) => {
    setBorrador({ ...c, tarifas: { ...c.tarifas, [tipo]: { ...c.tarifas[tipo], [campo]: numero(valor) } } });
    setMensaje(null);
  };

  async function guardar() {
    try {
      await guardarConfig(c);
      setBorrador(null);
      setMensaje({ tipo: 'ok', texto: 'Ajustes guardados.' });
    } catch (e) { setMensaje({ tipo: 'error', texto: (e as Error).message }); }
  }

  return (
    <>
      <section className="tarjeta formulario">
        <div className="fila-3">
          <label className="campo"><span>Comisión moto</span>
            <input inputMode="numeric" value={(c.comision_moto ?? 200).toLocaleString('es-CO')}
              onChange={(e) => { setBorrador({ ...c, comision_moto: numero(e.target.value) }); setMensaje(null); }} />
          </label>
          <label className="campo"><span>Comisión motocarro</span>
            <input inputMode="numeric" value={(c.comision_motocarro ?? 300).toLocaleString('es-CO')}
              onChange={(e) => { setBorrador({ ...c, comision_motocarro: numero(e.target.value) }); setMensaje(null); }} />
          </label>
          <label className="campo"><span>Comisión carro (viajes fuera)</span>
            <input inputMode="numeric" value={(c.comision_viaje ?? 1000).toLocaleString('es-CO')}
              onChange={(e) => { setBorrador({ ...c, comision_viaje: numero(e.target.value) }); setMensaje(null); }} />
          </label>
        </div>
        <p className="apagado">Se descuenta del saldo del conductor en cada carrera. Un conductor con saldo menor a su comisión no puede conectarse.</p>
        <label className="campo"><span>Moto y motocarro llegan hasta (km desde Bosconia)</span>
          <input inputMode="numeric" value={c.radio_moto_km ?? 30} onChange={(e) => { setBorrador({ ...c, radio_moto_km: numero(e.target.value) || 30 }); setMensaje(null); }} />
        </label>
        <p className="apagado">Lo que quede más lejos (Valledupar, El Difícil…) solo se puede pedir en carro y solo lo ven los conductores de carro.</p>
      </section>

      <div className="subtitulo">Cuenta para recargas (Nequi)</div>
      <section className="tarjeta formulario">
        <div className="fila-2">
          <label className="campo"><span>Número de Nequi</span>
            <input inputMode="numeric" value={c.nequi?.numero ?? ''} onChange={(e) => cambiarNequi({ numero: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="300 123 4567" />
          </label>
          <label className="campo"><span>Nombre como sale en Nequi</span>
            <input value={c.nequi?.titular ?? ''} onChange={(e) => cambiarNequi({ titular: e.target.value })} />
          </label>
        </div>
        <div className="fotos-grid">
          <CampoFoto etiqueta="Código QR de Nequi (opcional)" ladoMax={700} calidad={0.9} valor={c.nequi?.qr} alCambiar={(qr) => cambiarNequi({ qr })} />
          <p className="apagado" style={{ fontSize: '.85rem' }}>El QR se saca en la app de Nequi: “Recibir plata” → “Código QR” → captura. El conductor lo ve al recargar.</p>
        </div>
        <label className="verificado">
          <input type="checkbox" checked={ra.activa} onChange={(e) => cambiarAuto({ activa: e.target.checked })} />
          Recarga automática: la app lee el comprobante y carga el saldo sola
        </label>
        <div className="fila-2">
          <label className="campo"><span>Máximo automático por recarga</span>
            <input inputMode="numeric" value={ra.max_por_recarga.toLocaleString('es-CO')} onChange={(e) => cambiarAuto({ max_por_recarga: numero(e.target.value) })} />
          </label>
          <label className="campo"><span>Máximo automático por día (cada conductor)</span>
            <input inputMode="numeric" value={ra.max_por_dia.toLocaleString('es-CO')} onChange={(e) => cambiarAuto({ max_por_dia: numero(e.target.value) })} />
          </label>
        </div>
        <small className="apagado">Lo que pase de estos valores, o lo que la app no pueda confirmar, le llega a usted en Recargas → Por aprobar.</small>
      </section>

      <div className="subtitulo">Promociones de lanzamiento</div>
      <section className="tarjeta formulario">
        <div className="fila-2">
          <label className="campo"><span>Regalo moto y motocarro</span>
            <input inputMode="numeric" value={pr.bono_conductor.toLocaleString('es-CO')} onChange={(e) => cambiarPromo({ bono_conductor: numero(e.target.value) })} />
          </label>
          <label className="campo"><span>Solo para los primeros</span>
            <input inputMode="numeric" value={pr.cupo_bono} onChange={(e) => cambiarPromo({ cupo_bono: numero(e.target.value) })} />
          </label>
        </div>
        <label className="campo"><span>Regalo conductor de carro</span>
          <input inputMode="numeric" value={(pr.bono_carro ?? 3000).toLocaleString('es-CO')} onChange={(e) => cambiarPromo({ bono_carro: numero(e.target.value) })} />
        </label>
        <small className="apagado">Ya se han regalado {pr.bonos_dados} de {pr.cupo_bono}. Se carga solo al saldo cuando usted aprueba al conductor (una vez por conductor). Ponga 0 para apagarlo.</small>
        <div className="fila-2">
          <label className="campo"><span>Carrera gratis después de</span>
            <input inputMode="numeric" value={pr.carreras_para_gratis} onChange={(e) => cambiarPromo({ carreras_para_gratis: numero(e.target.value) })} />
          </label>
          <label className="campo"><span>Tope de la carrera gratis</span>
            <input inputMode="numeric" value={pr.tope_gratis ? pr.tope_gratis.toLocaleString('es-CO') : ''} placeholder="Sin tope" onChange={(e) => cambiarPromo({ tope_gratis: numero(e.target.value) })} />
          </label>
        </div>
        <small className="apagado">Con {pr.carreras_para_gratis || 'X'}, la carrera número {(pr.carreras_para_gratis || 0) + 1} es gratis para el pasajero y usted le paga al conductor (le aparece en Pasajeros → Carreras gratis). Solo cuentan carreras terminadas de más de 500 m y máximo 2 al día con el mismo conductor. Sin tope = paga la carrera completa, vaya donde vaya. Ponga 0 carreras para apagarlo.</small>
      </section>

      <div className="subtitulo">Tarifas para el precio sugerido</div>
      <p className="apagado nota-tarifas">Dentro de Bosconia la carrera arranca en el valor de la carrera (moto $3.000, motocarro $4.000) y el pasajero solo puede subirlo, nunca bajarlo. Hacia los pueblos cercanos se suma el valor por km. En carro no hay tarifa: los conductores proponen el precio.</p>
      {(Object.keys(NOMBRE_VEHICULO) as TipoVehiculo[]).filter((t) => t !== 'carro').map((tipo) => (
        <section key={tipo} className="tarjeta formulario">
          <div className="tarifa-cabeza"><span className="opcion-icono"><IconoVehiculo tipo={tipo} tamano={26} /></span><strong>{NOMBRE_VEHICULO[tipo]}</strong></div>
          <div className="fila-2">
            <label className="campo"><span>Carrera en Bosconia</span>
              <input inputMode="numeric" value={c.tarifas[tipo].minima.toLocaleString('es-CO')} onChange={(e) => cambiarTarifa(tipo, 'minima', e.target.value)} />
            </label>
            <label className="campo"><span>Por km hacia otros pueblos</span>
              <input inputMode="numeric" value={c.tarifas[tipo].por_km.toLocaleString('es-CO')} onChange={(e) => cambiarTarifa(tipo, 'por_km', e.target.value)} />
            </label>
          </div>
          <small className="apagado">Cualquier carrera dentro del pueblo: {pesos(c.tarifas[tipo].minima)}. A un pueblo a 20 km: {pesos(Math.max(c.tarifas[tipo].minima, Math.round((c.tarifas[tipo].minima + c.tarifas[tipo].por_km * 14 * 1.2) / 500) * 500))}.</small>
        </section>
      ))}

      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}
      <button className="boton boton-principal" disabled={!borrador} onClick={() => void guardar()}>Guardar ajustes</button>

      <ClaveAdministrador />
    </>
  );
}

// Seguridad: la cuenta del administrador ve todo, por eso debe tener una clave larga (no solo 4 números).
function ClaveAdministrador() {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [msg, setMsg] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function cambiar() {
    setMsg(null);
    if (nueva !== repetir) { setMsg({ tipo: 'error', texto: 'Las dos claves nuevas no son iguales.' }); return; }
    setEnviando(true);
    try {
      await cambiarClaveLarga(actual, nueva);
      setMsg({ tipo: 'ok', texto: 'Listo. Desde ahora entre con "Administrador: entrar con clave larga" y esta clave nueva. Anótela en un lugar seguro.' });
      setActual(''); setNueva(''); setRepetir('');
    } catch (e) { setMsg({ tipo: 'error', texto: (e as Error).message }); } finally { setEnviando(false); }
  }
  return (
    <>
      <div className="subtitulo">Seguridad de su cuenta</div>
      <section className="tarjeta formulario">
        <p className="apagado">Su cuenta ve cédulas, saldos y celulares de todos. Póngale una clave larga: mínimo 10 caracteres, con letras y números. No la comparta.</p>
        <label className="campo"><span>Clave actual</span><input type="password" value={actual} onChange={(e) => setActual(e.target.value)} autoComplete="current-password" /></label>
        <label className="campo"><span>Clave nueva</span><input type="password" value={nueva} onChange={(e) => setNueva(e.target.value)} autoComplete="new-password" /></label>
        <label className="campo"><span>Repita la clave nueva</span><input type="password" value={repetir} onChange={(e) => setRepetir(e.target.value)} autoComplete="new-password" /></label>
        {msg && <Aviso tipo={msg.tipo}>{msg.texto}</Aviso>}
        <button className="boton boton-secundario" disabled={enviando || !actual || !nueva} onClick={() => void cambiar()}>{enviando ? 'Cambiando…' : 'Cambiar mi clave'}</button>
      </section>
    </>
  );
}
