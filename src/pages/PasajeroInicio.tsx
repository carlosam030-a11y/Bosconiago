import { useEffect, useMemo, useState } from 'react';
import { Crosshair, Minus, Plus, Package, ChevronRight, Banknote, X } from 'lucide-react';
import {
  cambiarOferta, cancelarViaje, leerConfig, NOMBRE_VEHICULO, pedirViaje, pesos, viajeActivoDe,
  type Punto, type TipoVehiculo, type Viaje,
} from '../lib/datos';
import { dentroDeBosconia, distanciaPorCalleKm, precioSugerido, textoDistancia, type LatLng } from '../lib/geo';
import { useDatos, useSesion } from '../lib/sesion';
import { IconoVehiculo } from '../componentes/Iconos';
import { Aviso, Barra } from '../componentes/Comunes';
import Mapa from '../componentes/Mapa';

const TIPOS: { tipo: TipoVehiculo; detalle: string }[] = [
  { tipo: 'moto', detalle: '1 pasajero' },
  { tipo: 'motocarro', detalle: 'Hasta 3 o carga' },
  { tipo: 'carro', detalle: 'Hasta 4' },
];

export default function PasajeroInicio() {
  const { usuario } = useSesion();
  const viaje = useDatos(() => viajeActivoDe(usuario?.id ?? ''), [usuario?.id]);
  if (viaje === undefined) return <div className="pantalla"><Barra /></div>;
  return viaje ? <Esperando viaje={viaje} /> : <PedirViaje />;
}

// ---------- Armar el viaje ----------

