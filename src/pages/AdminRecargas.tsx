// Trazabilidad de recargas (solo administrador): lo que recargó cada conductor, día por día,
// para compararlo con lo que llegó al Nequi y detectar comprobantes falsos.
import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Check, X, AlertTriangle, Phone } from 'lucide-react';
import {
  aprobarRecarga, escucharRecargasEntre, escucharRecargasPendientes, marcarRecargaFalsa, pesos, rechazarRecarga, verificarRecarga,
  type EstadoRecarga, type Recarga,
} from '../lib/datos';
import { useSesion } from '../lib/sesion';
import { Aviso, Ventana } from '../componentes/Comunes';
import { IconoEstadoRecarga, NOMBRE_ESTADO_RECARGA } from '../componentes/Recargar';

type Filtro = 'todas' | 'aprobada' | 'pendientes' | 'rechazada' | 'falsa';

// Día en Colombia (UTC-5) como AAAA-MM-DD.
function hoyColombia(): string {
  return new Date(Date.now() - 5 * 3600 * 1000).toISOString().slice(0, 10);
}
function rangoDelDia(dia: string): [number, number] {
  const [a, m, d] = dia.split('-').map(Number);
  const inicio = Date.UTC(a, m - 1, d) + 5 * 3600 * 1000;
  return [inicio, inicio + 24 * 3600 * 1000];
}
function moverDia(dia: string, n: number): string {
  const [i] = rangoDelDia(dia);
  return new Date(i + n * 24 * 3600 * 1000 - 5 * 3600 * 1000).toISOString().slice(0, 10);
}

export default function AdminRecargas() {
  const { usuario } = useSesion();
  const [dia, setDia] = useState(hoyColombia());
  const [delDia, setDelDia] = useState<Recarga[]>([]);
  const [pendientes, setPendientes] = useState<Recarga[]>([]);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [grande, setGrande] = useState<string | null>(null);
  const [aprobar, setAprobar] = useState<Recarga | null>(null);
  const [rechazar, setRechazar] = useState<Recarga | null>(null);
  const [falsa, setFalsa] = useState<Recarga | null>(null);
  const [error, setError] = useState('');
  const admin = usuario?.nombre ?? 'Administrador';

  useEffect(() => { const [a, b] = rangoDelDia(dia); return escucharRecargasEntre(a, b, setDelDia); }, [dia]);
  useEffect(() => escucharRecargasPendientes(setPendientes), []);

  const aprobadas = delDia.filter((r) => r.estado === 'aprobada');
  const total = aprobadas.reduce((s, r) => s + (r.valor_acreditado ?? 0), 0);
  const sinVerificar = aprobadas.filter((r) => !r.verificada);
  const totalSinVerificar = sinVerificar.reduce((s, r) => s + (r.valor_acreditado ?? 0), 0);

  const lista = useMemo(() => {
    if (filtro === 'pendientes') return pendientes;
    if (filtro === 'todas') return delDia;
    return delDia.filter((r) => r.estado === filtro);
  }, [filtro, delDia, pendientes]);

  const fecha = new Date(rangoDelDia(dia)[0] + 6 * 3600 * 1000).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <div className="selector-dia">
        <button className="boton-icono" aria-label="Día anterior" onClick={() => setDia(moverDia(dia, -1))}><ChevronLeft size={20} /></button>
        <label><span>{dia === hoyColombia() ? 'Hoy' : fecha}</span><input type="date" value={dia} max={hoyColombia()} onChange={(e) => e.target.value && setDia(e.target.value)} /></label>
        <button className="boton-icono" aria-label="Día siguiente" disabled={dia >= hoyColombia()} onClick={() => setDia(moverDia(dia, 1))}><ChevronRight size={20} /></button>
      </div>

      <div className="resumen-dia">
        <div><small>Recargado</small><strong>{pesos(total)}</strong><small>{aprobadas.length} {aprobadas.length === 1 ? 'recarga' : 'recargas'}</small></div>
        <div><small>Sin verificar en Nequi</small><strong className={totalSinVerificar ? 'color-amarillo' : ''}>{pesos(totalSinVerificar)}</strong><small>{sinVerificar.length} por revisar</small></div>
        <div><small>Por aprobar (todas)</small><strong className={pendientes.length ? 'color-rojo' : ''}>{pendientes.length}</strong><small>esperando</small></div>
      </div>
      <Aviso>Compare el total “Recargado” con lo que llegó hoy al Nequi. Marque cada una como <strong>Llegó</strong>; si alguna no llegó, toque <strong>Recarga falsa</strong>.</Aviso>

      <div className="chips">
        {([['todas', 'Todas del día'], ['pendientes', `Por aprobar (${pendientes.length})`], ['aprobada', 'Aprobadas'], ['rechazada', 'Rechazadas'], ['falsa', 'Falsas']] as [Filtro, string][]).map(([f, t]) => (
          <button key={f} className={filtro === f ? 'activo' : ''} onClick={() => setFiltro(f)}>{t}</button>
        ))}
      </div>
      {error && <Aviso tipo="error">{error}</Aviso>}

      {lista.length === 0 && <section className="tarjeta vacio">No hay recargas en esta lista.</section>}
      {lista.map((r) => (
        <section key={r.id} className="tarjeta recarga">
          <div className="recarga-cabeza">
            <img src={r.comprobante} alt="Comprobante" onClick={() => setGrande(r.comprobante)} />
            <div className="opcion-texto">
              <strong>{r.conductor_nombre}{r.placa ? ` · ${r.placa}` : ''}</strong>
              <small>{new Date(r.creado).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })}</small>
              <span className={`etiqueta etiqueta-${r.estado}`} style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <IconoEstadoRecarga estado={r.estado} /> {NOMBRE_ESTADO_RECARGA[r.estado as EstadoRecarga]}{r.estado === 'aprobada' && r.aprobada_por === 'automatico' ? ' (automática)' : ''}
              </span>
            </div>
            <div className="recarga-valor">{pesos(r.valor_acreditado ?? r.valor_declarado)}</div>
          </div>
          {r.motivo && r.estado !== 'aprobada' && <small className={r.estado === 'manual' ? 'color-amarillo' : 'color-rojo'}>{r.motivo}</small>}
          {r.lectura && (
            <dl className="lectura">
              <dt>Leído</dt><dd>{r.lectura.valor ? pesos(r.lectura.valor) : '—'} · {r.lectura.fecha ?? '—'} {r.lectura.hora ?? ''}</dd>
              <dt>Referencia</dt><dd>{r.lectura.referencia || '—'}</dd>
              <dt>Para</dt><dd>{[r.lectura.destino_nombre, r.lectura.destino_numero].filter(Boolean).join(' · ') || '—'}</dd>
            </dl>
          )}
          <div className="acciones" style={{ justifyContent: 'space-between' }}>
            <a className="enlace" href={`https://wa.me/57${r.conductor_telefono}`} target="_blank" rel="noreferrer"><Phone size={14} /> {r.conductor_telefono}</a>
            {r.estado === 'aprobada' && (
              <label className="verificado">
                <input type="checkbox" checked={!!r.verificada} onChange={(e) => void verificarRecarga(r, e.target.checked, admin).catch((x: Error) => setError(x.message))} />
                Llegó al Nequi
              </label>
            )}
          </div>
          <div className="acciones">
            {(r.estado === 'manual' || r.estado === 'revisando' || r.estado === 'rechazada') && (
              <>
                {r.estado !== 'rechazada' && <button className="boton boton-chico boton-rojo" onClick={() => setRechazar(r)}><X size={16} /> Rechazar</button>}
                <button className="boton boton-chico boton-verde" onClick={() => setAprobar(r)}><Check size={16} /> Aprobar y cargar</button>
              </>
            )}
            {r.estado === 'aprobada' && !r.verificada && (
              <button className="boton boton-chico boton-rojo" onClick={() => setFalsa(r)}><AlertTriangle size={16} /> Recarga falsa</button>
            )}
          </div>
        </section>
      ))}

      {grande && <div className="foto-grande" onClick={() => setGrande(null)}><img src={grande} alt="" /></div>}
      {aprobar && <VentanaAprobar r={aprobar} admin={admin} alCerrar={() => setAprobar(null)} />}
      {rechazar && <VentanaRechazar r={rechazar} alCerrar={() => setRechazar(null)} />}
      {falsa && (
        <Ventana titulo="¿Marcar como recarga falsa?" alCerrar={() => setFalsa(null)}>
          <p>Se le quitarán <strong>{pesos(falsa.valor_acreditado ?? falsa.valor_declarado)}</strong> del saldo a <strong>{falsa.conductor_nombre}</strong> (puede quedar en negativo) y su cuenta quedará <strong>suspendida</strong>.</p>
          <p className="apagado">Hágalo solo si revisó el Nequi y esa plata no llegó.</p>
          <div className="acciones">
            <button className="boton boton-chico boton-gris" onClick={() => setFalsa(null)}>Cancelar</button>
            <button className="boton boton-chico boton-rojo" onClick={() => void marcarRecargaFalsa(falsa, admin).then(() => setFalsa(null)).catch((x: Error) => { setError(x.message); setFalsa(null); })}>Sí, es falsa</button>
          </div>
        </Ventana>
      )}
    </>
  );
}

