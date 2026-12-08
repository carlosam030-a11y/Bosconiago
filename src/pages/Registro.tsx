import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Phone, Lock } from 'lucide-react';
import { registrar, NOMBRE_VEHICULO, type TipoVehiculo } from '../lib/datos';
import { useSesion } from '../lib/sesion';
import { IconoVehiculo } from '../componentes/Iconos';
import { Aviso } from '../componentes/Comunes';

const TIPOS: TipoVehiculo[] = ['moto', 'motocarro', 'carro'];

export default function Registro() {
  const { refrescar } = useSesion();
  const ir = useNavigate();
  const [rol, setRol] = useState<'pasajero' | 'conductor'>('pasajero');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [tipo, setTipo] = useState<TipoVehiculo>('moto');
  const [placa, setPlaca] = useState('');
  const [marca, setMarca] = useState('');
  const [color, setColor] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (pin !== pin2) { setError('Las dos claves no son iguales.'); return; }
    setEnviando(true);
    try {
      await registrar({
        nombre, telefono, pin, rol,
        vehiculo: rol === 'conductor' ? { tipo, placa, marca, color } : undefined,
      });
      await refrescar();
      ir('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="pantalla">
      <header className="barra">
        <Link to="/" className="boton-icono" aria-label="Volver"><ArrowLeft size={20} /></Link>
        <div className="barra-titulo">Crear cuenta</div>
        <span style={{ width: 40 }} />
      </header>
      <form className="contenido formulario" onSubmit={crear}>
        <div className="selector-doble">
          <button type="button" className={rol === 'pasajero' ? 'activo' : ''} onClick={() => setRol('pasajero')}>Quiero viajar</button>
          <button type="button" className={rol === 'conductor' ? 'activo' : ''} onClick={() => setRol('conductor')}>Quiero conducir</button>
        </div>

        <label className="campo">
          <span>Nombre completo</span>
          <div className="campo-con-icono"><User size={18} />
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" required />
          </div>
        </label>
        <label className="campo">
          <span>Celular</span>
          <div className="campo-con-icono"><Phone size={18} />
            <input inputMode="numeric" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="300 123 4567" required />
          </div>
        </label>
        <div className="fila-2">
          <label className="campo">
            <span>Clave (4 números)</span>
            <div className="campo-con-icono"><Lock size={18} />
              <input type="password" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} required />
            </div>
          </label>
          <label className="campo">
            <span>Repita la clave</span>
            <div className="campo-con-icono"><Lock size={18} />
              <input type="password" inputMode="numeric" maxLength={4} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} required />
            </div>
          </label>
        </div>

        {rol === 'conductor' && (
          <>
            <div className="subtitulo">Su vehículo</div>
            <div className="selector-vehiculo">
              {TIPOS.map((t) => (
                <button type="button" key={t} className={tipo === t ? 'activo' : ''} onClick={() => setTipo(t)}>
                  <IconoVehiculo tipo={t} tamano={30} />
                  <span>{NOMBRE_VEHICULO[t]}</span>
                </button>
              ))}
            </div>
            <label className="campo">
              <span>Placa</span>
              <input className="mayusculas" value={placa} onChange={(e) => setPlaca(e.target.value)} placeholder="ABC12D" required />
            </label>
            <div className="fila-2">
              <label className="campo"><span>Marca</span>
                <input value={marca} onChange={(e) => setMarca(e.target.value)} placeholder="Bajaj, AKT…" required />
              </label>
              <label className="campo"><span>Color</span>
                <input value={color} onChange={(e) => setColor(e.target.value)} required />
              </label>
            </div>
            <Aviso>Su cuenta queda en revisión. El administrador la aprueba y le carga saldo para empezar a recibir viajes.</Aviso>
          </>
        )}

        {error && <Aviso tipo="error">{error}</Aviso>}
        <button className="boton boton-principal" disabled={enviando}>{enviando ? 'Creando…' : 'Crear cuenta'}</button>
      </form>
    </div>
  );
}
