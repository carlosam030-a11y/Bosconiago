// Borrar la cuenta (exigencia de Google Play): desde la app (menú Mi cuenta) o desde la web
// https://bosconiago.web.app/#/borrar-cuenta sin tener la app instalada. La Cloud Function `borrarCuenta` hace el borrado.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { ingresar, pedirBorrarCuenta } from '../lib/datos';
import { useSesion } from '../lib/sesion';
import { Aviso, Barra } from '../componentes/Comunes';

export default function BorrarCuenta() {
  const { usuario, refrescar, cerrar } = useSesion();
  const [telefono, setTelefono] = useState('');
  const [clave, setClave] = useState('');
  const [confirmo, setConfirmo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setEnviando(true);
    try { await ingresar(telefono, clave); await refrescar(); } catch (err) { setError((err as Error).message); } finally { setEnviando(false); }
  }

  async function borrar() {
    setError(''); setEnviando(true);
    try { await pedirBorrarCuenta(); setHecho(true); setTimeout(() => void cerrar(), 4000); }
    catch (err) { setError((err as Error).message); setEnviando(false); }
  }

  return (
    <div className="pantalla">
      <Barra />
      <main className="contenido">
        <h1 className="saludo">Borrar mi cuenta</h1>
        <section className="tarjeta formulario">
          <p>Al borrar su cuenta de BosconiaGo se eliminan: su perfil, su celular, su foto, su cédula y documentos (conductores),
            su dirección, el contacto de su familiar y su ubicación. Ya no podrá entrar con ese celular.</p>
          <p className="apagado">Por seguridad y contabilidad se guarda, sin su celular, el registro de los viajes hechos, las recargas
            y las comisiones. Si es conductor, el saldo que le quede se pierde.</p>
        </section>

        {hecho ? (
          <Aviso tipo="ok">Listo. Su cuenta se está borrando. En unos minutos ya no existirá.</Aviso>
        ) : !usuario ? (
          <form className="tarjeta formulario" onSubmit={entrar}>
            <strong>Primero confirme que es usted</strong>
            <label className="campo"><span>Celular</span><input inputMode="numeric" value={telefono} onChange={(e) => setTelefono(e.target.value)} required /></label>
            <label className="campo"><span>Clave</span><input type="password" value={clave} onChange={(e) => setClave(e.target.value)} required /></label>
            {error && <Aviso tipo="error">{error}</Aviso>}
            <button className="boton boton-principal" disabled={enviando}>{enviando ? 'Entrando…' : 'Continuar'}</button>
          </form>
        ) : usuario.rol === 'admin' ? (
          <Aviso>La cuenta del administrador no se puede borrar desde aquí.</Aviso>
        ) : (
          <section className="tarjeta formulario">
            <label className="campo"><span>Para confirmar, escriba BORRAR</span>
              <input value={confirmo} onChange={(e) => setConfirmo(e.target.value)} autoCapitalize="characters" />
            </label>
            {error && <Aviso tipo="error">{error}</Aviso>}
            <button className="boton boton-rojo" disabled={enviando || confirmo.trim().toUpperCase() !== 'BORRAR'} onClick={() => void borrar()}>
              <Trash2 size={18} /> Borrar mi cuenta para siempre
            </button>
          </section>
        )}
        <Link to="/" className="boton boton-gris">Volver</Link>
      </main>
    </div>
  );
}
