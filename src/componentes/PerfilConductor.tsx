// Tarjeta con el perfil del conductor: la ve el pasajero (foto, nombre, vehículo, placa, descripción)
// y el administrador con todos los documentos para aprobarlo.
import { Fragment, useState } from 'react';
import { NOMBRE_FOTO, NOMBRE_VEHICULO, type FotosConductor, type Usuario } from '../lib/datos';
import { IconoVehiculo } from './Iconos';

export default function PerfilConductor({ conductor, completo = false }: { conductor: Usuario; completo?: boolean }) {
  const [grande, setGrande] = useState<string | null>(null);
  const v = conductor.vehiculo;
  const p = conductor.perfil;
  const fotosPublicas: (keyof FotosConductor)[] = ['vehiculo'];
  const fotosVer: (keyof FotosConductor)[] = completo ? ['vehiculo', 'placa', 'cedula', 'cedula_reverso', 'licencia', 'soat', 'tecnomecanica'] : fotosPublicas;

  return (
    <div className="formulario">
      <div className="perfil-cabeza">
        {p?.fotos.perfil
          ? <img className="avatar grande" src={p.fotos.perfil} alt={conductor.nombre} onClick={() => setGrande(p.fotos.perfil)} />
          : <span className="avatar grande" />}
        <div className="opcion-texto">
          <h2>{conductor.nombre}</h2>
          {v && (
            <small style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <IconoVehiculo tipo={v.tipo} tamano={18} /> {NOMBRE_VEHICULO[v.tipo]} {v.marca}{v.modelo ? ' ' + v.modelo : ''} · {v.color}
            </small>
          )}
          {v && <span><span className="placa">{v.placa}</span></span>}
        </div>
      </div>

      {p?.descripcion && <p className="perfil-descripcion">“{p.descripcion}”</p>}

      {p && (
        <div className="perfil-fotos">
          {fotosVer.filter((k) => p.fotos[k]).map((k) => (
            <figure key={k}>
              <img src={p.fotos[k]} alt={NOMBRE_FOTO[k]} onClick={() => setGrande(p.fotos[k]!)} />
              <figcaption>{NOMBRE_FOTO[k]}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {completo && p && (
        <dl className="datos-lista">
          <dt>Cédula</dt><dd>{Number(p.cedula).toLocaleString('es-CO')}</dd>
          <dt>Vive en</dt><dd>{p.direccion}</dd>
          <dt>Celular</dt><dd>{conductor.telefono}</dd>
          <dt>Registro</dt><dd>{new Date(conductor.creado).toLocaleDateString('es-CO')}</dd>
          {(['licencia', 'soat', 'tecnomecanica'] as const).map((k) => (
            <Fragment key={k}><dt>{k === 'licencia' ? 'Licencia' : k === 'soat' ? 'SOAT' : 'Tecnomecánica'}</dt><dd>{estadoDoc(!!p.fotos[k], p.vencimientos?.[k])}</dd></Fragment>
          ))}
        </dl>
      )}
      {completo && !p && <small className="apagado">Este conductor se registró antes de que se pidieran fotos y documentos.</small>}

      {grande && <div className="foto-grande" onClick={() => setGrande(null)}><img src={grande} alt="" /></div>}
    </div>
  );
}

function estadoDoc(tieneFoto: boolean, vence?: string): string {
  if (!tieneFoto && !vence) return 'No la subió';
  if (!vence) return 'Subida, sin fecha';
  const [a, m, d] = vence.split('-').map(Number);
  const fecha = new Date(a, m - 1, d);
  const texto = fecha.toLocaleDateString('es-CO');
  return fecha < new Date() ? `VENCIDA (${texto})` : `Vigente hasta ${texto}`;
}
