// Registro. Pasajero: una sola pantalla. Conductor: 4 pasos, como en inDrive/Uber:
// 1) sus datos, 2) su vehículo con fotos, 3) documentos y foto suya, 4) su perfil (cómo lo verá el pasajero).
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Phone, User, IdCard, House, MapPin, Users, ChevronDown, CheckCircle2 } from 'lucide-react';
import { registrar, NOMBRE_VEHICULO, type FotosConductor, type TipoVehiculo, type Usuario } from '../lib/datos';
import { useSesion } from '../lib/sesion';
import { IconoVehiculo } from '../componentes/Iconos';
import PoliticaDatos, { VERSION_POLITICA } from '../componentes/PoliticaDatos';
import { Aviso, Ventana } from '../componentes/Comunes';
import CampoFoto from '../componentes/CampoFoto';
import PerfilConductor from '../componentes/PerfilConductor';

const TIPOS: TipoVehiculo[] = ['moto', 'motocarro', 'carro'];
const DOCUMENTOS: { k: 'licencia' | 'soat' | 'tecnomecanica'; nombre: string }[] = [
  { k: 'licencia', nombre: 'Licencia de conducción' },
  { k: 'soat', nombre: 'SOAT' },
  { k: 'tecnomecanica', nombre: 'Tecnomecánica' },
];
const EJEMPLOS = ['Padre de familia', 'Cristiano', 'Responsable y puntual', 'Conozco todo Bosconia', 'Manejo con cuidado', 'Más de 5 años conduciendo'];