function VentanaAprobar({ r, admin, alCerrar }: { r: Recarga; admin: string; alCerrar: () => void }) {
  const [valor, setValor] = useState(String(r.lectura?.valor || r.valor_declarado));
  const [error, setError] = useState('');
  const n = Number(valor.replace(/\D/g, ''));
  return (
    <Ventana titulo={`Aprobar recarga de ${r.conductor_nombre}`} alCerrar={alCerrar}>
      <img src={r.comprobante} alt="Comprobante" style={{ maxHeight: '45dvh', objectFit: 'contain', borderRadius: 10 }} />
      <p className="apagado">Revise en el Nequi que la plata sí llegó antes de aprobar.</p>
      <label className="campo"><span>Valor a cargar</span>
        <input inputMode="numeric" value={n ? n.toLocaleString('es-CO') : ''} onChange={(e) => setValor(e.target.value.replace(/\D/g, ''))} />
      </label>
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="acciones">
        <button className="boton boton-chico boton-gris" onClick={alCerrar}>Cancelar</button>
        <button className="boton boton-chico boton-verde" disabled={!n} onClick={() => void aprobarRecarga(r, n, admin).then(alCerrar).catch((x: Error) => setError(x.message))}>Cargar {pesos(n)}</button>
      </div>
    </Ventana>
  );
}

function VentanaRechazar({ r, alCerrar }: { r: Recarga; alCerrar: () => void }) {
  const [motivo, setMotivo] = useState('');
  return (
    <Ventana titulo="Rechazar recarga" alCerrar={alCerrar}>
      <label className="campo"><span>Motivo (lo verá el conductor)</span>
        <textarea rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej: la plata no llegó al Nequi" />
      </label>
      <div className="acciones">
        <button className="boton boton-chico boton-gris" onClick={alCerrar}>Cancelar</button>
        <button className="boton boton-chico boton-rojo" disabled={!motivo.trim()} onClick={() => void rechazarRecarga(r, motivo.trim()).then(alCerrar)}>Rechazar</button>
      </div>
    </Ventana>
  );
}
