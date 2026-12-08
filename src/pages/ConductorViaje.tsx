// Lo que ve el conductor: solicitudes cercanas (aceptar el precio o proponer otro) y el viaje que está haciendo.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Banknote, Clock, Gift, MessageCircle, Minus, Navigation, Phone, Plus, Users, X } from 'lucide-react';
import {
  comisionDe, enviarOferta, escucharMiOferta, escucharSolicitudes, iniciarViaje, marcarLlegada, NOMBRE_PAGO, pesos,
  retirarOferta, SERVICIO, soltarViaje, terminarViaje, VIGENCIA_OFERTA_MS,
  type Config, type Oferta, type Usuario, type Viaje,
} from '../lib/datos';
import { distanciaKm, textoDistancia, type LatLng } from '../lib/geo';
import { enlaceLlamar, enlaceRuta, enlaceWhatsapp, sonar } from '../lib/avisos';
import { minutosLlegada, textoMetros, useAhora, useUsuario } from '../lib/vivos';
import { Aviso, Barra } from '../componentes/Comunes';
import Mapa from '../componentes/Mapa';
import { Promedio } from '../componentes/Estrellas';
import { repartoGratis, textoGratisConductor } from '../componentes/Fidelidad';

// Hasta dónde ve solicitudes un conductor de moto/motocarro (km desde donde está hasta la recogida).
const RADIO_SOLICITUDES_KM = 4;
// Una solicitud del pueblo que lleva más de 40 minutos buscando ya no se muestra. Las de carro pueden ser para más tarde.
const VIDA_SOLICITUD_MS = { ciudad: 40 * 60 * 1000, viaje: 12 * 60 * 60 * 1000 };

export function Solicitudes({ conductor, pos, config }: { conductor: Usuario; pos: LatLng | null; config: Config }) {
  const tipo = conductor.vehiculo?.tipo ?? 'moto';
  const [lista, setLista] = useState<Viaje[]>([]);
  const vistas = useRef<Set<string> | null>(null);
  const ahora = useAhora(15000);

  useEffect(() => escucharSolicitudes(tipo, setLista), [tipo]);

  const visibles = useMemo(() => {
    const servicio = SERVICIO[tipo];
    return lista
      .filter((v) => v.pasajero_id !== conductor.id && ahora - v.creado < VIDA_SOLICITUD_MS[servicio])
      .map((v) => ({ v, km: pos ? distanciaKm(pos, v.origen) : null }))
      .filter(({ km }) => servicio === 'viaje' || km == null || km <= RADIO_SOLICITUDES_KM)
      .sort((a, b) => (a.km ?? 0) - (b.km ?? 0));
  }, [lista, pos, ahora, tipo, conductor.id]);

  // Suena cuando llega una solicitud nueva (no al abrir la pantalla).
  useEffect(() => {
    const ids = new Set(visibles.map(({ v }) => v.id));
    if (vistas.current && [...ids].some((id) => !vistas.current!.has(id))) sonar('solicitud');
    vistas.current = ids;
  }, [visibles]);

  if (!visibles.length) {
    return <section className="tarjeta vacio">Esperando solicitudes… Le sonará cuando alguien pida {tipo === 'carro' ? 'un viaje en carro' : 'cerca de usted'}.</section>;
  }
  return (
    <div className="lista-solicitudes">
      {visibles.map(({ v, km }) => <TarjetaSolicitud key={v.id} viaje={v} km={km} conductor={conductor} config={config} />)}
    </div>
  );
}

