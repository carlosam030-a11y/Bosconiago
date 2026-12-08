// Tarjeta con el perfil del conductor: la ve el pasajero (foto, nombre, vehículo, placa, descripción)
// y el administrador con todos los documentos para aprobarlo.
import { Fragment, useState } from 'react';
import { CheckCircle2, CircleHelp, Sparkles, XCircle } from 'lucide-react';
import { NOMBRE_FOTO, NOMBRE_VEHICULO, pedirRevisionIA, type FotosConductor, type Usuario, type VerificacionIA } from '../lib/datos';
import { IconoVehiculo } from './Iconos';
import { Promedio } from './Estrellas';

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
          <Promedio usuario={conductor} />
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
          <dt>Vive en</dt><dd>{p.direccion}{p.barrio ? ` · barrio ${p.barrio}` : ''}{p.referencia_casa ? ` · ${p.referencia_casa}` : ''}</dd>
          {p.casa && <><dt>Casa</dt><dd><a className="enlace" href={`https://www.google.com/maps?q=${p.casa.lat},${p.casa.lng}`} target="_blank" rel="noreferrer">Ver en el mapa</a></dd></>}
          <dt>Celular</dt><dd>{conductor.telefono}</dd>
          {p.contacto && <><dt>Familiar</dt><dd>{p.contacto.nombre} ({p.contacto.parentesco}) · <a className="enlace" href={`tel:+57${p.contacto.telefono}`}>{p.contacto.telefono}</a></dd></>}
          <dt>Registro</dt><dd>{new Date(conductor.creado).toLocaleDateString('es-CO')}</dd>
          {(['licencia', 'soat', 'tecnomecanica'] as const).map((k) => (
            <Fragment key={k}><dt>{k === 'licencia' ? 'Licencia' : k === 'soat' ? 'SOAT' : 'Tecnomecánica'}</dt><dd>{estadoDoc(!!p.fotos[k], p.vencimientos?.[k])}</dd></Fragment>
          ))}
        </dl>
      )}
      {completo && p && <RevisionIA conductorId={conductor.id} v={p.verificacion} />}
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

// Lo que revisó la inteligencia artificial en las fotos. Ayuda a decidir; la aprobación la da el administrador.
function RevisionIA({ conductorId, v }: { conductorId: string; v?: VerificacionIA }) {
  const [pedida, setPedida] = useState(false);
  const fila = (ok: boolean | undefined | null, texto: string) => (
    <li className={ok === true ? 'color-verde' : ok === false ? 'color-rojo' : 'apagado'}>
      {ok === true ? <CheckCircle2 size={16} /> : ok === false ? <XCircle size={16} /> : <CircleHelp size={16} />} {texto}
    </li>
  );
  return (
    <section className="revision-ia">
      <strong><Sparkles size={16} /> Revisión automática de las fotos</strong>
      {!v ? <small className="apagado">{pedida ? 'Revisando… en un minuto aparece aquí.' : 'Todavía no se ha revisado (tarda un minuto después del registro).'}</small>
        : v.error ? <small className="color-rojo">{v.error}</small> : (
        <ul>
          {fila(v.es_cedula_colombiana, v.es_cedula_colombiana ? 'Es una cédula colombiana' : 'No parece una cédula colombiana')}
          {fila(v.coincide_cedula, v.coincide_cedula ? 'El número de la cédula coincide' : `Número leído en la foto: ${v.cedula_numero_leido || 'no se lee'}`)}
          {fila(v.coincide_nombre, v.coincide_nombre ? 'El nombre coincide' : `Nombre leído en la cédula: ${v.cedula_nombre_leido || 'no se lee'}`)}
          {fila(v.misma_persona === 'si' ? true : v.misma_persona === 'no' ? false : null, v.misma_persona === 'si' ? 'La cara de la cédula es la misma de la foto' : v.misma_persona === 'no' ? 'La cara de la cédula NO parece la misma de la foto' : 'No se pudo comparar la cara')}
          {fila(v.coincide_placa, v.coincide_placa ? 'La placa de la foto coincide' : `Placa leída en la foto: ${v.placa_leida || 'no se lee'}`)}
          {fila(v.vehiculo_coincide, v.vehiculo_coincide ? 'El vehículo coincide con lo que escribió' : 'El vehículo de la foto no coincide con lo escrito')}
          {fila(!v.foto_de_pantalla, v.foto_de_pantalla ? 'Alguna foto parece tomada a una pantalla o editada' : 'Las fotos parecen reales')}
          {v.observaciones && <li className="apagado">“{v.observaciones}”</li>}
        </ul>
      )}
      <button className="boton boton-chico boton-gris" disabled={pedida} onClick={() => { setPedida(true); void pedirRevisionIA(conductorId).catch(() => setPedida(false)); }}>
        {v ? 'Revisar de nuevo' : 'Revisar ahora'}
      </button>
    </section>
  );
}
