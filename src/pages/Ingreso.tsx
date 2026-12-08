import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Lock } from 'lucide-react';
import { ADMIN_PRUEBA, ingresar } from '../lib/datos';
import { useSesion } from '../lib/sesion';
import { Logo } from '../componentes/Iconos';
import { Aviso } from '../componentes/Comunes';

export default function Ingreso() {
  const { refrescar } = useSesion();
  const [telefono, setTelefono] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await ingresar(telefono, pin);
      await refrescar();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <div className="login-marca">
        <div className="login-marca-contenido">
          <div className="logo-grande"><Logo tamano={56} /></div>
          <h1 className="login-titulo">BosconiaGo</h1>
          <p className="login-lema">Moto, motocarro o carro. Usted pone el precio y el conductor le responde.</p>
          <div className="login-lugar">Bosconia, Cesar</div>
        </div>
      </div>

      <form className="login-formulario" onSubmit={entrar}>
        <h2>Iniciar sesión</h2>
        <label className="campo">
          <span>Celular</span>
          <div className="campo-con-icono">
            <Phone size={18} />
            <input inputMode="numeric" autoComplete="tel" placeholder="300 123 4567" value={telefono}
              onChange={(e) => setTelefono(e.target.value)} required />
          </div>
        </label>
        <label className="campo">
          <span>Clave de 4 números</span>
          <div className="campo-con-icono">
            <Lock size={18} />
            <input type="password" inputMode="numeric" maxLength={4} placeholder="••••" value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} required />
          </div>
        </label>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <button className="boton boton-principal" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <Link to="/registro" className="boton boton-secundario">Crear cuenta</Link>
        <p className="nota-prueba">
          Versión de prueba (datos guardados solo en este teléfono). Administrador: {ADMIN_PRUEBA.telefono} · clave {ADMIN_PRUEBA.pin}
        </p>
      </form>
    </div>
  );
}
