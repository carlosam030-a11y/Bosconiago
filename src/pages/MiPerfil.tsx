// El conductor completa o corrige su perfil y sus documentos (los que no subió al registrarse).
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MapPin } from 'lucide-react';
import { conDocumentos, guardarMiPerfil, NOMBRE_FOTO, type FotosConductor, type Usuario } from '../lib/datos';
import { useSesion } from '../lib/sesion';
import { Aviso } from '../componentes/Comunes';
import CampoFoto from '../componentes/CampoFoto';

type ClaveDoc = 'licencia' | 'soat' | 'tecnomecanica';
const DOCS: ClaveDoc[] = ['licencia', 'soat', 'tecnomecanica'];

// Lo que todavía le falta subir (para avisarle en el inicio).
export function faltantes(u: Usuario): string[] {
  const f = u.perfil?.fotos;
  const l: string[] = [];
  if (!f?.perfil) l.push(NOMBRE_FOTO.perfil);
  if (!f?.vehiculo) l.push(NOMBRE_FOTO.vehiculo);
  if (!f?.placa) l.push(NOMBRE_FOTO.placa);
  if (!f?.cedula) l.push(NOMBRE_FOTO.cedula);
  for (const k of DOCS) if (!f?.[k]) l.push(NOMBRE_FOTO[k]);
  return l;
}

