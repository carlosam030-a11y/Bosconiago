import { useState } from 'react';
import { Wallet, Clock, Radio, XCircle } from 'lucide-react';
import { cambiarEnLinea, leerConfig, movimientosDe, NOMBRE_VEHICULO, pesos } from '../lib/datos';
import { useDatos, useSesion } from '../lib/sesion';
import { IconoVehiculo } from '../componentes/Iconos';
import { Aviso, Pantalla } from '../componentes/Comunes';

export default function ConductorInicio() {
  const { usuario } = useSesion();
  const config = useDatos(leerConfig);
  const movimientos = useDatos(() => movimientosDe(usuario?.id ?? ''), [usuario?.id]);
  const [error, setError] = useState('');

  if (!usuario) return null;
  const v = usuario.vehiculo;
  const estado = usuario.estado_conductor ?? 'pendiente';
  const saldo = usuario.saldo ?? 0;
  const comision = config?.comision_fija ?? 0;
  const carrerasQueAlcanza = comision > 0 ? Math.floor(saldo / comision) : 0;

  async function alternar() {
    setError('');
    try { await cambiarEnLinea(usuario!.id, !usuario!.en_linea); } catch (e) { setError((e as Error).message); }
  }

  return (
    <Pantalla>
      <h1 className="saludo">Hola, {usuario.nombre.split(' ')[0]}</h1>

      {v && (
        <section className="tarjeta tarjeta-vehiculo">
          <span className="opcion-icono"><IconoVehiculo tipo={v.tipo} tamano={34} /></span>
          <div className="opcion-texto">
            <strong>{NOMBRE_VEHICULO[v.tipo]} · {v.placa}</strong>
            <small>{v.marca} · {v.color}</small>
          </div>
        </section>
      )}

      {estado === 'pendiente' && (
        <section className="tarjeta estado-cuenta">
          <Clock size={36} className="color-amarillo" />
          <h2>Su cuenta está en revisión</h2>
          <p>El administrador revisa sus datos y su vehículo. Cuando la apruebe y le cargue saldo podrá conectarse para recibir viajes.</p>
        </section>
      )}

      {(estado === 'rechazado' || estado === 'suspendido') && (
        <section className="tarjeta estado-cuenta">
          <XCircle size={36} className="color-rojo" />
          <h2>{estado === 'rechazado' ? 'Su solicitud no fue aprobada' : 'Su cuenta está suspendida'}</h2>
          {usuario.motivo_estado && <p>Motivo: {usuario.motivo_estado}</p>}
          <p>Comuníquese con el administrador.</p>
        </section>
      )}

      {estado === 'aprobado' && (
        <>
          <section className="tarjeta saldo">
            <div className="saldo-titulo"><Wallet size={18} /> Saldo</div>
            <div className="saldo-valor">{pesos(saldo)}</div>
            <div className="saldo-detalle">Comisión por carrera: {pesos(comision)} · le alcanza para {carrerasQueAlcanza} {carrerasQueAlcanza === 1 ? 'carrera' : 'carreras'}</div>
          </section>

          <button className={`interruptor ${usuario.en_linea ? 'encendido' : ''}`} onClick={alternar}>
            <Radio size={22} />
            <span>{usuario.en_linea ? 'Conectado: recibiendo viajes' : 'Desconectado: toque para conectarse'}</span>
          </button>
          {error && <Aviso tipo="error">{error}</Aviso>}
          {saldo < comision && <Aviso tipo="alerta">Su saldo no alcanza para una carrera. Recargue con el administrador.</Aviso>}

          <div className="subtitulo">Solicitudes cercanas</div>
          <section className="tarjeta vacio">
            {usuario.en_linea ? 'Esperando solicitudes… (las solicitudes llegan en el próximo paso)' : 'Conéctese para ver las solicitudes de viaje.'}
          </section>

          {movimientos && movimientos.length > 0 && (
            <>
              <div className="subtitulo">Movimientos de saldo</div>
              <section className="tarjeta lista-simple">
                {movimientos.slice(0, 10).map((m) => (
                  <div key={m.id} className="fila-mov">
                    <div>
                      <strong>{m.tipo === 'recarga' ? 'Recarga' : m.tipo === 'comision' ? 'Comisión' : 'Ajuste'}</strong>
                      <small>{new Date(m.fecha).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}</small>
                    </div>
                    <span className={m.valor >= 0 ? 'color-verde' : 'color-rojo'}>{m.valor >= 0 ? '+' : ''}{pesos(m.valor)}</span>
                  </div>
                ))}
              </section>
            </>
          )}
        </>
      )}
    </Pantalla>
  );
}
