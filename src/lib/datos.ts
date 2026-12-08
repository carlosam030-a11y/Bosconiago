// Capa de datos de BosconiaGo.
// HOY: todo se guarda en el mismo teléfono/navegador (localStorage), para armar y probar las pantallas sin Firebase.
// DESPUÉS: cuando Carlos cree su cuenta de Firebase, SOLO se reemplaza este archivo por Firestore + Firebase Auth.
// Las pantallas no cambian: siempre usan estas funciones. Los nombres de los campos ya son los de las futuras colecciones.

export type Rol = 'pasajero' | 'conductor' | 'admin';
export type TipoVehiculo = 'moto' | 'motocarro' | 'carro';
export type EstadoConductor = 'pendiente' | 'aprobado' | 'rechazado' | 'suspendido';

export interface Vehiculo {
  tipo: TipoVehiculo;
  placa: string;
  marca: string;
  modelo?: string; // año del vehículo
  color: string;
}

// Fotos del conductor. Hoy se guardan comprimidas en el teléfono; con Firebase irán a Storage y aquí quedará la dirección.
export interface FotosConductor {
  perfil: string; // foto de la cara del conductor (la ve el pasajero)
  cedula: string; // cédula por delante
  cedula_reverso?: string;
  licencia?: string; // licencia de conducción (opcional por ahora)
  soat?: string; // opcional por ahora
  tecnomecanica?: string; // revisión técnico-mecánica, opcional por ahora
  vehiculo: string; // foto del vehículo completo (la ve el pasajero)
  placa: string; // foto de la placa
}

// Perfil público + datos de verificación del conductor.
export interface PerfilConductor {
  cedula: string;
  direccion: string; // dónde vive
  descripcion: string; // "Soy trabajador, cristiano, padre de familia…" (lo ve el pasajero)
  fotos: FotosConductor;
  // Fechas de vencimiento (AAAA-MM-DD) de los documentos que tenga. Todo opcional por ahora (Carlos 2026-12-08):
  // se registra con o sin licencia/SOAT/tecnomecánica; después se decide cómo lo ve el pasajero.
  vencimientos?: { licencia?: string; soat?: string; tecnomecanica?: string };
}

// Colección futura: `usuarios`
export interface Usuario {
  id: string;
  nombre: string;
  telefono: string; // 10 dígitos, sin espacios
  rol: Rol;
  creado: number; // fecha en milisegundos
  // Solo conductores:
  vehiculo?: Vehiculo;
  perfil?: PerfilConductor;
  estado_conductor?: EstadoConductor;
  saldo?: number; // pesos, prepago
  en_linea?: boolean;
  motivo_estado?: string;
}

// Colección futura: `movimientos_saldo` (recargas que hace el administrador y comisiones que descuenta cada carrera)
export interface MovimientoSaldo {
  id: string;
  conductor_id: string;
  tipo: 'recarga' | 'comision' | 'ajuste';
  valor: number; // positivo suma, negativo resta
  saldo_despues: number;
  fecha: number;
  por: string; // nombre de quien lo hizo
  nota?: string;
}

// Tarifa con la que la app SUGIERE el precio. El pasajero puede ofrecer otro (regateo), pero nunca menos de la mínima.
export interface Tarifa {
  base: number; // pesos al arrancar
  por_km: number; // pesos por kilómetro
  minima: number; // la carrera más barata posible
}

// Documento futuro: `config/general`
export interface Config {
  comision_fija: number; // pesos que se descuentan al conductor por cada carrera
  tarifas: Record<TipoVehiculo, Tarifa>;
}

export const TARIFAS_INICIALES: Record<TipoVehiculo, Tarifa> = {
  moto: { base: 2000, por_km: 1000, minima: 3000 },
  motocarro: { base: 2500, por_km: 1200, minima: 4000 },
  carro: { base: 4000, por_km: 1800, minima: 6000 },
};