function TarjetaSolicitud({ viaje, km, conductor, config }: { viaje: Viaje; km: number | null; conductor: Usuario; config: Config }) {
  const [mia, setMia] = useState<Oferta | null>(null);
  const esViaje = SERVICIO[viaje.tipo_vehiculo] === 'viaje';
  const base = viaje.precio_ofrecido || 0;
  const [contra, setContra] = useState<number>(base || 0);
  const [abierta, setAbierta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const ahora = useAhora(1000);
  const pasajero = useUsuario(viaje.pasajero_id);
  useEffect(() => escucharMiOferta(viaje.id, conductor.id, setMia), [viaje.id, conductor.id]);
  useEffect(() => { if (!abierta) setContra(base ? base + 500 : 0); }, [base, abierta]);

  const vigente = mia && ahora - mia.creado < VIGENCIA_OFERTA_MS;
  const queda = mia ? Math.max(0, Math.ceil((VIGENCIA_OFERTA_MS - (ahora - mia.creado)) / 1000)) : 0;

  async function ofrecer(precio: number) {
    setError(''); setEnviando(true);
    try {
      await enviarOferta(viaje, conductor, precio, km != null ? km * 1000 : undefined);
      setAbierta(false);
    } catch (e) { setError((e as Error).message); } finally { setEnviando(false); }
  }

  return (
    <section className={`tarjeta solicitud ${vigente ? 'solicitud-ofertada' : ''}`}>
      <div className="solicitud-cabeza">
        <div>
          <strong>{viaje.pasajero_nombre.split(' ')[0]} <Promedio usuario={pasajero} nuevo="Pasajero nuevo" /></strong>
          <small>{km != null ? `A ${textoMetros(km)} de usted` : 'Cerca'} · {textoDistancia(viaje.distancia_km)} de viaje</small>
        </div>
        <div className="solicitud-precio">{base ? pesos(base) : 'A convenir'}</div>
      </div>
      <div className="ruta-mini">
        <div><span className="marca-a" /> <span>{viaje.origen.nombre || 'Punto en el mapa'}{viaje.origen.referencia ? ` · ${viaje.origen.referencia}` : ''}</span></div>
        <div><span className="marca-b" /> <span>{viaje.destino.nombre || 'Punto en el mapa'}</span></div>
      </div>
      <div className="solicitud-datos">
        <span><Banknote size={15} /> {NOMBRE_PAGO[viaje.pago] ?? 'Efectivo'}</span>
        {esViaje && <span><Users size={15} /> {viaje.pasajeros ?? 1}</span>}
        {esViaje && <span><Clock size={15} /> {!viaje.salida || viaje.salida === 'ahora' ? 'Sale ahora' : 'Sale a las ' + viaje.salida}</span>}
      </div>
      {viaje.nota && <p className="solicitud-nota">“{viaje.nota}”</p>}
      {viaje.gratis && <span className="etiqueta-gratis"><Gift size={14} /> {textoGratisConductor(viaje, config.promo)}</span>}

      {vigente ? (
        <div className="solicitud-enviada">
          <span>Usted ofreció <strong>{pesos(mia.precio)}</strong> · esperando al pasajero ({Math.floor(queda / 60)}:{String(queda % 60).padStart(2, '0')})</span>
          <button className="boton boton-chico boton-gris" onClick={() => void retirarOferta(viaje.id, conductor.id)}>Retirar</button>
        </div>
      ) : abierta || !base ? (
        <div className="contraoferta">
          <div className="oferta-control">
            <button aria-label="Bajar 500" disabled={contra - 500 < 1000} onClick={() => setContra(contra - 500)}><Minus size={20} /></button>
            <input inputMode="numeric" value={contra ? contra.toLocaleString('es-CO') : ''} placeholder="Su precio"
              onChange={(e) => setContra(Number(e.target.value.replace(/\D/g, '')) || 0)} />
            <button aria-label="Subir 500" onClick={() => setContra(contra + 500)}><Plus size={20} /></button>
          </div>
          <div className="botones-paso">
            {base > 0 && <button className="boton boton-gris" onClick={() => setAbierta(false)}>Volver</button>}
            <button className="boton boton-principal" disabled={enviando || contra < 1000} onClick={() => void ofrecer(contra)}>Ofrecer {contra ? pesos(contra) : ''}</button>
          </div>
        </div>
      ) : (
        <div className="botones-paso">
          <button className="boton boton-gris" onClick={() => setAbierta(true)}>Otro precio</button>
          <button className="boton boton-acento" disabled={enviando} onClick={() => void ofrecer(base)}>Aceptar {pesos(base)}</button>
        </div>
      )}
      {mia && !vigente && <small className="apagado">Su oferta de {pesos(mia.precio)} venció. Puede volver a ofrecer.</small>}
      {error && <Aviso tipo="error">{error}</Aviso>}
      <small className="apagado">Al empezar el viaje se descuenta la comisión de {pesos(comisionDe(config, viaje.tipo_vehiculo))}.</small>
    </section>
  );
}

// ---------- Viaje asignado al conductor ----------

export function ViajeConductor({ viaje, conductor, pos, config }: { viaje: Viaje; conductor: Usuario; pos: LatLng | null; config: Config }) {
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [confirmarSoltar, setConfirmarSoltar] = useState(false);
  const enCurso = viaje.estado === 'en_curso';
  const objetivo = enCurso ? viaje.destino : viaje.origen;
  const km = pos ? distanciaKm(pos, objetivo) : null;
  const comision = comisionDe(config, viaje.tipo_vehiculo);
  const precio = viaje.precio_final ?? viaje.precio_ofrecido;
  const origen = useMemo(() => ({ lat: viaje.origen.lat, lng: viaje.origen.lng }), [viaje.origen.lat, viaje.origen.lng]);
  const destino = useMemo(() => ({ lat: viaje.destino.lat, lng: viaje.destino.lng }), [viaje.destino.lat, viaje.destino.lng]);
  const vehiculos = useMemo(() => (pos && conductor.vehiculo ? [{ id: 'yo', ...pos, tipo: conductor.vehiculo.tipo, destacado: true }] : []), [pos, conductor.vehiculo]);

  // Suena al quedar asignado.
  useEffect(() => { sonar('llego'); }, []);

  async function hacer(f: () => Promise<void>) {
    setError(''); setOcupado(true);
    try { await f(); } catch (e) { setError((e as Error).message); } finally { setOcupado(false); }
  }

  return (
    <div className="pantalla">
      <Barra />
      <Mapa origen={enCurso ? null : origen} destino={destino} vehiculos={vehiculos} alto="40dvh" relleno={{ abajo: 20 }} />
      <div className="hoja">
        <main className="contenido">
          <section className="estado-viaje">
            <small>{enCurso ? 'En viaje' : viaje.llego ? 'Usted llegó al punto' : 'Vaya a recoger al pasajero'}</small>
            <h2>{enCurso ? `Lleve a ${viaje.pasajero_nombre.split(' ')[0]} a su destino` : viaje.llego ? `Espere a ${viaje.pasajero_nombre.split(' ')[0]}` : `${viaje.pasajero_nombre.split(' ')[0]} lo espera`}</h2>
            {km != null && <span className="apagado">{textoMetros(km)}{!viaje.llego || enCurso ? ` · unos ${minutosLlegada(km)} min` : ''}</span>}
          </section>

          <section className="tarjeta ruta-resumen">
            <div className="ruta-fila"><span className="marca-a" style={{ margin: '0 6px' }} />
              <span className="opcion-texto"><small>Recogida{viaje.origen.referencia ? ' · ' + viaje.origen.referencia : ''}</small><strong>{viaje.origen.nombre || 'Punto en el mapa'}</strong></span></div>
            <div className="ruta-fila"><span className="marca-b" style={{ margin: '0 6px' }} />
              <span className="opcion-texto"><small>Destino</small><strong>{viaje.destino.nombre || 'Punto en el mapa'}</strong></span></div>
          </section>

          <section className="tarjeta cobro">
            <div><small>Cobrar al pasajero</small><strong>{viaje.gratis ? pesos(repartoGratis(viaje, config.promo).pasajero) : precio ? pesos(precio) : 'A convenir'}</strong></div>
            <div><small>Pago</small><strong>{NOMBRE_PAGO[viaje.pago] ?? 'Efectivo'}</strong></div>
            {SERVICIO[viaje.tipo_vehiculo] === 'viaje' && <div><small>Pasajeros</small><strong>{viaje.pasajeros ?? 1}</strong></div>}
          </section>
          {viaje.gratis && <Aviso tipo="ok">{textoGratisConductor(viaje, config.promo)} El administrador se comunica con usted para pagarle.</Aviso>}
          {viaje.nota && <Aviso>“{viaje.nota}”</Aviso>}

          <div className="contacto">
            <a className="boton boton-gris" href={enlaceLlamar(viaje.pasajero_telefono)}><Phone size={18} /> Llamar</a>
            <a className="boton boton-gris" href={enlaceWhatsapp(viaje.pasajero_telefono, 'Hola, soy su conductor de BosconiaGo.')} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp</a>
            <a className="boton boton-gris" href={enlaceRuta(objetivo)} target="_blank" rel="noreferrer"><Navigation size={18} /> Ruta</a>
          </div>

          {error && <Aviso tipo="error">{error}</Aviso>}

          {viaje.estado === 'aceptado' && !viaje.llego && (
            <button className="boton boton-principal" disabled={ocupado} onClick={() => void hacer(() => marcarLlegada(viaje))}>Ya llegué al punto</button>
          )}
          {viaje.estado === 'aceptado' && (
            <button className={`boton ${viaje.llego ? 'boton-acento' : 'boton-secundario'}`} disabled={ocupado} onClick={() => void hacer(() => iniciarViaje(viaje, conductor))}>
              El pasajero subió: empezar viaje
            </button>
          )}
          {viaje.estado === 'aceptado' && <small className="apagado centrado">Al empezar se descuenta la comisión de {pesos(comision)} de su saldo.</small>}
          {enCurso && (
            <button className="boton boton-acento" disabled={ocupado} onClick={() => void hacer(() => terminarViaje(viaje))}>Llegamos: terminar viaje</button>
          )}
          {viaje.estado === 'aceptado' && !confirmarSoltar && (
            <button className="boton boton-rojo-suave" onClick={() => setConfirmarSoltar(true)}><X size={18} /> No puedo ir</button>
          )}
          {confirmarSoltar && (
            <section className="tarjeta formulario">
              <strong>¿Seguro que no puede ir?</strong>
              <small className="apagado">El pasajero vuelve a buscar otro conductor. No se le cobra comisión.</small>
              <div className="botones-paso">
                <button className="boton boton-gris" onClick={() => setConfirmarSoltar(false)}>Sí voy</button>
                <button className="boton boton-rojo" disabled={ocupado} onClick={() => void hacer(() => soltarViaje(viaje, conductor.id))}>No puedo ir</button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
