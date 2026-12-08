import type { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { useSesion } from '../lib/sesion';
import { Logo } from './Iconos';

const NOMBRE_ROL = { pasajero: 'Pasajero', conductor: 'Conductor', admin: 'Administrador' } as const;

export function Barra() {
  const { usuario, cerrar } = useSesion();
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
        <button className="boton-icono" onClick={cerrar} aria-label="Cerrar sesión" title="Cerrar sesión">
          <LogOut size={20} />
        </button>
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
