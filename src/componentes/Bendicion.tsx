// Saludo con bendición la PRIMERA vez que cada persona abre la app en el día (Carlos 2026-12-08).
// Pasajero: "¿A dónde vas hoy?" + que la presencia de Dios lo acompañe. Conductor: bendición en cada carrera, para él y su familia.
// Versículos cortos de la Reina-Valera 1909 (dominio público). Se escoge uno distinto cada día.
import { useState } from 'react';
import { Sun, Sunset, Moon } from 'lucide-react';
import type { Rol } from '../lib/datos';

const VERSICULOS: { texto: string; cita: string }[] = [
  { texto: 'Jehová te bendiga, y te guarde.', cita: 'Números 6:24' },
  { texto: 'Jehová guardará tu salida y tu entrada, desde ahora y para siempre.', cita: 'Salmos 121:8' },
  { texto: 'Encomienda a Jehová tu camino, y espera en él; y él hará.', cita: 'Salmos 37:5' },
  { texto: 'Reconócelo en todos tus caminos, y él enderezará tus veredas.', cita: 'Proverbios 3:6' },
  { texto: 'Este es el día que hizo Jehová: nos gozaremos y alegraremos en él.', cita: 'Salmos 118:24' },
  { texto: 'Todo lo puedo en Cristo que me fortalece.', cita: 'Filipenses 4:13' },
  { texto: 'Pues que a sus ángeles mandará cerca de ti, que te guarden en todos tus caminos.', cita: 'Salmos 91:11' },
  { texto: 'Esfuérzate y sé valiente: no temas ni desmayes, porque Jehová tu Dios será contigo en donde quiera que fueres.', cita: 'Josué 1:9' },
  { texto: 'Jehová es mi pastor; nada me faltará.', cita: 'Salmos 23:1' },
  { texto: 'Echa sobre Jehová tu carga, y él te sustentará.', cita: 'Salmos 55:22' },
];

const MENSAJE: Record<'pasajero' | 'conductor', { titulo: string; texto: string; boton: string }> = {
  pasajero: {
    titulo: '¿A dónde vas hoy?',
    texto: 'Que en este día la presencia de Dios te acompañe a donde vayas.',
    boton: '¿A dónde vamos?',
  },
  conductor: {
    titulo: 'Que Dios bendiga tu día',
    texto: 'Que la bendición de Dios te acompañe en cada carrera que hagas, y te guarde a ti y a tu familia.',
    boton: 'Empezar el día',
  },
};

function hoyColombia(): string {
  return new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export default function Bendicion({ usuarioId, nombre, rol }: { usuarioId: string; nombre: string; rol: Rol }) {
  const clave = `bosconiago:bendicion:${usuarioId}`;
  const hoy = hoyColombia();
  const [visible, setVisible] = useState(() => {
    if (rol === 'admin') return false;
    try { return localStorage.getItem(clave) !== hoy; } catch { return false; }
  });
  if (!visible || rol === 'admin') return null;

  const cerrar = () => {
    try { localStorage.setItem(clave, hoy); } catch { /* sin espacio */ }
    setVisible(false);
  };
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 18 ? 'Buenas tardes' : 'Buenas noches';
  const Icono = hora < 12 ? Sun : hora < 18 ? Sunset : Moon;
  const dia = Math.floor(Date.now() / 86400000);
  const v = VERSICULOS[dia % VERSICULOS.length];
  const m = MENSAJE[rol];

  return (
    <div className="ventana-fondo" onClick={cerrar}>
      <div className="ventana bendicion" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Saludo del día">
        <span className="bendicion-icono"><Icono size={30} /></span>
        <p className="bendicion-saludo">{saludo}, {nombre.split(' ')[0]}</p>
        <h2>{m.titulo}</h2>
        <p>{m.texto}</p>
        <blockquote>
          “{v.texto}”
          <cite>{v.cita} · Reina-Valera 1909</cite>
        </blockquote>
        <button className="boton boton-acento" onClick={cerrar}>{m.boton}</button>
      </div>
    </div>
  );
}
