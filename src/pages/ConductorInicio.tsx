import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, XCircle, Plus, FileText } from 'lucide-react';
import { faltantes } from './MiPerfil';
import { primerNombre, cambiarEnLinea, comisionDe, leerConfig, leerViaje, movimientosDe, pesos, viajeDelConductor, type Viaje } from '../lib/datos';
import { Calificar, Promedio } from '../componentes/Estrellas';
import { pantallaEncendida } from '../lib/avisos';
import { useGpsConductor } from '../lib/vivos';
import { Solicitudes, ViajeConductor } from './ConductorViaje';
import { useDatos, useSesion } from '../lib/sesion';
import PerfilConductor from '../componentes/PerfilConductor';
import { MisRecargas, VentanaRecargar } from '../componentes/Recargar';
import { Aviso, Pantalla, Ventana } from '../componentes/Comunes';

export default function ConductorInicio() {
  const { usuario } = useSesion();
  const config = useDatos(leerConfig);
  const movimientos = useDatos(() => movimientosDe(usuario?.id ?? ''), [usuario?.id]);
  const [error, setError] = useState('');
  const [recargar, setRecargar] = useState(false);
  const viaje = useDatos(viajeDelConductor);
  const enLinea = !!usuario?.en_linea;
  // El GPS corre mientras está conectado o haciendo un viaje (así el pasajero lo ve acercarse).
  const pos = useGpsConductor(usuario, enLinea || !!viaje, enLinea);
  // Al terminar el viaje, el conductor califica al pasajero.
  const [cierre, setCierre] = useState<Viaje | null>(null);
  const anterior = useRef<string | null>(null);
  useEffect(() => {
    if (viaje) { anterior.current = viaje.id; return; }
    if (viaje === null && anterior.current) {
      const id = anterior.current;
      anterior.current = null;
      void leerViaje(id).then((v) => { if (v && (v.estado === 'terminado' || v.estado === 'cancelado')) setCierre(v); });
    }
  }, [viaje]);
  useEffect(() => { void pantallaEncendida(enLinea || !!viaje); return () => { void pantallaEncendida(false); }; }, [enLinea, viaje]);

  if (!usuario) return null;
  if (viaje && config) return <ViajeConductor viaje={viaje} conductor={usuario} pos={pos} config={config} />;
  const estado = usuario.estado_conductor ?? 'pendiente';
  const saldo = usuario.saldo ?? 0;
  const comision = config ? comisionDe(config, usuario.vehiculo?.tipo) : 0;
  const carrerasQueAlcanza = comision > 0 ? Math.floor(saldo / comision) : 0;
  const sinSaldo = saldo < comision;
  const pocoSaldo = carrerasQueAlcanza < 3;

  async function alternar() {
    setError('');
    try { await cambiarEnLinea(usuario!.id, !usuario!.en_linea); } catch (e) { setError((e as Error).message); }
  }

  return (
    <Pantalla>
      <header className="cabecera-conductor">
        <div className="fila">
          <span>Hola, <strong>{primerNombre(usuario.nombre)}</strong></span>
          <span className="apagado-claro"><Promedio usuario={usuario} nuevo="Conductor nuevo" /></span>
        </div>
        {estado === 'aprobado' && (
          <>
            <div className="fila" style={{ alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="apagado-claro">Su saldo</span>
                <strong className={`saldo-grande ${sinSaldo ? 'rojo' : ''}`}>{pesos(saldo)}</strong>
                <span className="apagado-claro">{sinSaldo ? 'No le alcanza: recargue para recibir carreras' : `Le alcanza para ${carrerasQueAlcanza} ${carrerasQueAlcanza === 1 ? 'carrera' : 'carreras'}`}</span>
              </div>
              <button className="boton-recargar" onClick={() => setRecargar(true)}><Plus size={16} /> Recargar</button>
            </div>
            <button className={`interruptor ${usuario.en_linea ? 'encendido' : ''}`} onClick={alternar}>
              <span className="punto-estado" />
              <span>{usuario.en_linea ? 'Conectado: recibiendo carreras' : 'Toque para conectarse'}</span>
            </button>
          </>
        )}
      </header>

      <Link to="/mi-perfil" className="tarjeta tarjeta-enlace">
        <FileText size={22} />
        <span className="opcion-texto">
          <strong>Mi perfil y documentos</strong>
          <small>{faltantes(usuario).length ? `Le falta subir: ${faltantes(usuario).join(', ')}. Toque para completar o editar.` : 'Toque para editar sus datos o cambiar sus fotos.'}</small>
        </span>
      </Link>

      {estado === 'pendiente' && (
        <section className="tarjeta estado-cuenta">
          <Clock size={36} className="color-amarillo" />
          <h2>Su cuenta está en revisión</h2>
          <p>El administrador revisa sus documentos, sus fotos y su vehículo. Cuando la apruebe y le cargue saldo podrá conectarse para recibir viajes.</p>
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
      {estado !== 'aprobado' && <section className="tarjeta"><PerfilConductor conductor={usuario} /></section>}

      {estado === 'aprobado' && (
        <>
          {!sinSaldo && pocoSaldo && <Aviso tipo="alerta">Le quedan {carrerasQueAlcanza} {carrerasQueAlcanza === 1 ? 'carrera' : 'carreras'}. Recargue pronto para no quedarse sin viajes.</Aviso>}

          {error && <Aviso tipo="error">{error}</Aviso>}

          {usuario.en_linea && <div className="subtitulo">Solicitudes cerca de usted</div>}
          {usuario.en_linea && config
            ? <Solicitudes conductor={usuario} pos={pos} config={config} />
            : <section className="tarjeta estado-cuenta"><strong>Está desconectado</strong><p>Toque el botón amarillo de arriba para empezar a recibir carreras. Cada viaje le descuenta {pesos(comision)} de su saldo al empezar.</p></section>}
          {usuario.en_linea && !pos && <Aviso tipo="alerta">Active el GPS del celular para ver las solicitudes más cercanas y para que los pasajeros lo vean en el mapa.</Aviso>}

          <div className="subtitulo">Su perfil (así lo ven los pasajeros)</div>
          <section className="tarjeta"><PerfilConductor conductor={usuario} /></section>

          <MisRecargas conductorId={usuario.id} />

          {movimientos && movimientos.length > 0 && (
            <>
              <div className="subtitulo">Movimientos de saldo</div>
              <section className="tarjeta lista-simple">
                {movimientos.slice(0, 10).map((m) => (
                  <div key={m.id} className="fila-mov">
                    <div>
                      <strong>{m.tipo === 'recarga' ? 'Recarga' : m.tipo === 'comision' ? 'Comisión' : 'Ajuste'}{m.nota && m.tipo === 'comision' ? ` · ${m.nota}` : ''}</strong>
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
      {cierre && (
        <Ventana titulo={cierre.estado === 'terminado' ? 'Viaje terminado' : 'El pasajero canceló el viaje'} alCerrar={() => setCierre(null)}>
          {cierre.estado === 'terminado' && !cierre.calificacion_pasajero
            ? <Calificar viajeId={cierre.id} a="pasajero" nombre={cierre.pasajero_nombre.split(' ')[0]} alTerminar={() => setCierre(null)} />
            : <div className="formulario centrado"><p>{cierre.estado === 'terminado' ? '¡Buen trabajo!' : 'No se le cobró comisión por este viaje.'}</p><button className="boton boton-principal" onClick={() => setCierre(null)}>Listo</button></div>}
        </Ventana>
      )}
      {recargar && <VentanaRecargar conductor={usuario} alCerrar={() => setRecargar(false)} />}
    </Pantalla>
  );
}
