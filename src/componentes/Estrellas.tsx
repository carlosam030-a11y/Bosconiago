// Estrellas para calificar (1 a 5) y para mostrar el promedio.
import { useState } from 'react';
import { Star } from 'lucide-react';
import { calificar, promedio, type Usuario } from '../lib/datos';
import { Aviso } from './Comunes';

export function Promedio({ usuario, nuevo = 'Nuevo' }: { usuario?: Pick<Usuario, 'calificacion'> | null; nuevo?: string }) {
  const p = promedio(usuario);
  if (!p) return <span className="promedio apagado">{nuevo}</span>;
  return <span className="promedio"><Star size={14} fill="currentColor" /> {p.valor.toLocaleString('es-CO', { minimumFractionDigits: 1 })} <small>({p.cantidad})</small></span>;
}

const TEXTO = ['', 'Muy malo', 'Malo', 'Regular', 'Bueno', 'Excelente'];
const SUGERENCIAS_CONDUCTOR = ['Manejó con cuidado', 'Muy amable', 'Llegó rápido', 'Vehículo limpio', 'Manejó muy rápido', 'Se demoró mucho'];
const SUGERENCIAS_PASAJERO = ['Muy amable', 'Puntual', 'Pagó bien', 'Me hizo esperar mucho', 'Grosero'];

export function Calificar({ viajeId, a, nombre, alTerminar }: { viajeId: string; a: 'conductor' | 'pasajero'; nombre: string; alTerminar: () => void }) {
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const sugerencias = a === 'conductor' ? SUGERENCIAS_CONDUCTOR : SUGERENCIAS_PASAJERO;

  async function enviar() {
    setError(''); setEnviando(true);
    try { await calificar(viajeId, a, estrellas, comentario); alTerminar(); } catch (e) { setError((e as Error).message); setEnviando(false); }
  }

  return (
    <div className="formulario centrado">
      <p>¿Cómo le fue con {nombre}?</p>
      <div className="estrellas" role="radiogroup" aria-label="Calificación">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n} estrellas`} className={n <= estrellas ? 'activa' : ''} onClick={() => setEstrellas(n)}>
            <Star size={36} fill={n <= estrellas ? 'currentColor' : 'none'} />
          </button>
        ))}
      </div>
      <small className="apagado">{TEXTO[estrellas] || 'Toque las estrellas'}</small>
      {estrellas > 0 && (
        <>
          <div className="chips" style={{ justifyContent: 'center' }}>
            {sugerencias.map((x) => (
              <button key={x} type="button" className={comentario.includes(x) ? 'activo' : ''}
                onClick={() => setComentario(comentario.includes(x) ? comentario.replace(x, '').replace(/^,\s*|,\s*$/g, '').replace(/,\s*,/g, ',') : (comentario ? comentario + ', ' : '') + x)}>{x}</button>
            ))}
          </div>
          <label className="campo"><span>Comentario <small>(opcional)</small></span>
            <input value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={140} />
          </label>
        </>
      )}
      {error && <Aviso tipo="error">{error}</Aviso>}
      <button className="boton boton-acento" disabled={!estrellas || enviando} onClick={() => void enviar()}>{enviando ? 'Enviando…' : 'Calificar'}</button>
      <button className="boton boton-gris" onClick={alTerminar}>Ahora no</button>
    </div>
  );
}