export interface Punto {
  lat: number;
  lng: number;
  nombre?: string; // nombre del lugar o dirección escogida ("Mercado público", "Calle 10 # 5-20")
  referencia: string; // "frente a la iglesia", "casa azul de la esquina"…
}

export type CategoriaLugar = 'mercado' | 'salud' | 'plaza' | 'transporte' | 'educacion' | 'iglesia' | 'gobierno' | 'comercio' | 'barrio' | 'otro';

// Colección futura: `lugares`. Sitios conocidos de Bosconia que carga el administrador para que la gente los busque escribiendo.
export interface Lugar {
  id: string;
  nombre: string;
  categoria: CategoriaLugar;
  lat: number;
  lng: number;
  direccion?: string;
  creado: number;
}

export type EstadoViaje = 'buscando' | 'aceptado' | 'en_curso' | 'terminado' | 'cancelado';

// Colección futura: `viajes`
export interface Viaje {
  id: string;
  pasajero_id: string;
  pasajero_nombre: string;
  pasajero_telefono: string;
  tipo_vehiculo: TipoVehiculo;
  origen: Punto;
  destino: Punto;
  distancia_km: number; // aproximada (línea recta × 1,3)
  precio_sugerido: number;
  precio_ofrecido: number;
  nota?: string; // comentario para el conductor ("llevo una maleta", "voy con un niño")
  pago: 'efectivo';
  estado: EstadoViaje;
  creado: number;
  cancelado_por?: 'pasajero' | 'conductor' | 'admin';
}

interface Base {
  usuarios: Usuario[];
  claves: Record<string, string>; // id de usuario -> huella del PIN (Firebase Auth lo reemplaza)
  movimientos: MovimientoSaldo[];
  config: Config;
  viajes: Viaje[];
  lugares: Lugar[];
}

const LLAVE = 'bosconiago:datos';
const LLAVE_SESION = 'bosconiago:sesion';

// Administrador de prueba (Carlos). Con Firebase se cambia por su cuenta real.
export const ADMIN_PRUEBA = { telefono: '3000000000', pin: '1234' };

function leerLocal(llave: string): string | null {
  try { return localStorage.getItem(llave); } catch { return null; }
}
function escribirLocal(llave: string, valor: string | null) {
  try {
    if (valor === null) localStorage.removeItem(llave);
    else localStorage.setItem(llave, valor);
  } catch { /* sin almacenamiento: se trabaja en memoria */ }
}

let memoria: Base | null = null;
const oyentes = new Set<() => void>();

async function huella(texto: string): Promise<string> {
  try {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bosconiago|' + texto));
    return Array.from(new Uint8Array(bytes)).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'x' + texto; // navegadores muy viejos sin crypto.subtle (solo pruebas)
  }
}

function nuevoId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

async function base(): Promise<Base> {
  if (memoria) return memoria;
  const crudo = leerLocal(LLAVE);
  if (crudo) {
    try { memoria = JSON.parse(crudo) as Base; } catch { memoria = null; }
  }
  if (!memoria) {
    const admin: Usuario = { id: 'admin', nombre: 'Carlos', telefono: ADMIN_PRUEBA.telefono, rol: 'admin', creado: Date.now() };
    memoria = {
      usuarios: [admin],
      claves: { admin: await huella(ADMIN_PRUEBA.pin) },
      movimientos: [],
      config: { comision_fija: 1000, tarifas: TARIFAS_INICIALES },
      viajes: [],
      lugares: [],
    };
    guardar();
  }
  // Datos guardados con una versión anterior de la app: se completan sin perder nada.
  memoria.viajes ??= [];
  memoria.lugares ??= [];
  memoria.config.tarifas = { ...TARIFAS_INICIALES, ...(memoria.config.tarifas ?? {}) };
  return memoria;
}

function guardar() {
  if (memoria) escribirLocal(LLAVE, JSON.stringify(memoria));
  oyentes.forEach((f) => f());
}

