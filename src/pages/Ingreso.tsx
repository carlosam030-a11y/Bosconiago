import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Lock, MapPin } from 'lucide-react';
import { ingresar } from '../lib/datos';
import { useSesion } from '../lib/sesion';
import { Logo } from '../componentes/Iconos';
import { Aviso } from '../componentes/Comunes';

export default function Ingreso() {
  const { refrescar } = useSesion();
  const [telefono, setTelefono] = useState('');
  const [pin, setPin] = useState('');
  const [larga, setLarga] = useState(false); // el administrador entra con clave larga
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
        <svg className="login-ruta" viewBox="0 0 230 150" fill="none" aria-hidden>
          <path d="M14 132 C 70 120, 60 60, 120 64 S 190 30, 206 18" stroke="#ffc21a" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 10" />
          <circle cx="14" cy="132" r="9" fill="#111214" stroke="#fff" strokeWidth="3" />
          <circle cx="14" cy="132" r="3.5" fill="#fff" />
          <path d="M206 2c-9 0-16 7-16 15.6 0 11.4 16 25.4 16 25.4s16-14 16-25.4C222 9 215 2 206 2z" fill="#ffc21a" stroke="#111214" strokeWidth="2" />
          <rect x="201" y="12" width="10" height="10" rx="1.5" fill="#111214" />
        </svg>
        <div className="login-marca-contenido">
          <div className="logo-grande"><Logo tamano={58} /></div>
          <h1 className="login-titulo">Bosconia<span>Go</span></h1>
          <p className="login-lema">Moto, motocarro o carro. Usted pone el precio y el conductor le responde.</p>
          <div className="login-lugar"><MapPin size={15} /> Bosconia, Cesar</div>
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
          <span>{larga ? 'Clave' : 'Clave de 4 números'}</span>
          <div className="campo-con-icono">
            <Lock size={18} />
            {larga
              ? <input type="password" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} required />
              : <input type="password" inputMode="numeric" maxLength={4} placeholder="••••" value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} required />}
          </div>
        </label>
        <button type="button" className="enlace-suave" style={{ border: 0, background: 'none', fontSize: '.82rem', alignSelf: 'flex-start', padding: 0 }}
          onClick={() => { setLarga(!larga); setPin(''); }}>
          {larga ? 'Entrar con clave de 4 números' : 'Administrador: entrar con clave larga'}
        </button>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <button className="boton boton-principal" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <Link to="/registro" className="boton boton-secundario">Crear cuenta</Link>
        <div className="enlaces-legales">
          <Link to="/politica">Política de datos</Link>
          <Link to="/borrar-cuenta">Borrar mi cuenta</Link>
        </div>
      </form>
    </div>
  );
}