function PedirViaje() {
  const { usuario } = useSesion();
  const config = useDatos(leerConfig);
  const [origen, setOrigen] = useState<Punto | null>(null);
  const [destino, setDestino] = useState<Punto | null>(null);
  const [marcando, setMarcando] = useState<'origen' | 'destino'>('origen');
  const [tipo, setTipo] = useState<TipoVehiculo>('moto');
  const [oferta, setOferta] = useState<number | null>(null);
  const [aviso, setAviso] = useState<{ tipo: 'info' | 'error' | 'alerta'; texto: string } | null>(null);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const km = origen && destino ? distanciaPorCalleKm(origen, destino) : 0;
  const tarifa = config?.tarifas[tipo];
  const sugerido = tarifa && origen && destino ? precioSugerido(tarifa, km) : 0;
  const precio = oferta ?? sugerido;

  // Si cambia la ruta o el vehículo, la oferta vuelve al precio sugerido.
  useEffect(() => { setOferta(null); }, [sugerido]);

  function usarGps() {
    if (!navigator.geolocation) { setAviso({ tipo: 'alerta', texto: 'Este teléfono no deja usar la ubicación. Toque el mapa donde está.' }); return; }
    setBuscandoGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBuscandoGps(false);
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (!dentroDeBosconia(p)) { setAviso({ tipo: 'alerta', texto: 'Su ubicación está fuera de Bosconia. Toque el mapa donde lo recogen.' }); return; }
        setOrigen((o) => ({ ...p, referencia: o?.referencia ?? '' }));
        setMarcando('destino');
        setAviso(null);
      },
      () => { setBuscandoGps(false); setAviso({ tipo: 'alerta', texto: 'No se pudo leer su ubicación. Toque el mapa donde lo recogen.' }); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  }

  // Al abrir, intenta ubicar al pasajero.
  useEffect(() => { usarGps(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function tocarMapa(p: LatLng) {
    if (!dentroDeBosconia(p)) { setAviso({ tipo: 'alerta', texto: 'BosconiaGo solo funciona dentro de Bosconia (el círculo del mapa).' }); return; }
    setAviso(null);
    if (marcando === 'origen') {
      setOrigen((o) => ({ ...p, referencia: o?.referencia ?? '' }));
      if (!destino) setMarcando('destino');
    } else {
      setDestino((d) => ({ ...p, referencia: d?.referencia ?? '' }));
    }
  }

  async function pedir() {
    if (!usuario || !origen || !destino || !tarifa) return;
    setEnviando(true);
    try {
      await pedirViaje(usuario, {
        tipo_vehiculo: tipo, origen, destino,
        distancia_km: Math.round(km * 10) / 10, precio_sugerido: sugerido, precio_ofrecido: precio,
      });
    } catch (e) {
      setAviso({ tipo: 'error', texto: (e as Error).message });
      setEnviando(false);
    }
  }

  const listo = !!(origen && destino && tarifa);

  return (
    <div className="pantalla">
      <Barra />
      <Mapa origen={origen} destino={destino} alTocar={tocarMapa} />
      <main className="contenido panel-viaje">
        <h1 className="saludo">Hola, {usuario?.nombre.split(' ')[0]}</h1>

        <section className="tarjeta ruta">
          <PuntoRuta
            letra="A" titulo="Dónde lo recogen" punto={origen} activo={marcando === 'origen'}
            alEscoger={() => setMarcando('origen')}
            alReferencia={(r) => setOrigen((o) => (o ? { ...o, referencia: r } : o))}
            extra={
              <button className="boton-gps" onClick={usarGps} disabled={buscandoGps} aria-label="Usar mi ubicación">
                <Crosshair size={18} /> {buscandoGps ? 'Buscando…' : 'Mi ubicación'}
              </button>
            }
          />
          <div className="ruta-linea" />
          <PuntoRuta
            letra="B" titulo="A dónde va" punto={destino} activo={marcando === 'destino'}
            alEscoger={() => setMarcando('destino')}
            alReferencia={(r) => setDestino((d) => (d ? { ...d, referencia: r } : d))}
          />
        </section>
        {aviso && <Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso>}

        <div className="selector-vehiculo">
          {TIPOS.map(({ tipo: t, detalle }) => (
            <button key={t} className={tipo === t ? 'activo' : ''} onClick={() => setTipo(t)}>
              <IconoVehiculo tipo={t} tamano={30} />
              <span>{NOMBRE_VEHICULO[t]}</span>
              <small>{detalle}</small>
            </button>
          ))}
        </div>

        {listo && tarifa && (
          <section className="tarjeta oferta">
            <div className="oferta-cabeza">
              <span>Su oferta</span>
              <small>{textoDistancia(km)} aprox. · sugerido {pesos(sugerido)}</small>
            </div>
            <div className="oferta-control">
              <button aria-label="Bajar 500" disabled={precio - 500 < tarifa.minima} onClick={() => setOferta(precio - 500)}><Minus size={22} /></button>
              <strong>{pesos(precio)}</strong>
              <button aria-label="Subir 500" onClick={() => setOferta(precio + 500)}><Plus size={22} /></button>
            </div>
            <div className="oferta-pie"><Banknote size={16} /> Pago en efectivo al conductor · mínimo {pesos(tarifa.minima)}</div>
          </section>
        )}

        <button className="boton boton-principal" disabled={!listo || enviando} onClick={() => void pedir()}>
          {!origen ? 'Marque dónde lo recogen' : !destino ? 'Marque a dónde va' : enviando ? 'Enviando…' : `Pedir ${NOMBRE_VEHICULO[tipo].toLowerCase()} por ${pesos(precio)}`}
        </button>

        <button className="tarjeta tarjeta-enlace" disabled>
          <span className="opcion-icono"><Package size={26} /></span>
          <span className="opcion-texto">
            <strong>Enviar un paquete</strong>
            <small>Entregas dentro de Bosconia (próximamente)</small>
          </span>
          <ChevronRight size={20} />
        </button>
      </main>
    </div>
  );
}

function PuntoRuta({ letra, titulo, punto, activo, alEscoger, alReferencia, extra }: {
  letra: string; titulo: string; punto: Punto | null; activo: boolean;
  alEscoger: () => void; alReferencia: (r: string) => void; extra?: React.ReactNode;
}) {
  return (
    <div className={`punto-ruta ${activo ? 'activo' : ''}`}>
      <div className="punto-fila">
        <button className="punto-boton" onClick={alEscoger}>
          <span className={`punto-letra letra-${letra}`}>{letra}</span>
          <span className="punto-texto">
            <strong>{titulo}</strong>
            <small>{punto ? (activo ? 'Marcado · toque el mapa para moverlo' : 'Marcado en el mapa') : activo ? 'Toque el mapa' : 'Toque aquí y luego el mapa'}</small>
          </span>
        </button>
        {extra}
      </div>
      {punto && (
        <input className="punto-referencia" placeholder="Referencia: frente a la iglesia, casa azul…" value={punto.referencia}
          onChange={(e) => alReferencia(e.target.value)} maxLength={80} />
      )}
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
      <Mapa origen={origen} destino={destino} alto="40dvh" />
      <main className="contenido panel-viaje">
        <section className="tarjeta buscando">
          <div className="buscando-icono"><IconoVehiculo tipo={viaje.tipo_vehiculo} tamano={34} /></div>
          <h2>Buscando {NOMBRE_VEHICULO[viaje.tipo_vehiculo].toLowerCase()}…</h2>
          <p className="apagado">Los conductores cercanos ven su oferta y pueden aceptarla o proponer otro precio.</p>
          <div className="buscando-precio">{pesos(viaje.precio_ofrecido)}</div>
          <small className="apagado">{textoDistancia(viaje.distancia_km)} aprox. · efectivo</small>
        </section>

        <section className="tarjeta ruta-resumen">
          <div><span className="punto-letra letra-A">A</span> {viaje.origen.referencia || 'Punto marcado en el mapa'}</div>
          <div><span className="punto-letra letra-B">B</span> {viaje.destino.referencia || 'Punto marcado en el mapa'}</div>
        </section>

        <div className="subtitulo">¿Nadie acepta? Suba su oferta</div>
        <div className="chips chips-grandes">
          <button onClick={() => void subir(500)}>+ {pesos(500)}</button>
          <button onClick={() => void subir(1000)}>+ {pesos(1000)}</button>
          <button onClick={() => void subir(2000)}>+ {pesos(2000)}</button>
          {viaje.precio_ofrecido - 500 >= minima && <button onClick={() => void subir(-500)}>− {pesos(500)}</button>}
        </div>
        {error && <Aviso tipo="error">{error}</Aviso>}

        <button className="boton boton-rojo" onClick={() => void cancelarViaje(viaje.id, 'pasajero')}><X size={18} /> Cancelar viaje</button>
        <Aviso>Versión de prueba: los conductores todavía no reciben la solicitud. Eso es el siguiente paso.</Aviso>
      </main>
    </div>
  );
}
