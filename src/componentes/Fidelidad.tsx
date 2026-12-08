// Carrera gratis por fidelidad: el pasajero ve cuántas lleva y cuántas le faltan.
import { Gift } from 'lucide-react';
import { avanceGratisDe, pesos, type AvanceGratis, type Promo, type Viaje } from '../lib/datos';
import { useDatos } from '../lib/sesion';

export function useAvance(pasajeroId?: string): AvanceGratis | undefined {
  return useDatos(() => avanceGratisDe(pasajeroId ?? ''), [pasajeroId]);
}

export function AvanceCarreras({ avance, compacto = false }: { avance?: AvanceGratis; compacto?: boolean }) {
  if (!avance || !avance.meta) return null;
  if (avance.tocaGratis) {
    return (
      <section className="tarjeta fidelidad fidelidad-lista">
        <Gift size={26} />
        <div><strong>¡Su próxima carrera es GRATIS!</strong><small>Completó {avance.meta} carreras. Pida a donde quiera.</small></div>
      </section>
    );
  }
  return (
    <section className={`tarjeta fidelidad ${compacto ? 'fidelidad-compacta' : ''}`}>
      <div className="fidelidad-cabeza">
        <Gift size={20} />
        <span><strong>{avance.hechas} de {avance.meta}</strong> carreras · {avance.porcentaje}%</span>
      </div>
      <div className="fidelidad-barra"><span style={{ width: `${avance.porcentaje}%` }} /></div>
      <small>{avance.faltan === 1 ? 'Le falta 1 carrera' : `Le faltan ${avance.faltan} carreras`} para su carrera <strong>GRATIS</strong>.</small>
    </section>
  );
}

// Cuánto de una carrera gratis paga BosconiaGo (Carlos) y cuánto el pasajero (si hay tope).
export function repartoGratis(v: Pick<Viaje, 'precio_final' | 'precio_ofrecido'>, promo?: Promo): { carlos: number; pasajero: number } {
  const precio = v.precio_final ?? v.precio_ofrecido ?? 0;
  const tope = promo?.tope_gratis ?? 0;
  const carlos = tope > 0 ? Math.min(precio, tope) : precio;
  return { carlos, pasajero: precio - carlos };
}

export function textoGratisConductor(v: Viaje, promo?: Promo): string {
  const { carlos, pasajero } = repartoGratis(v, promo);
  const precio = v.precio_final ?? v.precio_ofrecido;
  if (!precio) return 'Carrera GRATIS para el pasajero: BosconiaGo le paga a usted el precio acordado.';
  return pasajero > 0
    ? `Carrera GRATIS para el pasajero: BosconiaGo le paga ${pesos(carlos)} y el pasajero ${pesos(pasajero)}.`
    : `Carrera GRATIS para el pasajero: BosconiaGo le paga a usted ${pesos(carlos)}.`;
}
