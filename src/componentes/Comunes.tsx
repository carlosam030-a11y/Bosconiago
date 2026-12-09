import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleUser, FileText, LogOut, Trash2 } from 'lucide-react';
import { useSesion } from '../lib/sesion';
import { Logo } from './Iconos';

const NOMBRE_ROL = { pasajero: 'Pasajero', conductor: 'Conductor', admin: 'Administrador' } as const;

export function Barra() {
  const { usuario, cerrar } = useSesion();
  const [menu, setMenu] = useState(false);
  const ir = useNavigate();
  return (
    <header className="barra">
      <div className="barra-marca">
        <Logo tamano={34} />
        <div>
          <div className="barra-titulo">BosconiaGo</div>
          {usuario && <div className="barra-sub">{NOMBRE_ROL[usuario.rol]}</div>}
        </div>
      </div>
      {usuario && (
        <button className="boton-icono" onClick={() => setMenu(true)} aria-label="Mi cuenta" title="Mi cuenta">
          <CircleUser size={22} />
        </button>
      )}
      {menu && usuario && (
        <Ventana titulo={`Mi cuenta · ${usuario.nombre}`} alCerrar={() => setMenu(false)}>
          <div className="menu-cuenta">
            <button className="boton boton-gris" onClick={() => { setMenu(false); ir('/politica'); }}><FileText size={18} /> Política de datos</button>
            {usuario.rol !== 'admin' && <button className="boton boton-gris" onClick={() => { setMenu(false); ir('/borrar-cuenta'); }}><Trash2 size={18} /> Borrar mi cuenta</button>}
            <button className="boton boton-principal" onClick={() => { setMenu(false); void cerrar(); }}><LogOut size={18} /> Cerrar sesión</button>
          </div>
        </Ventana>
      )}
    </header>
  );
}

export function Pantalla({ children }: { children: ReactNode }) {
  return (
    <div className="pantalla">
      <Barra />
      <main className="contenido">{children}</main>
    </div>
  );
}

export function Ventana({ titulo, children, alCerrar }: { titulo: string; children: ReactNode; alCerrar: () => void }) {
  return (
    <div className="ventana-fondo" onClick={alCerrar}>
      <div className="ventana" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={titulo}>
        <div className="ventana-titulo">{titulo}</div>
        {children}
      </div>
    </div>
  );
}

export function Aviso({ tipo = 'info', children }: { tipo?: 'info' | 'error' | 'ok' | 'alerta'; children: ReactNode }) {
  return <div className={`aviso aviso-${tipo}`}>{children}</div>;
}