// Para que las pantallas se actualicen solas cuando cambian los datos (con Firebase será onSnapshot).
export function escuchar(f: () => void): () => void {
  oyentes.add(f);
  const otraPestana = (e: StorageEvent) => { if (e.key === LLAVE) { memoria = null; f(); } };
  window.addEventListener('storage', otraPestana);
  return () => { oyentes.delete(f); window.removeEventListener('storage', otraPestana); };
}

export function limpiarTelefono(t: string): string {
  return t.replace(/\D/g, '').slice(-10);
}

// ---------- Sesión ----------

export async function ingresar(telefono: string, pin: string): Promise<Usuario> {
  const b = await base();
  const tel = limpiarTelefono(telefono);
  const u = b.usuarios.find((x) => x.telefono === tel);
  if (!u || b.claves[u.id] !== (await huella(pin))) throw new Error('Número o clave incorrectos.');
  escribirLocal(LLAVE_SESION, u.id);
  return u;
}

export function salir() {
  escribirLocal(LLAVE_SESION, null);
}

export async function usuarioActual(): Promise<Usuario | null> {
  const id = leerLocal(LLAVE_SESION);
  if (!id) return null;
  const b = await base();
  return b.usuarios.find((x) => x.id === id) ?? null;
}

export interface DatosRegistro {
  nombre: string;
  telefono: string;
  pin: string;
  rol: 'pasajero' | 'conductor';
  vehiculo?: Vehiculo;
  perfil?: PerfilConductor;
}

export async function registrar(d: DatosRegistro): Promise<Usuario> {
  const b = await base();
  const tel = limpiarTelefono(d.telefono);
  if (tel.length !== 10) throw new Error('El celular debe tener 10 números.');
  if (!/^\d{4}$/.test(d.pin)) throw new Error('La clave debe ser de 4 números.');
  if (d.nombre.trim().length < 3) throw new Error('Escriba su nombre completo.');
  if (b.usuarios.some((x) => x.telefono === tel)) throw new Error('Ese celular ya está registrado. Inicie sesión.');
  const u: Usuario = { id: nuevoId(), nombre: d.nombre.trim(), telefono: tel, rol: d.rol, creado: Date.now() };
  if (d.rol === 'conductor') {
    if (!d.vehiculo || d.vehiculo.placa.trim().length < 5) throw new Error('Escriba la placa del vehículo.');
    const p = d.perfil;
    if (!p || p.cedula.replace(/\D/g, '').length < 6) throw new Error('Escriba su número de cédula.');
    if (p.direccion.trim().length < 5) throw new Error('Escriba la dirección donde vive.');
    const faltan = (['perfil', 'cedula', 'vehiculo', 'placa'] as const).filter((k) => !p.fotos[k]);
    if (faltan.length) throw new Error('Faltan fotos: ' + faltan.map((k) => NOMBRE_FOTO[k]).join(', ') + '.');
    u.vehiculo = {
      ...d.vehiculo, placa: d.vehiculo.placa.trim().toUpperCase(), marca: d.vehiculo.marca.trim(),
      modelo: d.vehiculo.modelo?.trim(), color: d.vehiculo.color.trim(),
    };
    u.perfil = { ...p, cedula: p.cedula.replace(/\D/g, ''), direccion: p.direccion.trim(), descripcion: p.descripcion.trim() };
    u.estado_conductor = 'pendiente';
    u.saldo = 0;
    u.en_linea = false;
  }
  b.usuarios.push(u);
  b.claves[u.id] = await huella(d.pin);
  escribirLocal(LLAVE_SESION, u.id);
  guardar();
  return u;
}

// ---------- Consultas ----------

export async function listarUsuarios(): Promise<Usuario[]> {
  const b = await base();
  return [...b.usuarios].sort((a, c) => c.creado - a.creado);
}

export async function leerConfig(): Promise<Config> {
  const c = (await base()).config;
  return { ...c, tarifas: { ...c.tarifas } };
}

