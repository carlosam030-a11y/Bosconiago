import { useState } from 'react';
import { Users, Bike, Settings, Check, X, Plus, Phone } from 'lucide-react';
import {
  cambiarEstadoConductor, guardarConfig, leerConfig, listarUsuarios, NOMBRE_VEHICULO, pesos, recargarSaldo,
  type EstadoConductor, type Usuario,
} from '../lib/datos';
import { useDatos, useSesion } from '../lib/sesion';
import { IconoVehiculo } from '../componentes/Iconos';
import { Aviso, Pantalla, Ventana } from '../componentes/Comunes';

type Pestana = 'conductores' | 'pasajeros' | 'ajustes';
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

  return (
    <Pantalla>
      <h1 className="saludo">Administración</h1>
      <div className="indicadores">
        <div className="indicador"><strong>{conductores.length}</strong><span>Conductores</span></div>
        <div className="indicador"><strong>{enLinea}</strong><span>Conectados</span></div>
        <div className="indicador"><strong className={pendientes ? 'color-amarillo' : ''}>{pendientes}</strong><span>Por aprobar</span></div>
        <div className="indicador"><strong>{pasajeros.length}</strong><span>Pasajeros</span></div>
      </div>

      <nav className="pestanas">
        <button className={pestana === 'conductores' ? 'activo' : ''} onClick={() => setPestana('conductores')}><Bike size={18} /> Conductores</button>
        <button className={pestana === 'pasajeros' ? 'activo' : ''} onClick={() => setPestana('pasajeros')}><Users size={18} /> Pasajeros</button>
        <button className={pestana === 'ajustes' ? 'activo' : ''} onClick={() => setPestana('ajustes')}><Settings size={18} /> Ajustes</button>
      </nav>

      {pestana === 'conductores' && <Conductores lista={conductores} />}
      {pestana === 'pasajeros' && <Pasajeros lista={pasajeros} />}
      {pestana === 'ajustes' && <Ajustes />}
    </Pantalla>
  );
}

function Conductores({ lista }: { lista: Usuario[] }) {
  const [escogido, setFiltro] = useState<Filtro | null>(null);
  // Si nadie ha escogido filtro, abre en "Por aprobar" cuando hay pendientes.
  const filtro: Filtro = escogido ?? (lista.some((c) => c.estado_conductor === 'pendiente') ? 'pendiente' : 'aprobado');
  const [recargar, setRecargar] = useState<Usuario | null>(null);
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
            {c.vehiculo && <span className="opcion-icono"><IconoVehiculo tipo={c.vehiculo.tipo} tamano={30} /></span>}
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
  const [comision, setComision] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  if (!config) return null;
  const valor = comision ?? String(config.comision_fija);

  async function guardar() {
    try {
      await guardarConfig({ ...config!, comision_fija: Number(valor.replace(/\D/g, '')) });
      setMensaje({ tipo: 'ok', texto: 'Comisión guardada.' });
    } catch (e) { setMensaje({ tipo: 'error', texto: (e as Error).message }); }
  }

  return (
    <section className="tarjeta formulario">
      <label className="campo"><span>Comisión fija por carrera (pesos)</span>
        <input inputMode="numeric" value={Number(valor.replace(/\D/g, '') || 0).toLocaleString('es-CO')}
          onChange={(e) => { setComision(e.target.value.replace(/\D/g, '')); setMensaje(null); }} />
      </label>
      <p className="apagado">Se descuenta del saldo del conductor en cada carrera terminada. Un conductor con saldo menor a la comisión no puede conectarse.</p>
      {mensaje && <Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso>}
      <button className="boton boton-principal" onClick={() => void guardar()}>Guardar</button>
    </section>
  );
}
