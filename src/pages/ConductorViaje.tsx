// Lo que ve el conductor: solicitudes cercanas (aceptar el precio o proponer otro) y el viaje que está haciendo.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Banknote, Clock, Gift, Package, MessageCircle, Minus, Navigation, Phone, Plus, Users } from 'lucide-react';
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
  // Nunca menos: ni menos de lo que ofreció el pasajero ni menos de la tarifa mínima (moto $3.000, motocarro $4.000).
  const piso = esViaje ? 1000 : Math.max(base, config.tarifas[viaje.tipo_vehiculo]?.minima ?? 0);
  useEffect(() => { if (!abierta) setContra(base ? Math.max(piso, base + 500) : 0); }, [base, abierta, piso]);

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
      {viaje.servicio === 'domicilio' && <span className="etiqueta-domicilio"><Package size={14} /> DOMICILIO · lleva: {viaje.domicilio?.que_lleva}</span>}
      <div className="ruta-mini">
        <div><span className="marca-a" /> <span>{viaje.servicio === 'domicilio' ? 'Recoger: ' : ''}{viaje.origen.nombre || 'Punto en el mapa'}{viaje.origen.referencia ? ` · ${viaje.origen.referencia}` : ''}</span></div>
        <div><span className="marca-b" /> <span>{viaje.servicio === 'domicilio' ? 'Entregar: ' : ''}{viaje.destino.nombre || 'Punto en el mapa'}</span></div>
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
            <button aria-label="Bajar 500" disabled={contra - 500 < piso} onClick={() => setContra(contra - 500)}><Minus size={20} /></button>
            <input inputMode="numeric" value={contra ? contra.toLocaleString('es-CO') : ''} placeholder="Su precio"
              onChange={(e) => setContra(Number(e.target.value.replace(/\D/g, '')) || 0)} />
            <button aria-label="Subir 500" onClick={() => setContra(contra + 500)}><Plus size={20} /></button>
          </div>
          <div className="botones-paso">
            {base > 0 && <button className="boton boton-gris" onClick={() => setAbierta(false)}>Volver</button>}
            <button className="boton boton-principal" disabled={enviando || contra < piso} onClick={() => void ofrecer(contra)}>Ofrecer {contra ? pesos(contra) : ''}</button>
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

  const nombre = viaje.pasajero_nombre.split(' ')[0];
  const cobrar = viaje.gratis ? repartoGratis(viaje, config.promo).pasajero : precio;
  const dom = viaje.domicilio;
  const paso = dom
    ? (enCurso
      ? { etiqueta: '3 · ENTREGUE EL DOMICILIO', titulo: `Lleve a ${dom.recibe_nombre}: ${dom.que_lleva}`, boton: 'Entregado: terminar',
          nota: cobrar ? `Cobre ${pesos(cobrar)} en ${(NOMBRE_PAGO[viaje.pago] ?? 'efectivo').toLowerCase()}` : 'Ya está pago', accion: () => terminarViaje(viaje) }
      : viaje.llego
        ? { etiqueta: '2 · RECOJA EL PEDIDO', titulo: `Pida: ${dom.que_lleva}`, boton: 'Ya lo tengo: salir a entregar',
            nota: `Al salir se descuentan ${pesos(comision)} de su saldo`, accion: () => iniciarViaje(viaje, conductor) }
        : { etiqueta: '1 · VAYA A RECOGER', titulo: `Recoja el domicilio de ${nombre}`, boton: 'Ya llegué a recoger',
            nota: `Le avisamos a ${nombre} con un sonido`, accion: () => marcarLlegada(viaje) })
    : enCurso
    ? { etiqueta: `3 · LLEVE A ${nombre.toUpperCase()}`, titulo: `Rumbo a ${viaje.destino.nombre || 'su destino'}`, boton: 'Llegamos: terminar viaje',
        nota: cobrar ? `Cobre ${pesos(cobrar)} en ${(NOMBRE_PAGO[viaje.pago] ?? 'efectivo').toLowerCase()}` : 'Carrera gratis: no le cobre al pasajero', accion: () => terminarViaje(viaje) }
    : viaje.llego
      ? { etiqueta: '2 · ESPERE QUE SUBA', titulo: `${nombre} ya sabe que usted llegó`, boton: `${nombre} subió: empezar viaje`,
          nota: `Al empezar se descuentan ${pesos(comision)} de su saldo`, accion: () => iniciarViaje(viaje, conductor) }
      : { etiqueta: `1 · VAYA POR ${nombre.toUpperCase()}`, titulo: `Recoja a ${nombre}`, boton: 'Ya llegué al punto',
          nota: `Le avisamos a ${nombre} con un sonido`, accion: () => marcarLlegada(viaje) };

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
          <section className="caja-estado">
            <small>{paso.etiqueta}</small>
            <h2>{paso.titulo}</h2>
            {km != null && <span>{textoMetros(km)}{!viaje.llego || enCurso ? ` · unos ${minutosLlegada(km)} min` : ''}</span>}
          </section>

          <div className="ruta-simple">
            <div className="ruta-linea"><span className="marca-a" /><span>{dom ? 'Recoger: ' : ''}<strong>{viaje.origen.nombre || 'Punto en el mapa'}</strong>{viaje.origen.referencia ? ` · ${viaje.origen.referencia}` : ''}</span></div>
            <div className="ruta-linea"><span className="marca-b" /><span>{dom ? `Entregar a ${dom.recibe_nombre}: ` : ''}<strong>{viaje.destino.nombre || 'Punto en el mapa'}</strong></span></div>
          </div>

          <div className="botones-2 cobro-2">
            <div><small>Cobrar a {nombre}</small><strong>{viaje.gratis ? pesos(repartoGratis(viaje, config.promo).pasajero) : precio ? pesos(precio) : 'A convenir'}</strong></div>
            <div><small>{SERVICIO[viaje.tipo_vehiculo] === 'viaje' ? `${viaje.pasajeros ?? 1} pasajero(s) · paga en` : 'Le paga en'}</small><strong>{NOMBRE_PAGO[viaje.pago] ?? 'Efectivo'}</strong></div>
          </div>
          {viaje.gratis && <Aviso tipo="ok">{textoGratisConductor(viaje, config.promo)} El administrador se comunica con usted para pagarle.</Aviso>}
          {viaje.nota && <Aviso>“{viaje.nota}”</Aviso>}
          {dom && enCurso && (
            <div className="botones-2">
              <a className="boton boton-gris" href={enlaceLlamar(dom.recibe_telefono)}><Phone size={18} /> Llamar a {dom.recibe_nombre.split(' ')[0]}</a>
              <a className="boton boton-gris" href={enlaceWhatsapp(dom.recibe_telefono, 'Hola, le llevo su domicilio de BosconiaGo.')} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp</a>
            </div>
          )}

          <div className="botones-3">
            <a className="boton boton-gris" href={enlaceLlamar(viaje.pasajero_telefono ?? '')}><Phone size={18} /> Llamar</a>
            <a className="boton boton-gris" href={enlaceWhatsapp(viaje.pasajero_telefono ?? '', 'Hola, soy su conductor de BosconiaGo.')} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp</a>
            <a className="boton boton-principal" href={enlaceRuta(objetivo)} target="_blank" rel="noreferrer"><Navigation size={18} /> Ver ruta</a>
          </div>

          {error && <Aviso tipo="error">{error}</Aviso>}

          <button className="boton boton-acento boton-grande" disabled={ocupado} onClick={() => void hacer(paso.accion)}>{paso.boton}</button>
          <small className="apagado centrado">{paso.nota}</small>
          {viaje.estado === 'aceptado' && !confirmarSoltar && (
            <button className="enlace-rojo" onClick={() => setConfirmarSoltar(true)}>No puedo ir</button>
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
