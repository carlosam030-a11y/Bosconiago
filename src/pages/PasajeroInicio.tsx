import { useState } from 'react';
import { MapPin, Navigation, Package, ChevronRight } from 'lucide-react';
import { NOMBRE_VEHICULO, type TipoVehiculo } from '../lib/datos';
import { useSesion } from '../lib/sesion';
import { IconoVehiculo } from '../componentes/Iconos';
import { Aviso, Pantalla } from '../componentes/Comunes';

const TIPOS: { tipo: TipoVehiculo; detalle: string }[] = [
  { tipo: 'moto', detalle: '1 pasajero · el más rápido' },
  { tipo: 'motocarro', detalle: 'Hasta 3 pasajeros o carga' },
  { tipo: 'carro', detalle: 'Hasta 4 pasajeros' },
];

export default function PasajeroInicio() {
  const { usuario } = useSesion();
  const [tipo, setTipo] = useState<TipoVehiculo>('moto');
  const primerNombre = usuario?.nombre.split(' ')[0] ?? '';

  return (
    <Pantalla>
      <h1 className="saludo">Hola, {primerNombre}</h1>
      <p className="saludo-sub">¿Para dónde va hoy?</p>

      <section className="tarjeta">
        <div className="ruta">
          <div className="ruta-punto"><Navigation size={18} className="color-verde" /><span className="ruta-texto apagado">Mi ubicación</span></div>
          <div className="ruta-linea" />
          <div className="ruta-punto"><MapPin size={18} className="color-amarillo" /><span className="ruta-texto apagado">¿A dónde va?</span></div>
        </div>
      </section>

      <div className="subtitulo">Escoja el vehículo</div>
      <div className="lista-vehiculos">
        {TIPOS.map(({ tipo: t, detalle }) => (
          <button key={t} className={`opcion-vehiculo ${tipo === t ? 'activo' : ''}`} onClick={() => setTipo(t)}>
            <span className="opcion-icono"><IconoVehiculo tipo={t} tamano={34} /></span>
            <span className="opcion-texto">
              <strong>{NOMBRE_VEHICULO[t]}</strong>
              <small>{detalle}</small>
            </span>
            <span className="opcion-radio" />
          </button>
        ))}
      </div>

      <button className="boton boton-principal" disabled>Pedir {NOMBRE_VEHICULO[tipo].toLowerCase()}</button>
      <Aviso>Próximo paso: el mapa de Bosconia para marcar origen y destino, y ofrecer el precio.</Aviso>

      <button className="tarjeta tarjeta-enlace" disabled>
        <span className="opcion-icono"><Package size={26} /></span>
        <span className="opcion-texto">
          <strong>Enviar un paquete</strong>
          <small>Entregas dentro de Bosconia (próximamente)</small>
        </span>
        <ChevronRight size={20} />
      </button>
    </Pantalla>
  );
}