export async function movimientosDe(conductorId: string): Promise<MovimientoSaldo[]> {
  const b = await base();
  return b.movimientos.filter((m) => m.conductor_id === conductorId).sort((a, c) => c.fecha - a.fecha);
}

// ---------- Acciones del administrador ----------

async function cambiarUsuario(id: string, cambio: Partial<Usuario>) {
  const b = await base();
  const u = b.usuarios.find((x) => x.id === id);
  if (!u) throw new Error('Usuario no encontrado.');
  Object.assign(u, cambio);
  guardar();
}

export async function cambiarEstadoConductor(id: string, estado: EstadoConductor, motivo?: string) {
  await cambiarUsuario(id, { estado_conductor: estado, motivo_estado: motivo, ...(estado !== 'aprobado' ? { en_linea: false } : {}) });
}

export async function recargarSaldo(conductorId: string, valor: number, por: string, nota?: string) {
  if (!Number.isFinite(valor) || valor === 0) throw new Error('Escriba un valor válido.');
  const b = await base();
  const u = b.usuarios.find((x) => x.id === conductorId);
  if (!u || u.rol !== 'conductor') throw new Error('Conductor no encontrado.');
  const saldo = (u.saldo ?? 0) + valor;
  if (saldo < 0) throw new Error('El saldo no puede quedar negativo.');
  u.saldo = saldo;
  if (saldo < b.config.comision_fija) u.en_linea = false;
  b.movimientos.push({
    id: nuevoId(), conductor_id: conductorId, tipo: valor > 0 ? 'recarga' : 'ajuste', valor,
    saldo_despues: saldo, fecha: Date.now(), por, nota,
  });
  guardar();
}

export async function guardarConfig(c: Config) {
  if (!Number.isFinite(c.comision_fija) || c.comision_fija < 0) throw new Error('Escriba una comisión válida.');
  for (const [tipo, t] of Object.entries(c.tarifas) as [TipoVehiculo, Tarifa][]) {
    if ([t.base, t.por_km, t.minima].some((v) => !Number.isFinite(v) || v < 0)) throw new Error(`Revise la tarifa de ${NOMBRE_VEHICULO[tipo]}.`);
  }
  const b = await base();
  b.config = { ...c };
  // Quien ya no alcanza a pagar una carrera queda desconectado.
  b.usuarios.forEach((u) => { if (u.rol === 'conductor' && (u.saldo ?? 0) < c.comision_fija) u.en_linea = false; });
  guardar();
}

// ---------- Acciones del conductor ----------

export async function cambiarEnLinea(id: string, enLinea: boolean) {
  const b = await base();
  const u = b.usuarios.find((x) => x.id === id);
  if (!u) throw new Error('Usuario no encontrado.');
  if (enLinea) {
    if (u.estado_conductor !== 'aprobado') throw new Error('Su cuenta aún no está aprobada.');
    if ((u.saldo ?? 0) < b.config.comision_fija) throw new Error('No tiene saldo suficiente. Recargue con el administrador.');
  }
  u.en_linea = enLinea;
  guardar();
}

// ---------- Viajes ----------

const ESTADOS_ACTIVOS: EstadoViaje[] = ['buscando', 'aceptado', 'en_curso'];

export interface DatosViaje {
  tipo_vehiculo: TipoVehiculo;
  origen: Punto;
  destino: Punto;
  distancia_km: number;
  precio_sugerido: number;
  precio_ofrecido: number;
  nota?: string;
}

