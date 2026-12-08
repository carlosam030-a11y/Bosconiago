// Recarga de saldo del conductor: consigna al Nequi de BosconiaGo, sube el comprobante y la app lo lee sola.
import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Copy, Loader2, XCircle, AlertTriangle } from 'lucide-react';
import { escucharMisRecargas, leerConfig, pesos, solicitarRecarga, type EstadoRecarga, type Recarga, type Usuario } from '../lib/datos';
import { useDatos } from '../lib/sesion';
import { Aviso, Ventana } from './Comunes';
import CampoFoto from './CampoFoto';

const VALORES = [10000, 20000, 30000, 50000];

export function VentanaRecargar({ conductor, alCerrar }: { conductor: Usuario; alCerrar: () => void }) {
  const config = useDatos(leerConfig);
  const [valor, setValor] = useState('');
  const [foto, setFoto] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const numero = Number(valor.replace(/\D/g, ''));
  const nequi = config?.nequi;

  async function copiar() {
    try { await navigator.clipboard.writeText(nequi?.numero ?? ''); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch { /* sin permiso */ }
  }

  async function enviar() {
    setError('');
    setEnviando(true);
    try { await solicitarRecarga(conductor, numero, foto); alCerrar(); } catch (e) { setError((e as Error).message); setEnviando(false); }
  }

  return (
    <Ventana titulo="Recargar saldo" alCerrar={alCerrar}>
      {!nequi?.numero ? (
        <Aviso tipo="alerta">El administrador todavía no ha configurado la cuenta para recargas. Comuníquese con él.</Aviso>
      ) : (
        <>
          <div className="paso-recarga"><span>1</span> Envíe el valor al Nequi de BosconiaGo</div>
          {nequi.qr && <img className="qr-nequi" src={nequi.qr} alt="Código QR de Nequi" />}
          <div className="nequi-datos">
            <div><small>Nequi</small><strong>{nequi.numero}</strong><small>{nequi.titular}</small></div>
            <button className="boton boton-chico boton-gris" onClick={() => void copiar()}><Copy size={16} /> {copiado ? 'Copiado' : 'Copiar'}</button>
          </div>

          <div className="paso-recarga"><span>2</span> ¿Cuánto envió?</div>
          <div className="chips">
            {VALORES.map((v) => <button key={v} className={numero === v ? 'activo' : ''} onClick={() => setValor(String(v))}>{pesos(v)}</button>)}
          </div>
          <label className="campo"><span>Valor enviado</span>
            <input inputMode="numeric" value={numero ? numero.toLocaleString('es-CO') : ''} onChange={(e) => setValor(e.target.value.replace(/\D/g, ''))} placeholder="Otro valor" />
          </label>

          <div className="paso-recarga"><span>3</span> Suba la captura del comprobante</div>
          <CampoFoto etiqueta="Captura del comprobante de Nequi" obligatoria ladoMax={1400} calidad={0.85} valor={foto} alCambiar={setFoto} />
          <small className="apagado">Debe verse completo: valor, fecha, hora, referencia y a quién se envió. La app lo revisa sola y le carga el saldo en segundos.</small>

          {error && <Aviso tipo="error">{error}</Aviso>}
          <div className="acciones">
            <button className="boton boton-chico boton-gris" onClick={alCerrar}>Cancelar</button>
            <button className="boton boton-chico boton-verde" disabled={!numero || !foto || enviando} onClick={() => void enviar()}>{enviando ? 'Enviando…' : 'Enviar comprobante'}</button>
          </div>
        </>
      )}
    </Ventana>
  );
}

export const NOMBRE_ESTADO_RECARGA: Record<EstadoRecarga, string> = {
  revisando: 'Revisando comprobante…', aprobada: 'Aprobada', manual: 'En revisión del administrador', rechazada: 'Rechazada', falsa: 'Recarga falsa',
};

export function IconoEstadoRecarga({ estado }: { estado: EstadoRecarga }) {
  if (estado === 'revisando') return <Loader2 size={18} className="girando" />;
  if (estado === 'aprobada') return <CheckCircle2 size={18} className="color-verde" />;
  if (estado === 'manual') return <Clock size={18} className="color-amarillo" />;
  if (estado === 'falsa') return <AlertTriangle size={18} className="color-rojo" />;
  return <XCircle size={18} className="color-rojo" />;
}

// Últimas recargas del conductor, con su estado en vivo.
export function MisRecargas({ conductorId }: { conductorId: string }) {
  const [lista, setLista] = useState<Recarga[]>([]);
  useEffect(() => escucharMisRecargas(conductorId, setLista), [conductorId]);
  if (!lista.length) return null;
  return (
    <>
      <div className="subtitulo">Mis recargas</div>
      <section className="tarjeta lista-simple">
        {lista.slice(0, 6).map((r) => (
          <div key={r.id} className="fila-mov">
            <div>
              <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconoEstadoRecarga estado={r.estado} /> {NOMBRE_ESTADO_RECARGA[r.estado]}</strong>
              <small>{new Date(r.creado).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}{r.motivo && r.estado !== 'aprobada' ? ' · ' + r.motivo : ''}</small>
            </div>
            <span>{pesos(r.valor_acreditado ?? r.valor_declarado)}</span>
          </div>
        ))}
      </section>
    </>
  );
}
