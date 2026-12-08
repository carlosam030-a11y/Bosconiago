import { useState } from 'react';
import { Camera } from 'lucide-react';
import { comprimirFoto } from '../lib/fotos';

interface Props {
  etiqueta: string;
  valor?: string;
  alCambiar: (dataUrl: string) => void;
  obligatoria?: boolean;
  redonda?: boolean;
  camara?: 'user' | 'environment'; // abrir directo la cámara de adelante (selfie) o la de atrás
  ladoMax?: number; // comprobantes: más grande para que se lea el texto
  calidad?: number;
}

// Recuadro para tomar o escoger una foto. Se comprime antes de guardarla.
export default function CampoFoto({ etiqueta, valor, alCambiar, obligatoria, redonda, camara, ladoMax, calidad }: Props) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function escoger(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setCargando(true);
    setError('');
    try { alCambiar(await comprimirFoto(f, ladoMax, calidad)); } catch (err) { setError((err as Error).message); } finally { setCargando(false); }
  }

  return (
    <label className={`foto-campo ${redonda ? 'redonda' : ''} ${valor ? 'lista' : ''}`}>
      <input type="file" accept="image/*" capture={camara} onChange={(e) => void escoger(e)} aria-label={etiqueta} />
      {valor ? (
        <>
          <img src={valor} alt={etiqueta} />
          <span className="foto-etiqueta">{etiqueta} · cambiar</span>
        </>
      ) : (
        <>
          <Camera size={26} />
          <span>{cargando ? 'Cargando…' : etiqueta}{obligatoria && <span className="obligatoria"> *</span>}</span>
          {error && <small className="color-rojo">{error}</small>}
        </>
      )}
    </label>
  );
}