export async function pedirViaje(pasajero: Usuario, d: DatosViaje): Promise<Viaje> {
  const b = await base();
  if (b.viajes.some((v) => v.pasajero_id === pasajero.id && ESTADOS_ACTIVOS.includes(v.estado))) {
    throw new Error('Ya tiene un viaje en curso.');
  }
  const minima = b.config.tarifas[d.tipo_vehiculo].minima;
  if (d.precio_ofrecido < minima) throw new Error(`El precio mínimo para ${NOMBRE_VEHICULO[d.tipo_vehiculo].toLowerCase()} es ${pesos(minima)}.`);
  const v: Viaje = {
    id: nuevoId(), pasajero_id: pasajero.id, pasajero_nombre: pasajero.nombre, pasajero_telefono: pasajero.telefono,
    ...d, pago: 'efectivo', estado: 'buscando', creado: Date.now(),
  };
  b.viajes.push(v);
  guardar();
  return v;
}

export async function viajeActivoDe(pasajeroId: string): Promise<Viaje | null> {
  const b = await base();
  return b.viajes.find((v) => v.pasajero_id === pasajeroId && ESTADOS_ACTIVOS.includes(v.estado)) ?? null;
}

export async function cambiarOferta(viajeId: string, precio: number) {
  const b = await base();
  const v = b.viajes.find((x) => x.id === viajeId);
  if (!v || v.estado !== 'buscando') throw new Error('Este viaje ya no se puede cambiar.');
  const minima = b.config.tarifas[v.tipo_vehiculo].minima;
  if (precio < minima) throw new Error(`El precio mínimo es ${pesos(minima)}.`);
  v.precio_ofrecido = precio;
  guardar();
}

export async function cancelarViaje(viajeId: string, por: 'pasajero' | 'conductor' | 'admin') {
  const b = await base();
  const v = b.viajes.find((x) => x.id === viajeId);
  if (!v || !ESTADOS_ACTIVOS.includes(v.estado)) return;
  v.estado = 'cancelado';
  v.cancelado_por = por;
  guardar();
}

// ---------- Lugares de Bosconia ----------

export async function listarLugares(): Promise<Lugar[]> {
  const b = await base();
  return [...b.lugares].sort((a, c) => a.nombre.localeCompare(c.nombre, 'es'));
}

export async function guardarLugar(l: Omit<Lugar, 'id' | 'creado'> & { id?: string }): Promise<void> {
  if (l.nombre.trim().length < 3) throw new Error('Escriba el nombre del lugar.');
  const b = await base();
  const existente = l.id ? b.lugares.find((x) => x.id === l.id) : undefined;
  if (existente) Object.assign(existente, { ...l, nombre: l.nombre.trim() });
  else b.lugares.push({ ...l, nombre: l.nombre.trim(), id: nuevoId(), creado: Date.now() });
  guardar();
}

export async function borrarLugar(id: string): Promise<void> {
  const b = await base();
  b.lugares = b.lugares.filter((x) => x.id !== id);
  guardar();
}

// Últimos destinos de cada pasajero (solo en su teléfono).
export function leerRecientes(usuarioId: string): Punto[] {
  try { return JSON.parse(leerLocal('bosconiago:recientes:' + usuarioId) ?? '[]') as Punto[]; } catch { return []; }
}
export function guardarReciente(usuarioId: string, p: Punto) {
  if (!p.nombre) return;
  const lista = [p, ...leerRecientes(usuarioId).filter((x) => x.nombre !== p.nombre)].slice(0, 5);
  escribirLocal('bosconiago:recientes:' + usuarioId, JSON.stringify(lista));
}

// ---------- Utilidades ----------

export const NOMBRE_FOTO: Record<keyof FotosConductor, string> = {
  perfil: 'foto suya', cedula: 'cédula (frente)', cedula_reverso: 'cédula (atrás)', licencia: 'licencia de conducción',
  soat: 'SOAT', tecnomecanica: 'tecnomecánica',
  vehiculo: 'foto del vehículo', placa: 'foto de la placa',
};

export function pesos(v: number): string {
  return '$' + Math.round(v).toLocaleString('es-CO');
}

export const NOMBRE_VEHICULO: Record<TipoVehiculo, string> = { moto: 'Moto', motocarro: 'Motocarro', carro: 'Carro' };