export default function Registro() {
  const { refrescar } = useSesion();
  const ir = useNavigate();
  const [rol, setRol] = useState<'pasajero' | 'conductor'>('pasajero');
  const [paso, setPaso] = useState(1);
  const [d, setD] = useState({
    nombre: '', telefono: '', pin: '', pin2: '', cedula: '', direccion: '', barrio: '', referencia_casa: '',
    contacto_nombre: '', contacto_parentesco: '', contacto_telefono: '',
    placa: '', marca: '', modelo: '', color: '', descripcion: '',
  });
  const [casa, setCasa] = useState<{ lat: number; lng: number } | null>(null);
  const [leyendoCasa, setLeyendoCasa] = useState(false);
  const [conDocs, setConDocs] = useState(false);
  const [tipo, setTipo] = useState<TipoVehiculo>('moto');
  const [fotos, setFotos] = useState<Partial<FotosConductor>>({});
  const [venc, setVenc] = useState<{ licencia?: string; soat?: string; tecnomecanica?: string }>({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const campo = (k: keyof typeof d) => ({ value: d[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value }) });
  const foto = (k: keyof FotosConductor) => ({ valor: fotos[k], alCambiar: (v: string) => setFotos({ ...fotos, [k]: v }) });
  const total = rol === 'conductor' ? 4 : 1;
  const [acepto, setAcepto] = useState(false);
  const [verPolitica, setVerPolitica] = useState(false);

  // Revisa lo de cada paso antes de seguir.
  function revisar(): string {
    if (paso === 1) {
      if (d.nombre.trim().split(/\s+/).length < 2) return 'Escriba su nombre y apellido.';
      if (d.telefono.replace(/\D/g, '').length !== 10) return 'El celular debe tener 10 números.';
      if (rol === 'conductor' && d.cedula.replace(/\D/g, '').length < 6) return 'Escriba su número de cédula.';
      if (rol === 'conductor' && d.direccion.trim().length < 5) return 'Escriba la dirección donde vive.';
      if (rol === 'conductor' && !d.barrio.trim()) return 'Escriba el barrio donde vive.';
      if (rol === 'conductor' && d.contacto_nombre.trim().length < 3) return 'Escriba el nombre de un familiar o conocido.';
      if (rol === 'conductor' && !d.contacto_parentesco.trim()) return 'Escriba qué es de usted esa persona (mamá, esposa, hermano…).';
      if (rol === 'conductor' && d.contacto_telefono.replace(/\D/g, '').length !== 10) return 'El celular del familiar debe tener 10 números.';
      if (rol === 'conductor' && d.contacto_telefono.replace(/\D/g, '') === d.telefono.replace(/\D/g, '')) return 'El celular del familiar debe ser distinto al suyo.';
      if (!/^\d{4}$/.test(d.pin)) return 'La clave debe ser de 4 números.';
      if (d.pin !== d.pin2) return 'Las dos claves no son iguales.';
    }
    if (paso === 2) {
      if (d.placa.trim().length < 5) return 'Escriba la placa.';
      if (!d.marca.trim() || !d.color.trim()) return 'Escriba la marca y el color.';
      if (!fotos.vehiculo || !fotos.placa) return 'Tome la foto del vehículo y la de la placa.';
    }
    if (paso === 3 && (!fotos.perfil || !fotos.cedula || !fotos.cedula_reverso)) return 'Tome la foto suya y las de la cédula por delante y por detrás.';
    if (paso === 4 && d.descripcion.trim().length < 15) return 'Escriba unas palabras sobre usted (mínimo una frase).';
    return '';
  }

  async function siguiente(e: React.FormEvent) {
    e.preventDefault();
    const problema = revisar();
    setError(problema);
    if (problema) return;
    if (paso < total) { setPaso(paso + 1); window.scrollTo(0, 0); return; }
    if (!acepto) { setError('Para crear la cuenta debe autorizar el tratamiento de sus datos personales.'); return; }
    setEnviando(true);
    try {
      await registrar({
        nombre: d.nombre, telefono: d.telefono, pin: d.pin, rol, autorizacion: VERSION_POLITICA,
        vehiculo: rol === 'conductor' ? { tipo, placa: d.placa, marca: d.marca, modelo: d.modelo, color: d.color } : undefined,
        perfil: rol === 'conductor' ? {
          cedula: d.cedula, direccion: d.direccion, descripcion: d.descripcion, fotos: fotos as FotosConductor, vencimientos: venc,
          barrio: d.barrio, referencia_casa: d.referencia_casa, casa: casa ?? undefined,
          contacto: { nombre: d.contacto_nombre, parentesco: d.contacto_parentesco, telefono: d.contacto_telefono },
        } : undefined,
      });
      await refrescar();
      ir('/');
    } catch (err) {
      setError((err as Error).message);
      setEnviando(false);
    }
  }

  function leerCasa() {
    if (!navigator.geolocation) return;
    setLeyendoCasa(true);
    navigator.geolocation.getCurrentPosition(
      (g) => { setCasa({ lat: g.coords.latitude, lng: g.coords.longitude }); setLeyendoCasa(false); },
      () => { setLeyendoCasa(false); setError('No se pudo leer la ubicación. Active el GPS e intente de nuevo.'); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  const vistaPrevia: Usuario = {
    id: 'vista', nombre: d.nombre || 'Su nombre', telefono: d.telefono, rol: 'conductor', creado: Date.now(),
    vehiculo: { tipo, placa: d.placa.toUpperCase() || 'ABC12D', marca: d.marca, modelo: d.modelo, color: d.color },
    perfil: { cedula: d.cedula, direccion: d.direccion, descripcion: d.descripcion, fotos: fotos as FotosConductor },
  };

  return (
    <div className="pantalla" style={{ background: 'var(--blanco)' }}>
      <header className="barra">
        {paso > 1
          ? <button className="boton-icono" onClick={() => { setPaso(paso - 1); setError(''); }} aria-label="Atrás"><ArrowLeft size={20} /></button>
          : <Link to="/" className="boton-icono" aria-label="Volver"><ArrowLeft size={20} /></Link>}
        <div className="barra-titulo">Crear cuenta</div>
        <span style={{ width: 42 }} />
      </header>

      <form className="contenido formulario" onSubmit={(e) => void siguiente(e)}>
        {paso === 1 && (
          <div className="selector-doble">
            <button type="button" className={rol === 'pasajero' ? 'activo' : ''} onClick={() => setRol('pasajero')}>Quiero viajar</button>
            <button type="button" className={rol === 'conductor' ? 'activo' : ''} onClick={() => setRol('conductor')}>Quiero conducir</button>
          </div>
        )}
        {total > 1 && (
          <div className="pasos-nombres" aria-label={`Paso ${paso} de ${total}`}>
            {['Sus datos', 'Vehículo', 'Fotos', 'Perfil'].map((n, i) => <span key={n} className={`${i < paso ? 'hecho' : ''} ${i === paso - 1 ? 'actual' : ''}`}>{n}</span>)}
          </div>
        )}

        {paso === 1 && (
          <>
            <div className="paso-titulo">
              {rol === 'conductor' && <small className="apagado"><strong>Paso 1 de 4</strong></small>}
              <h1>{rol === 'conductor' ? '¿Quién es usted?' : 'Sus datos'}</h1>
              <p>{rol === 'conductor' ? 'Con estos datos verificamos su identidad. Nadie más los ve.' : 'Con su celular y una clave de 4 números entra a pedir viajes.'}</p>
            </div>
            <label className="campo"><span>Nombre y apellido</span>
              <div className="campo-con-icono"><User size={18} /><input {...campo('nombre')} autoComplete="name" /></div>
            </label>
            <label className="campo"><span>Celular</span>
              <div className="campo-con-icono"><Phone size={18} /><input {...campo('telefono')} inputMode="numeric" placeholder="300 123 4567" autoComplete="tel" /></div>
            </label>
            {rol === 'conductor' && (
              <>
                <label className="campo"><span>Número de cédula</span>
                  <div className="campo-con-icono"><IdCard size={18} /><input {...campo('cedula')} inputMode="numeric" /></div>
                </label>
                <div className="subtitulo">Dónde vive</div>
                <label className="campo"><span>Dirección</span>
                  <div className="campo-con-icono"><House size={18} /><input {...campo('direccion')} placeholder="Calle 10 # 5-20" /></div>
                </label>
                <div className="fila-2">
                  <label className="campo"><span>Barrio</span><input {...campo('barrio')} /></label>
                  <label className="campo"><span>Referencia <small>(opcional)</small></span><input {...campo('referencia_casa')} placeholder="Casa blanca, rejas verdes" /></label>
                </div>
                <button type="button" className={`boton ${casa ? 'boton-verde' : 'boton-secundario'}`} onClick={leerCasa} disabled={leyendoCasa}>
                  {casa ? <><CheckCircle2 size={18} /> Ubicación de su casa guardada</> : <><MapPin size={18} /> {leyendoCasa ? 'Leyendo ubicación…' : 'Estoy en mi casa: guardar la ubicación'}</>}
                </button>
                <small className="apagado">Si ahora no está en su casa, puede seguir sin esto.</small>

                <div className="subtitulo">Un familiar o conocido</div>
                <small className="apagado" style={{ marginTop: -8 }}>Por si hay que comunicarse con alguien de su confianza.</small>
                <label className="campo"><span>Nombre</span>
                  <div className="campo-con-icono"><Users size={18} /><input {...campo('contacto_nombre')} /></div>
                </label>
                <div className="fila-2">
                  <label className="campo"><span>¿Qué es de usted?</span><input {...campo('contacto_parentesco')} placeholder="Mamá, esposa…" /></label>
                  <label className="campo"><span>Celular</span><input {...campo('contacto_telefono')} inputMode="numeric" /></label>
                </div>
              </>
            )}
            <div className="fila-2">
              <label className="campo"><span>Clave (4 números)</span>
                <div className="campo-con-icono"><Lock size={18} /><input type="password" inputMode="numeric" maxLength={4} value={d.pin} onChange={(e) => setD({ ...d, pin: e.target.value.replace(/\D/g, '') })} /></div>
              </label>
              <label className="campo"><span>Repita la clave</span>
                <div className="campo-con-icono"><Lock size={18} /><input type="password" inputMode="numeric" maxLength={4} value={d.pin2} onChange={(e) => setD({ ...d, pin2: e.target.value.replace(/\D/g, '') })} /></div>
              </label>
            </div>
          </>
        )}

        {paso === 2 && (
          <>
            <div className="paso-titulo"><small className="apagado"><strong>Paso 2 de 4</strong></small><h1>Su vehículo</h1><p>El pasajero verá la foto y la placa para reconocerlo.</p></div>
            <div className="selector-vehiculo">
              {TIPOS.map((t) => (
                <button type="button" key={t} className={tipo === t ? 'activo' : ''} onClick={() => setTipo(t)}>
                  <IconoVehiculo tipo={t} tamano={30} /><span>{NOMBRE_VEHICULO[t]}</span>
                </button>
              ))}
            </div>
            <div className="fila-2">
              <label className="campo"><span>Placa</span><input className="mayusculas" {...campo('placa')} placeholder="ABC12D" /></label>
              <label className="campo"><span>Modelo (año)</span><input {...campo('modelo')} inputMode="numeric" placeholder="2020" maxLength={4} /></label>
            </div>
            <div className="fila-2">
              <label className="campo"><span>Marca</span><input {...campo('marca')} placeholder="Bajaj, AKT…" /></label>
              <label className="campo"><span>Color</span><input {...campo('color')} /></label>
            </div>
            <div className="fotos-grid">
              <CampoFoto etiqueta={`Foto del ${NOMBRE_VEHICULO[tipo].toLowerCase()}`} obligatoria camara="environment" {...foto('vehiculo')} />
              <CampoFoto etiqueta="Foto de la placa" obligatoria camara="environment" {...foto('placa')} />
            </div>
          </>
        )}

        {paso === 3 && (
          <>
            <div className="paso-titulo"><small className="apagado"><strong>Paso 3 de 4</strong></small><h1>Su cara y su cédula</h1><p>La foto de su cara se toma en este momento con la cámara. Los documentos los revisa el administrador.</p></div>
            <div className="fotos-grid">
              <CampoFoto etiqueta="Foto suya (de frente)" obligatoria redonda camara="user" soloCamara {...foto('perfil')} />
              <CampoFoto etiqueta="Cédula por delante" obligatoria camara="environment" {...foto('cedula')} />
              <CampoFoto etiqueta="Cédula por detrás" obligatoria camara="environment" {...foto('cedula_reverso')} />
            </div>
            <small className="apagado">Las marcadas con * son obligatorias. La foto suya se toma en el momento con la cámara: de frente, sin gafas oscuras ni gorra. Tome la cédula sobre una mesa, que se lean bien el nombre y el número.</small>

            <button type="button" className="tarjeta tarjeta-enlace" onClick={() => setConDocs(!conDocs)}>
              <span className="opcion-texto"><strong>¿Tiene licencia, SOAT o tecnomecánica?</strong><small>No es obligatorio. Si los tiene, presione aquí para subirlos.</small></span>
              <ChevronDown size={20} style={{ transform: conDocs ? 'rotate(180deg)' : undefined }} />
            </button>
            {conDocs && DOCUMENTOS.map(({ k, nombre }) => (
              <div key={k} className="documento">
                <CampoFoto etiqueta={nombre} camara="environment" {...foto(k)} />
                <label className="campo"><span>Vence <small>(opcional)</small></span>
                  <input type="date" value={venc[k] ?? ''} onChange={(e) => setVenc({ ...venc, [k]: e.target.value })} />
                </label>
              </div>
            ))}
          </>
        )}

        {paso === 4 && (
          <>
            <div className="paso-titulo"><small className="apagado"><strong>Paso 4 de 4</strong></small><h1>Cuéntele al pasajero quién es</h1><p>Una frase corta. Así se siente seguro al escogerlo.</p></div>
            <label className="campo"><span>Sobre mí</span>
              <textarea rows={4} maxLength={240} {...campo('descripcion')} placeholder="Ej: Soy padre de familia, cristiano, responsable. Llevo 6 años manejando moto en Bosconia." />
              <small>{d.descripcion.length}/240</small>
            </label>
            <div className="chips">
              {EJEMPLOS.map((x) => (
                <button type="button" key={x} onClick={() => setD({ ...d, descripcion: (d.descripcion.trim() ? d.descripcion.trim().replace(/[.,]?$/, ', ') : '') + (d.descripcion.trim() ? x[0].toLowerCase() + x.slice(1) : x) })}>+ {x}</button>
              ))}
            </div>
            <div className="subtitulo">Así lo verá el pasajero</div>
            <section className="tarjeta"><PerfilConductor conductor={vistaPrevia} /></section>
            <Aviso>Al terminar, su cuenta queda en revisión. El administrador verifica sus documentos y le carga saldo para empezar.</Aviso>
          </>
        )}

        {paso === total && (
          <label className="casilla-autorizo">
            <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} />
            <span>Autorizo a BosconiaGo a tratar mis datos personales según la{' '}
              <button type="button" className="enlace" style={{ border: 0, background: 'none', padding: 0, font: 'inherit', textDecoration: 'underline' }} onClick={() => setVerPolitica(true)}>política de datos</button>
              {' '}(Ley 1581 de 2012).</span>
          </label>
        )}
        {verPolitica && (
          <Ventana titulo="Política de datos personales" alCerrar={() => setVerPolitica(false)}>
            <PoliticaDatos />
            <button type="button" className="boton boton-principal" onClick={() => { setAcepto(true); setVerPolitica(false); }}>Entendido, autorizo</button>
          </Ventana>
        )}
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className={`botones-registro ${paso > 1 ? '' : 'solo'}`}>
          {paso > 1 && <button type="button" className="boton boton-gris boton-grande" onClick={() => { setPaso(paso - 1); setError(''); window.scrollTo(0, 0); }}>Atrás</button>}
          <button className="boton boton-principal boton-grande" disabled={enviando}>
            {enviando ? 'Creando…' : paso < total ? 'Siguiente' : rol === 'conductor' ? 'Enviar para revisión' : 'Crear cuenta'}
          </button>
        </div>
      </form>
    </div>
  );
}
