import { useEffect, useState } from 'react';
import { Users, Bike, Settings, Check, X, Plus, Phone, IdCard, MapPinned, Wallet } from 'lucide-react';
import {
  cambiarEstadoConductor, conDocumentos, escucharRecargasPendientes, guardarConfig, RECARGA_AUTO_INICIAL, leerConfig, listarUsuarios, NOMBRE_VEHICULO, pesos, recargarSaldo,
  type Config, type EstadoConductor, type Tarifa, type TipoVehiculo, type Usuario,
} from '../lib/datos';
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

      <nav className="pestanas cinco">
        <button className={pestana === 'conductores' ? 'activo' : ''} onClick={() => setPestana('conductores')}><Bike size={18} /> Conductores</button>
        <button className={pestana === 'recargas' ? 'activo' : ''} onClick={() => setPestana('recargas')}><Wallet size={18} /> <span>Recargas{porAprobar > 0 && <span className="contador">{porAprobar}</span>}</span></button>
        <button className={pestana === 'pasajeros' ? 'activo' : ''} onClick={() => setPestana('pasajeros')}><Users size={18} /> Pasajeros</button>
        <button className={pestana === 'lugares' ? 'activo' : ''} onClick={() => setPestana('lugares')}><MapPinned size={18} /> Lugares</button>
        <button className={pestana === 'ajustes' ? 'activo' : ''} onClick={() => setPestana('ajustes')}><Settings size={18} /> Ajustes</button>
      </nav>

      {pestana === 'conductores' && <Conductores lista={conductores} />}
      {pestana === 'recargas' && <AdminRecargas />}
      {pestana === 'pasajeros' && <Pasajeros lista={pasajeros} />}
      {pestana === 'lugares' && <AdminLugares />}
      {pestana === 'ajustes' && <Ajustes />}
    </Pantalla>
  );
}

function Conductores({ lista }: { lista: Usuario[] }) {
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
                <button className="boton boton-chico boton-verde" onClick={() => void cambiarEstadoConductor(c.id, 'aprobado')}><Check size={16} /> Aprobar</button>
              </>
            )}
            {c.estado_conductor === 'aprobado' && (
              <>
                <button className="boton boton-chico boton-gris" onClick={() => setRechazar({ u: c, estado: 'suspendido' })}>Suspender</button>
                <button className="boton boton-chico boton-verde" onClick={() => setRecargar(c)}><Plus size={16} /> Recargar saldo</button>
              </>
            )}
            {(c.estado_conductor === 'rechazado' || c.estado_conductor === 'suspendido') && (
              <button className="boton boton-chico boton-verde" onClick={() => void cambiarEstadoConductor(c.id, 'aprobado')}><Check size={16} /> Aprobar</button>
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
              <button className="boton boton-chico boton-verde" onClick={() => void cambiarEstadoConductor(ver.id, 'aprobado').then(() => setVer(null))}><Check size={16} /> Aprobar</button>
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
        <div className="fila-2">
          <label className="campo"><span>Comisión moto y motocarro (Bosconia)</span>
            <input inputMode="numeric" value={c.comision_fija.toLocaleString('es-CO')}
              onChange={(e) => { setBorrador({ ...c, comision_fija: numero(e.target.value) }); setMensaje(null); }} />
          </label>
          <label className="campo"><span>Comisión carro (viajes fuera)</span>
            <input inputMode="numeric" value={(c.comision_viaje ?? 500).toLocaleString('es-CO')}
              onChange={(e) => { setBorrador({ ...c, comision_viaje: numero(e.target.value) }); setMensaje(null); }} />
          </label>
        </div>
        <p className="apagado">Se descuenta del saldo del conductor en cada carrera. Un conductor con saldo menor a su comisión no puede conectarse.</p>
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

      <div className="subtitulo">Tarifas para el precio sugerido</div>
      <p className="apagado nota-tarifas">Moto y motocarro: el pasajero ve un precio sugerido = arranque + valor por km y puede ofrecer más, nunca menos de la mínima. En carro (viajes fuera) no hay tarifa: los conductores proponen el precio.</p>
      {(Object.keys(NOMBRE_VEHICULO) as TipoVehiculo[]).filter((t) => t !== 'carro').map((tipo) => (
        <section key={tipo} className="tarjeta formulario">
          <div className="tarifa-cabeza"><span className="opcion-icono"><IconoVehiculo tipo={tipo} tamano={26} /></span><strong>{NOMBRE_VEHICULO[tipo]}</strong></div>
          <div className="fila-3">
            <label className="campo"><span>Arranque</span>
              <input inputMode="numeric" value={c.tarifas[tipo].base.toLocaleString('es-CO')} onChange={(e) => cambiarTarifa(tipo, 'base', e.target.value)} />
            </label>
            <label className="campo"><span>Por km</span>
              <input inputMode="numeric" value={c.tarifas[tipo].por_km.toLocaleString('es-CO')} onChange={(e) => cambiarTarifa(tipo, 'por_km', e.target.value)} />
            </label>
            <label className="campo"><span>Mínima</span>
              <input inputMode="numeric" value={c.tarifas[tipo].minima.toLocaleString('es-CO')} onChange={(e) => cambiarTarifa(tipo, 'minima', e.target.value)} />
            </label>
          </div>
          <small className="apagado">Ejemplo, carrera de 2 km: {pesos(Math.max(c.tarifas[tipo].minima, Math.round((c.tarifas[tipo].base + c.tarifas[tipo].por_km * 2) / 500) * 500))}</small>
        </section>
      ))}

      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}
      <button className="boton boton-principal" disabled={!borrador} onClick={() => void guardar()}>Guardar ajustes</button>
    </>
  );
}