export default function MiPerfil() {
  const { usuario, refrescar } = useSesion();
  const [u, setU] = useState<Usuario | null>(null);
  const [d, setD] = useState({ direccion: '', barrio: '', referencia_casa: '', descripcion: '', c_nombre: '', c_parentesco: '', c_telefono: '' });
  const [fotos, setFotos] = useState<Partial<FotosConductor>>({});
  const [venc, setVenc] = useState<Partial<Record<ClaveDoc, string>>>({});
  const [casa, setCasa] = useState<{ lat: number; lng: number } | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!usuario) return;
    void conDocumentos(usuario).then((x) => {
      setU(x);
      const p = x.perfil;
      setD({
        direccion: p?.direccion ?? '', barrio: p?.barrio ?? '', referencia_casa: p?.referencia_casa ?? '', descripcion: p?.descripcion ?? '',
        c_nombre: p?.contacto?.nombre ?? '', c_parentesco: p?.contacto?.parentesco ?? '', c_telefono: p?.contacto?.telefono ?? '',
      });
      setVenc(p?.vencimientos ?? {});
    }).catch(() => setU(usuario));
  }, [usuario?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!usuario || !u) return <div className="pantalla-centro"><div className="spinner" /></div>;
  const actuales = u.perfil?.fotos ?? ({} as Partial<FotosConductor>);
  const campo = (k: keyof typeof d) => ({ value: d[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setOk(false); setD({ ...d, [k]: e.target.value }); } });
  const foto = (k: keyof FotosConductor) => ({ valor: fotos[k] ?? actuales[k], alCambiar: (v: string) => { setOk(false); setFotos({ ...fotos, [k]: v }); } });

  function leerCasa() {
    if (!navigator.geolocation) return;
    setLeyendo(true);
    navigator.geolocation.getCurrentPosition(
      (g) => { setCasa({ lat: g.coords.latitude, lng: g.coords.longitude }); setLeyendo(false); setOk(false); },
      () => { setLeyendo(false); setError('No se pudo leer la ubicación. Active el GPS e intente de nuevo.'); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setOk(false); setGuardando(true);
    try {
      const p = u!.perfil;
      const cambios: Parameters<typeof guardarMiPerfil>[1] = { fotos, vencimientos: venc };
      if (d.direccion !== (p?.direccion ?? '')) cambios.direccion = d.direccion;
      if (d.barrio !== (p?.barrio ?? '')) cambios.barrio = d.barrio;
      if (d.referencia_casa !== (p?.referencia_casa ?? '')) cambios.referencia_casa = d.referencia_casa;
      if (d.descripcion !== (p?.descripcion ?? '')) cambios.descripcion = d.descripcion;
      if (casa) cambios.casa = casa;
      const c = p?.contacto;
      if (d.c_nombre !== (c?.nombre ?? '') || d.c_parentesco !== (c?.parentesco ?? '') || d.c_telefono !== (c?.telefono ?? '')) {
        cambios.contacto = { nombre: d.c_nombre, parentesco: d.c_parentesco, telefono: d.c_telefono };
      }
      await guardarMiPerfil(usuario!.id, cambios, usuario!.telefono);
      await refrescar();
      const nuevo: Usuario = {
        ...u!,
        perfil: {
          ...u!.perfil!,
          direccion: cambios.direccion ?? u!.perfil!.direccion, barrio: cambios.barrio ?? u!.perfil!.barrio,
          referencia_casa: cambios.referencia_casa ?? u!.perfil!.referencia_casa, descripcion: cambios.descripcion ?? u!.perfil!.descripcion,
          casa: cambios.casa ?? u!.perfil!.casa, contacto: cambios.contacto ?? u!.perfil!.contacto,
          fotos: { ...u!.perfil!.fotos, ...fotos } as FotosConductor, vencimientos: { ...u!.perfil!.vencimientos, ...venc },
        },
      };
      setU(nuevo); setFotos({}); setCasa(null); setOk(true);
      window.scrollTo(0, 0);
    } catch (err) {
      setError((err as Error).message);
    }
    setGuardando(false);
  }

  const faltan = faltantes({ ...u, perfil: { ...u.perfil!, fotos: { ...actuales, ...fotos } as FotosConductor } });

  return (
    <div className="pantalla" style={{ background: 'var(--blanco)' }}>
      <header className="barra">
        <Link to="/" className="boton-icono" aria-label="Volver"><ArrowLeft size={20} /></Link>
        <div className="barra-titulo">Mi perfil y documentos</div>
        <span style={{ width: 42 }} />
      </header>
      <form className="contenido formulario" onSubmit={(e) => void guardar(e)}>
        {ok && <Aviso tipo="ok">Listo, sus datos quedaron guardados.</Aviso>}
        {faltan.length > 0
          ? <Aviso tipo="alerta">Le falta subir: {faltan.join(', ')}. Los de licencia, SOAT y tecnomecánica son opcionales.</Aviso>
          : <Aviso tipo="ok">Tiene todos sus documentos cargados.</Aviso>}

        <div className="subtitulo">Fotos y documentos</div>
        <div className="fotos-grid">
          <CampoFoto etiqueta="Foto suya (de frente)" redonda camara="user" soloCamara {...foto('perfil')} />
          <CampoFoto etiqueta="Foto del vehículo" camara="environment" {...foto('vehiculo')} />
          <CampoFoto etiqueta="Foto de la placa" camara="environment" {...foto('placa')} />
          <CampoFoto etiqueta="Cédula por delante" camara="environment" {...foto('cedula')} />
          <CampoFoto etiqueta="Cédula por detrás" camara="environment" {...foto('cedula_reverso')} />
        </div>
        {DOCS.map((k) => (
          <div key={k} className="documento">
            <CampoFoto etiqueta={NOMBRE_FOTO[k][0].toUpperCase() + NOMBRE_FOTO[k].slice(1)} camara="environment" {...foto(k)} />
            <label className="campo"><span>Vence <small>(opcional)</small></span>
              <input type="date" value={venc[k] ?? ''} onChange={(e) => { setOk(false); setVenc({ ...venc, [k]: e.target.value }); }} />
            </label>
          </div>
        ))}

        <div className="subtitulo">Dónde vive</div>
        <label className="campo"><span>Dirección</span><input {...campo('direccion')} placeholder="Calle 10 # 5-20" /></label>
        <div className="fila-2">
          <label className="campo"><span>Barrio</span><input {...campo('barrio')} /></label>
          <label className="campo"><span>Referencia <small>(opcional)</small></span><input {...campo('referencia_casa')} /></label>
        </div>
        <button type="button" className={`boton ${casa || u.perfil?.casa ? 'boton-verde' : 'boton-secundario'}`} onClick={leerCasa} disabled={leyendo}>
          {casa ? <><CheckCircle2 size={18} /> Ubicación nueva lista para guardar</>
            : <><MapPin size={18} /> {leyendo ? 'Leyendo ubicación…' : u.perfil?.casa ? 'Actualizar: estoy en mi casa' : 'Estoy en mi casa: guardar la ubicación'}</>}
        </button>

        <div className="subtitulo">Un familiar o conocido</div>
        <label className="campo"><span>Nombre</span><input {...campo('c_nombre')} /></label>
        <div className="fila-2">
          <label className="campo"><span>¿Qué es de usted?</span><input {...campo('c_parentesco')} /></label>
          <label className="campo"><span>Celular</span><input {...campo('c_telefono')} inputMode="numeric" /></label>
        </div>

        <div className="subtitulo">Sobre mí (lo ve el pasajero)</div>
        <label className="campo">
          <textarea rows={4} maxLength={240} {...campo('descripcion')} />
          <small>{d.descripcion.length}/240</small>
        </label>

        <small className="apagado">Su cédula, su placa y el tipo de vehículo no se pueden cambiar desde aquí. Si hay un error, hable con el administrador.</small>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className="botones-registro solo">
          <button className="boton boton-principal boton-grande" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      </form>
    </div>
  );
}
