// Capa de datos de BosconiaGo: tipos y funciones que usan las pantallas. Guardado en Firebase (proyecto bosconiago).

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
  // Para que el conductor sea confiable (Carlos 2026-12-08): dónde vive exactamente y a quién llamar.
  barrio?: string;
  referencia_casa?: string; // "casa blanca de rejas verdes, al lado de la tienda…"
  casa?: { lat: number; lng: number }; // punto de la casa (GPS al registrarse en su casa)
  contacto?: { nombre: string; parentesco: string; telefono: string }; // familiar o conocido
  verificacion?: VerificacionIA; // lo que revisó la inteligencia artificial (solo lo ve el administrador)
}

// Revisión automática de las fotos del conductor (Cloud Function verificarConductor + Gemini).
export interface VerificacionIA {
  fecha: number;
  error?: string;
  cedula_numero_leido?: string;
  cedula_nombre_leido?: string;
  coincide_cedula?: boolean; // número de la foto = número escrito
  coincide_nombre?: boolean;
  es_cedula_colombiana?: boolean;
  misma_persona?: 'si' | 'no' | 'no_se'; // la cara de la cédula vs. la foto de perfil
  placa_leida?: string;
  coincide_placa?: boolean;
  vehiculo_coincide?: boolean; // tipo y color de la foto vs. lo escrito
  foto_de_pantalla?: boolean; // alguna foto parece tomada a una pantalla o editada
  observaciones?: string;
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
  calificacion?: { suma: number; cantidad: number }; // estrellas recibidas (la suma la lleva la función calificaciones)
  bono_bienvenida?: number; // saldo de regalo que recibió al ser aprobado
}

export interface Calificacion { estrellas: number; comentario?: string; fecha: number }

// Promedio de estrellas (null si nadie lo ha calificado).
export function promedio(u?: Pick<Usuario, 'calificacion'> | null): { valor: number; cantidad: number } | null {
  const c = u?.calificacion;
  return c && c.cantidad > 0 ? { valor: Math.round((c.suma / c.cantidad) * 10) / 10, cantidad: c.cantidad } : null;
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
  comision_fija: number; // (antiguo) igual a comision_moto; se deja por compatibilidad
  comision_moto?: number; // pesos por carrera de MOTO (Carlos 2026-12-09: 200)
  comision_motocarro?: number; // pesos por carrera de MOTOCARRO (Carlos 2026-12-09: 300)
  comision_viaje?: number; // pesos por viaje en carro fuera de Bosconia (Carlos 2026-12-08: $1.000)
  tarifas: Record<TipoVehiculo, Tarifa>;
  // Cuenta donde los conductores consignan las recargas (Nequi de la esposa de Carlos).
  nequi?: { numero: string; titular: string; qr?: string };
  // Recarga automática con lectura del comprobante (Cloud Function revisarRecarga + Gemini).
  recarga_auto?: { activa: boolean; max_por_recarga: number; max_por_dia: number };
  modelo_ia?: string; // modelo de Gemini que lee los comprobantes (por defecto gemini-3.8-flash)
  promo?: Promo;
  radio_moto_km?: number; // hasta dónde llegan moto y motocarro; más lejos solo carro (por defecto 30)
}

// Promociones de lanzamiento (Carlos 2026-12-08).
export interface Promo {
  bono_conductor: number; // saldo de regalo al aprobar un conductor de moto/motocarro ($1.500 = 5 carreras de $300)
  bono_carro?: number; // regalo al aprobar un conductor de CARRO ($3.000 = 3 viajes de $1.000)
  cupo_bono: number; // solo para los primeros N conductores (50)
  bonos_dados: number; // cuántos se han regalado ya
  carreras_para_gratis: number; // cada 50 carreras pagadas, la siguiente (51) es gratis (0 = apagado)
  tope_gratis: number; // valor máximo que cubre la carrera gratis (0 = sin tope)
}
export const PROMO_INICIAL: Promo = { bono_conductor: 1500, bono_carro: 3000, cupo_bono: 50, bonos_dados: 0, carreras_para_gratis: 50, tope_gratis: 0 };

// Moto y motocarro: carreras dentro de Bosconia (y pueblos cercanos). Carro: viajes fuera de Bosconia.
export const SERVICIO: Record<TipoVehiculo, 'ciudad' | 'viaje'> = { moto: 'ciudad', motocarro: 'ciudad', carro: 'viaje' };

export function comisionDe(c: Config, tipo?: TipoVehiculo): number {
  if (tipo === 'carro') return c.comision_viaje ?? 1000;
  if (tipo === 'motocarro') return c.comision_motocarro ?? 300;
  return c.comision_moto ?? 200;
}

export const RECARGA_AUTO_INICIAL = { activa: true, max_por_recarga: 50000, max_por_dia: 100000 };

export type EstadoRecarga = 'revisando' | 'aprobada' | 'manual' | 'rechazada' | 'falsa';

// Lo que la IA leyó del comprobante.
export interface LecturaComprobante {
  es_comprobante_nequi?: boolean;
  exitoso?: boolean;
  valor?: number;
  fecha?: string; // AAAA-MM-DD
  hora?: string; // HH:MM
  referencia?: string;
  destino_nombre?: string;
  destino_numero?: string;
  parece_editado?: boolean;
  observaciones?: string;
}

// Colección `recargas`: cada comprobante que sube un conductor. Es la trazabilidad que revisa el administrador.
export interface Recarga {
  id: string;
  conductor_id: string;
  conductor_nombre: string;
  conductor_telefono: string;
  placa?: string;
  valor_declarado: number;
  comprobante: string; // foto (data URL)
  estado: EstadoRecarga;
  motivo?: string;
  lectura?: LecturaComprobante;
  valor_acreditado?: number;
  aprobada_por?: string; // 'automatico' o nombre del administrador
  verificada?: boolean; // el administrador confirmó que la plata sí llegó al Nequi
  verificada_por?: string;
  creado: number;
}

export const TARIFAS_INICIALES: Record<TipoVehiculo, Tarifa> = {
  moto: { base: 3000, por_km: 1000, minima: 3000 },
  motocarro: { base: 4000, por_km: 1200, minima: 4000 },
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

export type MetodoPago = 'efectivo' | 'nequi' | 'daviplata' | 'transferencia';
export const NOMBRE_PAGO: Record<MetodoPago, string> = {
  efectivo: 'Efectivo', nequi: 'Nequi', daviplata: 'Daviplata', transferencia: 'Otra transferencia',
};

export type EstadoViaje = 'buscando' | 'aceptado' | 'en_curso' | 'terminado' | 'cancelado';

// Colección futura: `viajes`
export interface Viaje {
  id: string;
  pasajero_id: string;
  pasajero_nombre: string;
  pasajero_telefono?: string; // solo cuando ya hay conductor asignado
  tipo_vehiculo: TipoVehiculo;
  origen: Punto;
  destino: Punto;
  distancia_km: number; // aproximada (línea recta × 1,3)
  precio_sugerido: number;
  precio_ofrecido: number;
  nota?: string; // comentario para el conductor ("llevo una maleta", "voy con un niño")
  pasajeros?: number;
  salida?: string;
  pago: MetodoPago; // cómo le paga el pasajero al conductor (lo ve el conductor antes de aceptar)
  estado: EstadoViaje;
  creado: number;
  cancelado_por?: 'pasajero' | 'conductor' | 'admin';
  // Cuando el pasajero escoge una oferta:
  conductor_id?: string;
  conductor?: { nombre: string; telefono: string; tipo: TipoVehiculo; placa: string; marca: string; color: string };
  precio_final?: number;
  aceptado?: number;
  llego?: number; // el conductor llegó al punto de recogida
  iniciado?: number; // empezó el viaje (aquí se descuenta la comisión)
  comision?: number;
  terminado?: number;
  calificacion_conductor?: Calificacion; // la que el pasajero le da al conductor
  calificacion_pasajero?: Calificacion; // la que el conductor le da al pasajero
  servicio?: Servicio; // sin campo = viaje de personas
  domicilio?: Domicilio;
  gratis?: boolean; // carrera gratis por fidelidad: el pasajero no paga; Carlos le paga al conductor
  gratis_pagada?: { por: string; fecha: number }; // Carlos ya le pagó al conductor
}

// Subcolección `viajes/{id}/ofertas/{conductorId}`: lo que responde cada conductor (acepta el precio o propone otro).
export interface Oferta {
  id: string; // = conductor_id
  conductor_id: string;
  nombre: string;
  telefono: string;
  tipo: TipoVehiculo;
  placa: string;
  marca: string;
  color: string;
  precio: number;
  distancia_m?: number; // qué tan lejos está el conductor del punto de recogida
  creado: number;
}

// Colección `ubicaciones/{conductorId}`: dónde va cada conductor conectado (aparte del perfil para que sea liviana).
export interface UbicacionConductor {
  id: string;
  lat: number;
  lng: number;
  tipo: TipoVehiculo;
  en_linea: boolean;
  t: number; // última vez que se movió (ms)
}

// Una oferta vale 3 minutos; si el pasajero no la escoge, el conductor la puede volver a mandar.
export const VIGENCIA_OFERTA_MS = 3 * 60 * 1000;

// =====================================================================================================
// Implementación con Firebase (proyecto "bosconiago"): Authentication (correo/contraseña) + Firestore.
// Ingreso con celular + clave de 4 números: por dentro el correo es <celular>@bosconiago.app y la
// contraseña "bgo-<clave>" (Firebase exige mínimo 6 caracteres).
//
// Colecciones:
//   usuarios/{uid}          perfil público (nombre, teléfono, rol, vehículo, estado, saldo, en_linea, perfil.descripcion,
//                           perfil.fotos.perfil y .vehiculo). Lo pueden leer los usuarios con sesión.
//   usuarios_privado/{uid}  cédula, dirección, fotos de documentos y vencimientos. Solo el dueño y el administrador.
//   admins/{uid}            existe = es administrador (se crea a mano en la consola).
//   movimientos_saldo, config/general, lugares, viajes.
// =====================================================================================================
import { initializeApp } from 'firebase/app';
import { alcanzaMoto, RADIO_DESTINOS_KM } from './geo';
import {
  createUserWithEmailAndPassword, EmailAuthProvider, getAuth, onAuthStateChanged, reauthenticateWithCredential, updatePassword, signInWithEmailAndPassword, signOut, type User,
} from 'firebase/auth';
import {
  addDoc, collection, deleteDoc, deleteField, doc, getDoc, getDocs, initializeFirestore, onSnapshot, persistentLocalCache,
  persistentMultipleTabManager, query, runTransaction, serverTimestamp, setDoc, updateDoc, where, type Unsubscribe,
} from 'firebase/firestore';

const app = initializeApp({
  apiKey: 'AIzaSyCQ6av_YtC6QAyn7j1a3Tg1gZzWmwezJSY',
  authDomain: 'bosconiago.firebaseapp.com',
  projectId: 'bosconiago',
  storageBucket: 'bosconiago.firebasestorage.app',
  messagingSenderId: '107425910580',
  appId: '1:107425910580:web:ceed8004bb19a8153d9f61',
});
const auth = getAuth(app);
// Caché en el teléfono: la app abre rápido y aguanta ratos sin señal.
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

const correo = (tel: string) => `${limpiarTelefono(tel)}@bosconiago.app`;
// Clave de 4 números para todos; el administrador puede tener una clave LARGA (se usa tal cual).
const clave = (pin: string) => (/^\d{4}$/.test(pin) ? `bgo-${pin}` : pin);

// ---------- Datos en vivo (se actualizan solos) ----------

interface Vivo {
  user: User | null | undefined; // undefined = todavía no se sabe
  usuario: Usuario | null | undefined;
  esAdmin: boolean;
  config: Config;
  lugares: Lugar[];
  usuarios: Usuario[]; // solo administrador
  viajeActivo: Viaje | null;
  viajeConductor: Viaje | null; // viaje que está haciendo el conductor
}
const CONFIG_INICIAL: Config = { comision_fija: 200, comision_moto: 200, comision_motocarro: 300, comision_viaje: 1000, tarifas: TARIFAS_INICIALES, recarga_auto: RECARGA_AUTO_INICIAL, promo: PROMO_INICIAL };
const vivo: Vivo = { user: undefined, usuario: undefined, esAdmin: false, config: CONFIG_INICIAL, lugares: [], usuarios: [], viajeActivo: null, viajeConductor: null };
const oyentes = new Set<() => void>();
let quitarEscuchas: Unsubscribe[] = [];
let listo: Promise<void>;
let marcarListo: () => void = () => undefined;
const nuevoListo = () => { listo = new Promise((ok) => { marcarListo = ok; }); };
nuevoListo();

function avisar() { oyentes.forEach((f) => f()); }

export function escuchar(f: () => void): () => void {
  oyentes.add(f);
  return () => { oyentes.delete(f); };
}

function conId<T>(d: { id: string; data: () => unknown }): T {
  return { ...(d.data() as object), id: d.id } as T;
}

onAuthStateChanged(auth, async (user) => {
  quitarEscuchas.forEach((q) => q());
  quitarEscuchas = [];
  vivo.user = user;
  vivo.usuario = user ? undefined : null;
  vivo.esAdmin = false;
  vivo.usuarios = [];
  vivo.viajeActivo = null;
  vivo.viajeConductor = null;
  if (!user) { marcarListo(); avisar(); return; }
  nuevoListo();
  try { vivo.esAdmin = (await getDoc(doc(db, 'admins', user.uid))).exists(); } catch { vivo.esAdmin = false; }

  // El celular va aparte (colección `telefonos`): solo lo ven el dueño y el administrador (Carlos 2026-12-08, seguridad).
  let miTelefono = '';
  quitarEscuchas.push(onSnapshot(doc(db, 'telefonos', user.uid), (s) => {
    miTelefono = String(s.data()?.telefono ?? '');
    if (vivo.usuario && miTelefono) { vivo.usuario = { ...vivo.usuario, telefono: miTelefono }; avisar(); }
  }, () => undefined));
  quitarEscuchas.push(onSnapshot(doc(db, 'usuarios', user.uid), (s) => {
    vivo.usuario = s.exists() ? conId<Usuario>(s) : null;
    if (vivo.usuario) {
      const publico = vivo.usuario.telefono;
      vivo.usuario.telefono = miTelefono || publico || user.email?.split('@')[0] || '';
      // Cuentas viejas: el celular estaba en el perfil público. Se pasa a `telefonos` y se borra de ahí.
      if (publico) void moverTelefono(user.uid, publico);
    }
    if (vivo.usuario && vivo.esAdmin) vivo.usuario.rol = 'admin';
    marcarListo();
    avisar();
  }, () => { vivo.usuario = null; marcarListo(); avisar(); }));
  quitarEscuchas.push(onSnapshot(doc(db, 'config', 'general'), (s) => {
    const c = (s.data() ?? {}) as Partial<Config>;
    vivo.config = { ...CONFIG_INICIAL, ...c, tarifas: { ...TARIFAS_INICIALES, ...(c.tarifas ?? {}) }, recarga_auto: { ...RECARGA_AUTO_INICIAL, ...(c.recarga_auto ?? {}) }, promo: { ...PROMO_INICIAL, ...(c.promo ?? {}) } };
    avisar();
  }, () => undefined));
  quitarEscuchas.push(onSnapshot(collection(db, 'lugares'), (s) => {
    vivo.lugares = s.docs.map((d) => conId<Lugar>(d));
    avisar();
  }, () => undefined));
  quitarEscuchas.push(onSnapshot(query(collection(db, 'viajes'), where('pasajero_id', '==', user.uid), where('estado', 'in', ESTADOS_ACTIVOS)), (s) => {
    vivo.viajeActivo = s.docs.length ? conId<Viaje>(s.docs[0]) : null;
    avisar();
  }, () => undefined));
  quitarEscuchas.push(onSnapshot(query(collection(db, 'viajes'), where('conductor_id', '==', user.uid), where('estado', 'in', ['aceptado', 'en_curso'])), (s) => {
    vivo.viajeConductor = s.docs.length ? conId<Viaje>(s.docs[0]) : null;
    avisar();
  }, () => undefined));
  if (vivo.esAdmin) {
    let telefonos = new Map<string, string>();
    let crudos: Usuario[] = [];
    const juntar = () => { vivo.usuarios = crudos.map((u) => ({ ...u, telefono: telefonos.get(u.id) || u.telefono || '' })); avisar(); };
    quitarEscuchas.push(onSnapshot(collection(db, 'telefonos'), (s) => {
      telefonos = new Map(s.docs.map((d) => [d.id, String(d.data().telefono ?? '')]));
      juntar();
    }, () => undefined));
    quitarEscuchas.push(onSnapshot(collection(db, 'usuarios'), (s) => {
      crudos = s.docs.map((d) => conId<Usuario>(d));
      // El administrador también pasa los celulares viejos que estén en el perfil público.
      crudos.filter((u) => u.telefono).forEach((u) => void moverTelefono(u.id, u.telefono));
      juntar();
    }, () => undefined));
  }
});

// El perfil público se guarda SIN el celular (va en `telefonos`).
function sinTelefono<T extends { telefono?: string }>(u: T): Omit<T, 'telefono'> {
  const { telefono: _t, ...resto } = u;
  return resto;
}

// Administrador: cambiar a una clave larga (mínimo 10 caracteres, con letras y números).
export async function cambiarClaveLarga(actual: string, nueva: string) {
  const u = auth.currentUser;
  if (!u?.email) throw new Error('Inicie sesión de nuevo.');
  if (nueva.length < 10 || !/[a-zA-Z]/.test(nueva) || !/\d/.test(nueva)) throw new Error('La clave nueva debe tener mínimo 10 caracteres, con letras y números.');
  try {
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, clave(actual)));
    await updatePassword(u, nueva);
  } catch (e) { throw mensajeError(e); }
}

// Borrar la cuenta (Google Play lo exige). Se deja la solicitud; la Cloud Function `borrarCuenta` borra todo y la sesión.
export async function pedirBorrarCuenta() {
  const u = vivo.usuario;
  if (!u) throw new Error('Inicie sesión primero.');
  if (vivo.viajeActivo || vivo.viajeConductor) throw new Error('Termine o cancele primero el viaje que tiene.');
  try {
    await setDoc(doc(db, 'solicitudes_borrado', u.id), { uid: u.id, nombre: u.nombre, rol: u.rol, fecha: Date.now(), estado: 'pendiente' });
    if (u.rol === 'conductor') await cambiarEnLinea(u.id, false).catch(() => undefined);
  } catch (e) { throw mensajeError(e); }
}

async function moverTelefono(uid: string, telefono: string) {
  try {
    await setDoc(doc(db, 'telefonos', uid), { telefono: limpiarTelefono(telefono) }, { merge: true });
    await updateDoc(doc(db, 'usuarios', uid), { telefono: deleteField() });
  } catch { /* se intenta otra vez la próxima vez */ }
}

// ---------- Sesión ----------

function mensajeError(e: unknown): Error {
  const codigo = (e as { code?: string }).code ?? '';
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'].includes(codigo)) return new Error('Número o clave incorrectos.');
  if (codigo === 'auth/email-already-in-use') return new Error('Ese celular ya está registrado. Inicie sesión.');
  if (codigo === 'auth/too-many-requests') return new Error('Demasiados intentos. Espere unos minutos e intente de nuevo.');
  if (codigo === 'auth/network-request-failed' || codigo === 'unavailable') return new Error('Sin conexión. Revise la señal e intente de nuevo.');
  if (codigo === 'permission-denied') return new Error('No tiene permiso para hacer esto.');
  return e instanceof Error ? e : new Error('Ocurrió un error. Intente de nuevo.');
}

export async function ingresar(telefono: string, pin: string): Promise<void> {
  if (limpiarTelefono(telefono).length !== 10) throw new Error('El celular debe tener 10 números.');
  try { await signInWithEmailAndPassword(auth, correo(telefono), clave(pin)); } catch (e) { throw mensajeError(e); }
}

export function salir() {
  void signOut(auth);
}

export async function usuarioActual(): Promise<Usuario | null> {
  await listo;
  return vivo.usuario ?? null;
}

export function limpiarTelefono(t: string): string {
  return t.replace(/\D/g, '').slice(-10);
}

export interface DatosRegistro {
  autorizacion?: string; // versión de la política de datos que aceptó (Ley 1581)
  nombre: string;
  telefono: string;
  pin: string;
  rol: 'pasajero' | 'conductor';
  vehiculo?: Vehiculo;
  perfil?: PerfilConductor;
}

export async function registrar(d: DatosRegistro): Promise<void> {
  const tel = limpiarTelefono(d.telefono);
  if (tel.length !== 10) throw new Error('El celular debe tener 10 números.');
  if (!/^\d{4}$/.test(d.pin)) throw new Error('La clave debe ser de 4 números.');
  if (d.nombre.trim().length < 3) throw new Error('Escriba su nombre completo.');
  if (!d.autorizacion) throw new Error('Debe autorizar el tratamiento de sus datos personales.');
  const u: Omit<Usuario, 'id'> & { autorizacion_datos?: { version: string; fecha: number } } = {
    nombre: d.nombre.trim(), telefono: tel, rol: d.rol, creado: Date.now(),
    autorizacion_datos: { version: d.autorizacion, fecha: Date.now() },
  };
  let privado: Record<string, unknown> | null = null;
  if (d.rol === 'conductor') {
    if (!d.vehiculo || d.vehiculo.placa.trim().length < 5) throw new Error('Escriba la placa del vehículo.');
    const p = d.perfil;
    if (!p || p.cedula.replace(/\D/g, '').length < 6) throw new Error('Escriba su número de cédula.');
    if (p.direccion.trim().length < 5) throw new Error('Escriba la dirección donde vive.');
    if (!p.fotos?.cedula || !p.fotos?.cedula_reverso) throw new Error('Faltan las fotos de la cédula por delante y por detrás.');
    if (!p.barrio?.trim()) throw new Error('Escriba el barrio donde vive.');
    const ct = p.contacto;
    if (!ct || ct.nombre.trim().length < 3 || limpiarTelefono(ct.telefono).length !== 10) throw new Error('Escriba el nombre y el celular de un familiar o conocido.');
    if (limpiarTelefono(ct.telefono) === tel) throw new Error('El celular del familiar debe ser distinto al suyo.');
    const faltan = (['perfil', 'cedula', 'vehiculo', 'placa'] as const).filter((k) => !p.fotos[k]);
    if (faltan.length) throw new Error('Faltan fotos: ' + faltan.map((k) => NOMBRE_FOTO[k]).join(', ') + '.');
    u.vehiculo = {
      tipo: d.vehiculo.tipo, placa: d.vehiculo.placa.trim().toUpperCase(), marca: d.vehiculo.marca.trim(),
      modelo: d.vehiculo.modelo?.trim() ?? '', color: d.vehiculo.color.trim(),
    };
    // Lo público (lo ve el pasajero) va en usuarios; los documentos en usuarios_privado.
    u.perfil = { cedula: '', direccion: '', descripcion: p.descripcion.trim(), fotos: { perfil: p.fotos.perfil, vehiculo: p.fotos.vehiculo, cedula: '', placa: '' } };
    u.estado_conductor = 'pendiente';
    u.saldo = 0;
    u.en_linea = false;
    privado = {
      cedula: p.cedula.replace(/\D/g, ''), direccion: p.direccion.trim(), vencimientos: p.vencimientos ?? {},
      barrio: p.barrio?.trim(), referencia_casa: p.referencia_casa?.trim(), casa: p.casa,
      contacto: { nombre: ct.nombre.trim(), parentesco: ct.parentesco.trim(), telefono: limpiarTelefono(ct.telefono) },
      fotos: Object.fromEntries((['cedula', 'cedula_reverso', 'placa', 'licencia', 'soat', 'tecnomecanica'] as const).filter((k) => p.fotos[k]).map((k) => [k, p.fotos[k]])),
    };
  }
  let creado: User | null = null;
  try {
    const { user } = await createUserWithEmailAndPassword(auth, correo(tel), clave(d.pin));
    creado = user;
    await setDoc(doc(db, 'telefonos', user.uid), { telefono: tel });
    if (privado && u.vehiculo) {
      // Una cédula y una placa solo se registran una vez (si ya existen, Firebase no deja crearlas de nuevo).
      const cedula = String(privado.cedula);
      const placa = u.vehiculo.placa.replace(/[^A-Z0-9]/g, '');
      try { await setDoc(doc(db, 'registros_unicos', 'cedula_' + cedula), { uid: user.uid, fecha: Date.now() }); } catch { throw new Error('Esa cédula ya está registrada con otro celular. Hable con el administrador.'); }
      try { await setDoc(doc(db, 'registros_unicos', 'placa_' + placa), { uid: user.uid, fecha: Date.now() }); } catch {
        await deleteDoc(doc(db, 'registros_unicos', 'cedula_' + cedula)).catch(() => undefined);
        throw new Error('Esa placa ya está registrada por otro conductor. Hable con el administrador.');
      }
      await setDoc(doc(db, 'usuarios', user.uid), limpiar(sinTelefono(u)));
      await setDoc(doc(db, 'usuarios_privado', user.uid), limpiar(privado)); // al crearse, la IA revisa las fotos
    } else {
      await setDoc(doc(db, 'usuarios', user.uid), limpiar(sinTelefono(u)));
    }
  } catch (e) {
    // Si algo falló después de crear la cuenta, se borra para que pueda intentar de nuevo con el mismo celular.
    if (creado && !(await getDoc(doc(db, 'usuarios', creado.uid)).then((x) => x.exists()).catch(() => false))) await creado.delete().catch(() => undefined);
    throw mensajeError(e);
  }
}

// El conductor completa o corrige su perfil y sus documentos (Carlos 2026-12-08: quien no subió algo al registrarse puede volver).
// No puede cambiar su cédula, placa ni tipo de vehículo (esos datos fijan su cuenta): eso lo corrige el administrador.
export interface CambiosPerfil {
  descripcion?: string;
  direccion?: string; barrio?: string; referencia_casa?: string; casa?: { lat: number; lng: number };
  contacto?: { nombre: string; parentesco: string; telefono: string };
  fotos?: Partial<FotosConductor>;
  vencimientos?: { licencia?: string; soat?: string; tecnomecanica?: string };
}
export async function guardarMiPerfil(uid: string, c: CambiosPerfil, telefonoPropio: string): Promise<void> {
  if (c.direccion !== undefined && c.direccion.trim().length < 5) throw new Error('Escriba la dirección donde vive.');
  if (c.barrio !== undefined && !c.barrio.trim()) throw new Error('Escriba el barrio donde vive.');
  if (c.descripcion !== undefined && c.descripcion.trim().length < 15) throw new Error('Escriba unas palabras sobre usted (mínimo una frase).');
  if (c.contacto) {
    const t = limpiarTelefono(c.contacto.telefono);
    if (c.contacto.nombre.trim().length < 3 || t.length !== 10) throw new Error('Escriba el nombre y el celular (10 números) de un familiar o conocido.');
    if (t === limpiarTelefono(telefonoPropio)) throw new Error('El celular del familiar debe ser distinto al suyo.');
    c = { ...c, contacto: { nombre: c.contacto.nombre.trim(), parentesco: c.contacto.parentesco.trim(), telefono: t } };
  }
  const f = c.fotos ?? {};
  // Lo que ve el pasajero (descripción, foto suya y del vehículo) va en usuarios; lo demás en usuarios_privado.
  const publico: Record<string, unknown> = {};
  if (c.descripcion !== undefined) publico['perfil.descripcion'] = c.descripcion.trim();
  if (f.perfil) publico['perfil.fotos.perfil'] = f.perfil;
  if (f.vehiculo) publico['perfil.fotos.vehiculo'] = f.vehiculo;
  const privado: Record<string, unknown> = {};
  for (const k of ['direccion', 'barrio', 'referencia_casa'] as const) if (c[k] !== undefined) privado[k] = c[k]!.trim();
  if (c.casa) privado.casa = c.casa;
  if (c.contacto) privado.contacto = c.contacto;
  for (const k of ['cedula', 'cedula_reverso', 'placa', 'licencia', 'soat', 'tecnomecanica'] as const) if (f[k]) privado['fotos.' + k] = f[k];
  for (const k of ['licencia', 'soat', 'tecnomecanica'] as const) if (c.vencimientos?.[k]) privado['vencimientos.' + k] = c.vencimientos[k];
  const cambioDocs = Object.keys(privado).some((k) => k.startsWith('fotos.')) || !!f.perfil || !!f.vehiculo;
  if (cambioDocs) privado.pedir_revision = true; // la revisión automática vuelve a mirar las fotos nuevas
  try {
    if (Object.keys(publico).length) await updateDoc(doc(db, 'usuarios', uid), publico);
    if (Object.keys(privado).length) await updateDoc(doc(db, 'usuarios_privado', uid), privado);
  } catch (e) { throw mensajeError(e); }
}

// Firestore no acepta campos "undefined".
function limpiar<T extends object>(o: T): T {
  return JSON.parse(JSON.stringify(o)) as T;
}

// Documentos del conductor (solo administrador o el mismo conductor): se juntan con su perfil público.
export async function conDocumentos(u: Usuario): Promise<Usuario> {
  const s = await getDoc(doc(db, 'usuarios_privado', u.id));
  if (!s.exists()) return u;
  const p = s.data() as Omit<PerfilConductor, 'descripcion' | 'fotos'> & { fotos?: Partial<FotosConductor> };
  return {
    ...u,
    perfil: {
      ...p,
      descripcion: u.perfil?.descripcion ?? '', cedula: p.cedula, direccion: p.direccion, vencimientos: p.vencimientos,
      fotos: { ...(u.perfil?.fotos ?? {}), ...(p.fotos ?? {}) } as FotosConductor,
    },
  };
}

// El administrador pide que la IA vuelva a revisar las fotos de un conductor.
export async function pedirRevisionIA(conductorId: string) {
  try { await updateDoc(doc(db, 'usuarios_privado', conductorId), { pedir_revision: true }); } catch (e) { throw mensajeError(e); }
}

// ---------- Consultas ----------

export async function listarUsuarios(): Promise<Usuario[]> {
  await listo;
  return [...vivo.usuarios].sort((a, c) => c.creado - a.creado);
}

export async function leerConfig(): Promise<Config> {
  return { ...vivo.config, tarifas: { ...vivo.config.tarifas } };
}

export async function movimientosDe(conductorId: string): Promise<MovimientoSaldo[]> {
  if (!conductorId) return [];
  try {
    const s = await getDocs(query(collection(db, 'movimientos_saldo'), where('conductor_id', '==', conductorId)));
    return s.docs.map((d) => conId<MovimientoSaldo>(d)).sort((a, c) => c.fecha - a.fecha);
  } catch { return []; }
}

// ---------- Acciones del administrador ----------

export async function cambiarEstadoConductor(id: string, estado: EstadoConductor, motivo?: string, por = 'Administrador') {
  try {
    if (estado !== 'aprobado') {
      await updateDoc(doc(db, 'usuarios', id), limpiar({ estado_conductor: estado, motivo_estado: motivo ?? '', en_linea: false }));
      return;
    }
    // Al aprobar por primera vez: regalo de bienvenida para los primeros conductores (si quedan cupos).
    await runTransaction(db, async (t) => {
      const refU = doc(db, 'usuarios', id);
      const refC = doc(db, 'config', 'general');
      const [su, sc] = [await t.get(refU), await t.get(refC)];
      if (!su.exists()) throw new Error('Conductor no encontrado.');
      const promo: Promo = { ...PROMO_INICIAL, ...((sc.data()?.promo ?? {}) as Partial<Promo>) };
      const cambios: Record<string, unknown> = { estado_conductor: 'aprobado', motivo_estado: '' };
      const bono = su.data().vehiculo?.tipo === 'carro' ? (promo.bono_carro ?? 3000) : promo.bono_conductor;
      const darBono = su.data().bono_bienvenida == null && bono > 0 && promo.bonos_dados < promo.cupo_bono;
      if (darBono) {
        const saldo = (Number(su.data().saldo) || 0) + bono;
        cambios.saldo = saldo;
        cambios.bono_bienvenida = bono;
        t.set(doc(collection(db, 'movimientos_saldo')), {
          conductor_id: id, tipo: 'ajuste', valor: bono, saldo_despues: saldo, fecha: Date.now(), por,
          nota: `Regalo de bienvenida (conductor ${promo.bonos_dados + 1} de ${promo.cupo_bono})`,
        });
        t.set(refC, { promo: { ...promo, bonos_dados: promo.bonos_dados + 1 } }, { merge: true });
      }
      t.update(refU, cambios);
    });
  } catch (e) { throw mensajeError(e); }
}

export async function recargarSaldo(conductorId: string, valor: number, por: string, nota?: string) {
  if (!Number.isFinite(valor) || valor === 0) throw new Error('Escriba un valor válido.');
  try {
    await runTransaction(db, async (t) => {
      const ref = doc(db, 'usuarios', conductorId);
      const s = await t.get(ref);
      if (!s.exists() || s.data().rol !== 'conductor') throw new Error('Conductor no encontrado.');
      const saldo = (Number(s.data().saldo) || 0) + valor;
      if (saldo < 0) throw new Error('El saldo no puede quedar negativo.');
      const tipo = s.data().vehiculo?.tipo as TipoVehiculo | undefined;
      t.update(ref, { saldo, ...(saldo < comisionDe(vivo.config, tipo) ? { en_linea: false } : {}) });
      t.set(doc(collection(db, 'movimientos_saldo')), limpiar({
        conductor_id: conductorId, tipo: valor > 0 ? 'recarga' : 'ajuste', valor, saldo_despues: saldo, fecha: Date.now(), por, nota,
      }));
    });
  } catch (e) { throw mensajeError(e); }
}

export async function guardarConfig(c: Config) {
  for (const v of [c.comision_moto ?? 200, c.comision_motocarro ?? 300]) if (!Number.isFinite(v) || v < 0) throw new Error('Escriba una comisión válida.');
  c = { ...c, comision_fija: c.comision_moto ?? 200 };
  if (!Number.isFinite(c.comision_viaje ?? 0) || (c.comision_viaje ?? 0) < 0) throw new Error('Escriba una comisión de viajes válida.');
  for (const [tipo, t] of Object.entries(c.tarifas) as [TipoVehiculo, Tarifa][]) {
    if ([t.base, t.por_km, t.minima].some((v) => !Number.isFinite(v) || v < 0)) throw new Error(`Revise la tarifa de ${NOMBRE_VEHICULO[tipo]}.`);
  }
  try { await setDoc(doc(db, 'config', 'general'), { ...limpiar(c), actualizado: serverTimestamp() }); } catch (e) { throw mensajeError(e); }
}

// ---------- Acciones del conductor ----------

export async function cambiarEnLinea(id: string, enLinea: boolean) {
  const u = vivo.usuario;
  if (enLinea) {
    if (u?.estado_conductor !== 'aprobado') throw new Error('Su cuenta aún no está aprobada.');
    if ((u.saldo ?? 0) < comisionDe(vivo.config, u.vehiculo?.tipo)) throw new Error('No tiene saldo suficiente. Recargue para conectarse.');
  }
  try {
    await updateDoc(doc(db, 'usuarios', id), { en_linea: enLinea });
    if (!enLinea) await setDoc(doc(db, 'ubicaciones', id), { en_linea: false }, { merge: true }).catch(() => undefined);
  } catch (e) { throw mensajeError(e); }
}

// El conductor conectado va dejando su posición para que los pasajeros lo vean en el mapa.
export async function guardarUbicacion(conductor: Usuario, p: { lat: number; lng: number }, enLinea: boolean) {
  if (!conductor.vehiculo) return;
  await setDoc(doc(db, 'ubicaciones', conductor.id), {
    lat: Math.round(p.lat * 1e6) / 1e6, lng: Math.round(p.lng * 1e6) / 1e6, tipo: conductor.vehiculo.tipo, en_linea: enLinea, t: Date.now(),
  });
}

// Conductores conectados (para pintarlos en el mapa del pasajero). Solo los que se movieron en los últimos 5 minutos.
export function escucharConductores(f: (l: UbicacionConductor[]) => void): () => void {
  return onSnapshot(query(collection(db, 'ubicaciones'), where('en_linea', '==', true)),
    (s) => f(s.docs.map((d) => conId<UbicacionConductor>(d)).filter((u) => Date.now() - u.t < 5 * 60 * 1000)), () => f([]));
}

export function escucharUbicacion(conductorId: string, f: (u: UbicacionConductor | null) => void): () => void {
  return onSnapshot(doc(db, 'ubicaciones', conductorId), (s) => f(s.exists() ? conId<UbicacionConductor>(s) : null), () => f(null));
}

export function escucharUsuario(id: string, f: (u: Usuario | null) => void): () => void {
  return onSnapshot(doc(db, 'usuarios', id), (s) => f(s.exists() ? conId<Usuario>(s) : null), () => f(null));
}

// ---------- Viajes ----------

const ESTADOS_ACTIVOS: EstadoViaje[] = ['buscando', 'aceptado', 'en_curso'];

// Domicilio (Carlos 2026-12-08): un restaurante o cualquier persona pide que le lleven algo. origen = dónde se recoge,
// destino = dónde se entrega. Mismo precio que una carrera (moto $3.000, motocarro $4.000); solo moto y motocarro.
export interface Domicilio { que_lleva: string; recibe_nombre: string; recibe_telefono: string }
export type Servicio = 'viaje' | 'domicilio';

export interface DatosViaje {
  servicio?: Servicio;
  domicilio?: Domicilio;
  tipo_vehiculo: TipoVehiculo;
  origen: Punto;
  destino: Punto;
  distancia_km: number;
  precio_sugerido: number;
  precio_ofrecido: number; // 0 = carro "a convenir": los conductores proponen el precio
  nota?: string;
  pago: MetodoPago;
  pasajeros?: number; // viajes en carro
  salida?: string; // viajes en carro: "ahora" o la hora en que quiere salir (HH:MM)
  gratis?: boolean; // le toca la carrera gratis (ver avanceGratis)
}

export async function pedirViaje(pasajero: Usuario, d: DatosViaje): Promise<void> {
  if (vivo.viajeActivo) throw new Error('Ya tiene un viaje en curso.');
  const minima = vivo.config.tarifas[d.tipo_vehiculo].minima;
  // En carro (viajes fuera) no hay precio estándar: el pasajero puede dejarlo en 0 y los conductores le dicen cuánto cobran.
  if (SERVICIO[d.tipo_vehiculo] === 'ciudad' && !alcanzaMoto(d.destino, vivo.config.radio_moto_km ?? RADIO_DESTINOS_KM)) throw new Error('Ese destino queda lejos: solo se puede ir en carro.');
  if (SERVICIO[d.tipo_vehiculo] === 'ciudad' && d.precio_ofrecido < minima) throw new Error(`El precio mínimo para ${NOMBRE_VEHICULO[d.tipo_vehiculo].toLowerCase()} es ${pesos(minima)}.`);
  if (d.servicio === 'domicilio') {
    if (SERVICIO[d.tipo_vehiculo] !== 'ciudad') throw new Error('Los domicilios van en moto o motocarro.');
    const dm = d.domicilio;
    if (!dm || dm.que_lleva.trim().length < 2) throw new Error('Escriba qué se va a llevar.');
    if (dm.recibe_nombre.trim().length < 2) throw new Error('Escriba el nombre de quien recibe.');
    if (limpiarTelefono(dm.recibe_telefono).length !== 10) throw new Error('El celular de quien recibe debe tener 10 números.');
    d = { ...d, domicilio: { que_lleva: dm.que_lleva.trim(), recibe_nombre: dm.recibe_nombre.trim(), recibe_telefono: limpiarTelefono(dm.recibe_telefono) } };
  }
  // La carrera gratis se confirma de nuevo aquí (no basta con lo que diga la pantalla). También vale para domicilios.
  const gratis = d.gratis ? (await avanceGratisDe(pasajero.id)).tocaGratis : false;
  try {
    await addDoc(collection(db, 'viajes'), limpiar({
      pasajero_id: pasajero.id, pasajero_nombre: pasajero.nombre, // el celular se pasa solo al escoger conductor
      ...d, gratis: gratis || undefined, estado: 'buscando', creado: Date.now(),
    }));
  } catch (e) { throw mensajeError(e); }
}

// ---------- Carrera gratis por fidelidad ----------
// Cada `carreras_para_gratis` (50) carreras pagadas, la siguiente es gratis. Para que no se hagan trampas solo cuentan
// las carreras TERMINADAS de más de 500 m, y con un mismo conductor máximo 2 por día. La gratis no cuenta para la siguiente.
export interface AvanceGratis { hechas: number; meta: number; faltan: number; porcentaje: number; tocaGratis: boolean; gratisUsadas: number }

export function calcularAvance(viajes: Viaje[], meta: number): AvanceGratis {
  const porConductorDia = new Map<string, number>();
  let validas = 0;
  let gratisUsadas = 0;
  for (const v of [...viajes].sort((a, b) => a.creado - b.creado)) {
    if (v.estado !== 'terminado') continue; // viajes y domicilios cuentan igual (Carlos 2026-12-08)
    if (v.gratis) { gratisUsadas++; continue; }
    if ((v.distancia_km ?? 0) < 0.5) continue;
    const dia = new Date((v.terminado ?? v.creado) - 5 * 3600 * 1000).toISOString().slice(0, 10);
    const clave = `${v.conductor_id}|${dia}`;
    const n = porConductorDia.get(clave) ?? 0;
    if (n >= 2) continue;
    porConductorDia.set(clave, n + 1);
    validas++;
  }
  if (!meta) return { hechas: 0, meta: 0, faltan: 0, porcentaje: 0, tocaGratis: false, gratisUsadas };
  const hechas = Math.max(0, validas - gratisUsadas * meta);
  const tocaGratis = hechas >= meta;
  const enCiclo = Math.min(hechas, meta);
  return { hechas: enCiclo, meta, faltan: meta - enCiclo, porcentaje: Math.round((enCiclo / meta) * 100), tocaGratis, gratisUsadas };
}

export async function viajesDelPasajero(pasajeroId: string): Promise<Viaje[]> {
  if (!pasajeroId) return [];
  try {
    const s = await getDocs(query(collection(db, 'viajes'), where('pasajero_id', '==', pasajeroId), where('estado', '==', 'terminado')));
    return s.docs.map((d) => conId<Viaje>(d));
  } catch { return []; }
}

export async function avanceGratisDe(pasajeroId: string): Promise<AvanceGratis> {
  return calcularAvance(await viajesDelPasajero(pasajeroId), vivo.config.promo?.carreras_para_gratis ?? 50);
}

// Carreras gratis terminadas (administrador: para pagarle al conductor).
export function escucharGratis(f: (l: Viaje[]) => void): () => void {
  return onSnapshot(query(collection(db, 'viajes'), where('gratis', '==', true)),
    (s) => f(s.docs.map((d) => conId<Viaje>(d)).sort((a, b) => b.creado - a.creado)), () => f([]));
}

export async function marcarGratisPagada(v: Viaje, admin: string) {
  try { await updateDoc(doc(db, 'viajes', v.id), { gratis_pagada: { por: admin, fecha: Date.now() } }); } catch (e) { throw mensajeError(e); }
}

export async function viajeActivoDe(_pasajeroId: string): Promise<Viaje | null> {
  await listo;
  return vivo.viajeActivo;
}

export async function cambiarOferta(viajeId: string, precio: number) {
  const v = vivo.viajeActivo;
  if (!v || v.id !== viajeId || v.estado !== 'buscando') throw new Error('Este viaje ya no se puede cambiar.');
  const minima = SERVICIO[v.tipo_vehiculo] === 'viaje' ? 0 : vivo.config.tarifas[v.tipo_vehiculo].minima;
  if (precio < minima) throw new Error(`El precio mínimo es ${pesos(minima)}.`);
  try { await updateDoc(doc(db, 'viajes', viajeId), { precio_ofrecido: precio }); } catch (e) { throw mensajeError(e); }
}

export async function cancelarViaje(viajeId: string, por: 'pasajero' | 'conductor' | 'admin') {
  try { await updateDoc(doc(db, 'viajes', viajeId), { estado: 'cancelado', cancelado_por: por }); } catch (e) { throw mensajeError(e); }
}

export async function leerViaje(id: string): Promise<Viaje | null> {
  try { const s = await getDoc(doc(db, 'viajes', id)); return s.exists() ? conId<Viaje>(s) : null; } catch { return null; }
}

export async function viajeDelConductor(): Promise<Viaje | null> {
  await listo;
  return vivo.viajeConductor;
}

// ---------- Solicitudes y ofertas (regateo) ----------

// Solicitudes que están buscando conductor para un tipo de vehículo.
export function escucharSolicitudes(tipo: TipoVehiculo, f: (l: Viaje[]) => void): () => void {
  return onSnapshot(query(collection(db, 'viajes'), where('estado', '==', 'buscando'), where('tipo_vehiculo', '==', tipo)),
    (s) => f(s.docs.map((d) => conId<Viaje>(d)).sort((a, b) => b.creado - a.creado)), () => f([]));
}

export function escucharOfertas(viajeId: string, f: (l: Oferta[]) => void): () => void {
  return onSnapshot(collection(db, 'viajes', viajeId, 'ofertas'),
    (s) => f(s.docs.map((d) => conId<Oferta>(d)).sort((a, b) => a.precio - b.precio)), () => f([]));
}

export function escucharMiOferta(viajeId: string, conductorId: string, f: (o: Oferta | null) => void): () => void {
  return onSnapshot(doc(db, 'viajes', viajeId, 'ofertas', conductorId), (s) => f(s.exists() ? conId<Oferta>(s) : null), () => f(null));
}

// El conductor acepta el precio del pasajero o le propone otro. El pasajero escoge entre las ofertas.
export async function enviarOferta(v: Viaje, c: Usuario, precio: number, distanciaM?: number) {
  if (!c.vehiculo) throw new Error('Su cuenta no tiene vehículo.');
  if (vivo.viajeConductor) throw new Error('Termine primero el viaje que tiene.');
  if ((c.saldo ?? 0) < comisionDe(vivo.config, c.vehiculo.tipo)) throw new Error('No tiene saldo suficiente. Recargue para ofrecer viajes.');
  if (!Number.isFinite(precio) || precio < 1000) throw new Error('Escriba un precio válido.');
  if (SERVICIO[v.tipo_vehiculo] === 'ciudad') {
    const piso = Math.max(v.precio_ofrecido, vivo.config.tarifas[v.tipo_vehiculo].minima);
    if (precio < piso) throw new Error(`No puede ofrecer menos de ${pesos(piso)}.`);
  }
  try {
    await setDoc(doc(db, 'viajes', v.id, 'ofertas', c.id), limpiar({
      conductor_id: c.id, nombre: c.nombre, telefono: c.telefono, tipo: c.vehiculo.tipo, placa: c.vehiculo.placa,
      marca: c.vehiculo.marca, color: c.vehiculo.color, precio: Math.round(precio),
      distancia_m: distanciaM != null ? Math.round(distanciaM) : undefined, creado: Date.now(),
    }));
  } catch (e) { throw mensajeError(e); }
}

export async function retirarOferta(viajeId: string, conductorId: string) {
  try { await deleteDoc(doc(db, 'viajes', viajeId, 'ofertas', conductorId)); } catch (e) { throw mensajeError(e); }
}

// El pasajero escoge una oferta: el viaje queda asignado a ese conductor con ese precio.
export async function escogerOferta(v: Viaje, o: Oferta) {
  if (Date.now() - o.creado > VIGENCIA_OFERTA_MS) throw new Error('Esa oferta ya venció. Espere otra.');
  try {
    await runTransaction(db, async (t) => {
      const ref = doc(db, 'viajes', v.id);
      const s = await t.get(ref);
      if (!s.exists() || s.data().estado !== 'buscando') throw new Error('Este viaje ya no está buscando conductor.');
      const so = await t.get(doc(db, 'viajes', v.id, 'ofertas', o.conductor_id));
      if (!so.exists()) throw new Error('El conductor retiró su oferta.');
      t.update(ref, {
        estado: 'aceptado', conductor_id: o.conductor_id, precio_final: so.data().precio, aceptado: Date.now(),
        pasajero_telefono: vivo.usuario?.telefono ?? '',
        conductor: { nombre: o.nombre, telefono: o.telefono, tipo: o.tipo, placa: o.placa, marca: o.marca, color: o.color },
      });
    });
  } catch (e) { throw mensajeError(e); }
}

export async function marcarLlegada(v: Viaje) {
  try { await updateDoc(doc(db, 'viajes', v.id), { llego: Date.now() }); } catch (e) { throw mensajeError(e); }
}

// Empieza el viaje: se descuenta la comisión del saldo del conductor (todo junto, o nada).
export async function iniciarViaje(v: Viaje, c: Usuario) {
  const comision = comisionDe(vivo.config, v.tipo_vehiculo);
  try {
    await runTransaction(db, async (t) => {
      const refV = doc(db, 'viajes', v.id);
      const refU = doc(db, 'usuarios', c.id);
      const [sv, su] = [await t.get(refV), await t.get(refU)];
      if (!sv.exists() || sv.data().estado !== 'aceptado' || sv.data().conductor_id !== c.id) throw new Error('Este viaje ya no está asignado a usted.');
      const saldo = (Number(su.data()?.saldo) || 0) - comision;
      if (saldo < 0) throw new Error('No tiene saldo para la comisión. Recargue.');
      t.update(refV, { estado: 'en_curso', iniciado: Date.now(), comision });
      t.update(refU, { saldo });
      t.set(doc(collection(db, 'movimientos_saldo')), {
        conductor_id: c.id, tipo: 'comision', valor: -comision, saldo_despues: saldo, fecha: Date.now(), por: c.nombre,
        nota: `Viaje con ${v.pasajero_nombre}`, viaje_id: v.id,
      });
    });
  } catch (e) { throw mensajeError(e); }
}

export async function terminarViaje(v: Viaje) {
  try { await updateDoc(doc(db, 'viajes', v.id), { estado: 'terminado', terminado: Date.now() }); } catch (e) { throw mensajeError(e); }
}

// Al terminar, cada uno califica al otro (1 a 5 estrellas y un comentario opcional). Solo una vez.
export async function calificar(viajeId: string, a: 'conductor' | 'pasajero', estrellas: number, comentario = '') {
  if (!Number.isInteger(estrellas) || estrellas < 1 || estrellas > 5) throw new Error('Escoja de 1 a 5 estrellas.');
  try {
    await updateDoc(doc(db, 'viajes', viajeId), {
      [a === 'conductor' ? 'calificacion_conductor' : 'calificacion_pasajero']: limpiar({ estrellas, comentario: comentario.trim() || undefined, fecha: Date.now() }),
    });
  } catch (e) { throw mensajeError(e); }
}

// El conductor no puede ir: el viaje vuelve a buscar conductor (antes de empezar; no se cobra comisión).
export async function soltarViaje(v: Viaje, conductorId: string) {
  try {
    await updateDoc(doc(db, 'viajes', v.id), {
      estado: 'buscando', conductor_id: deleteField(), conductor: deleteField(), precio_final: deleteField(),
      aceptado: deleteField(), llego: deleteField(), pasajero_telefono: deleteField(),
    });
    await deleteDoc(doc(db, 'viajes', v.id, 'ofertas', conductorId)).catch(() => undefined);
  } catch (e) { throw mensajeError(e); }
}

// ---------- Recargas con comprobante ----------

export async function solicitarRecarga(conductor: Usuario, valor: number, comprobante: string): Promise<void> {
  if (!Number.isFinite(valor) || valor < 1000) throw new Error('Escriba el valor que consignó.');
  if (!comprobante) throw new Error('Suba la foto del comprobante.');
  try {
    await addDoc(collection(db, 'recargas'), limpiar({
      conductor_id: conductor.id, conductor_nombre: conductor.nombre, conductor_telefono: conductor.telefono,
      placa: conductor.vehiculo?.placa, valor_declarado: Math.round(valor), comprobante, estado: 'revisando', creado: Date.now(),
    }));
  } catch (e) { throw mensajeError(e); }
}

// Recargas del conductor (en vivo).
export function escucharMisRecargas(conductorId: string, f: (r: Recarga[]) => void): () => void {
  return onSnapshot(query(collection(db, 'recargas'), where('conductor_id', '==', conductorId)),
    (s) => f(s.docs.map((d) => conId<Recarga>(d)).sort((a, b) => b.creado - a.creado)), () => f([]));
}

// Recargas de un día (administrador, en vivo). inicio/fin en milisegundos.
export function escucharRecargasEntre(inicio: number, fin: number, f: (r: Recarga[]) => void): () => void {
  return onSnapshot(query(collection(db, 'recargas'), where('creado', '>=', inicio), where('creado', '<', fin)),
    (s) => f(s.docs.map((d) => conId<Recarga>(d)).sort((a, b) => b.creado - a.creado)), () => f([]));
}

export function escucharRecargasPendientes(f: (r: Recarga[]) => void): () => void {
  return onSnapshot(query(collection(db, 'recargas'), where('estado', 'in', ['manual', 'revisando'])),
    (s) => f(s.docs.map((d) => conId<Recarga>(d)).sort((a, b) => b.creado - a.creado)), () => f([]));
}

// El administrador aprueba a mano una recarga que la lectura automática no pudo aprobar.
export async function aprobarRecarga(r: Recarga, valor: number, admin: string) {
  if (!Number.isFinite(valor) || valor <= 0) throw new Error('Escriba el valor a cargar.');
  try {
    await runTransaction(db, async (t) => {
      const refR = doc(db, 'recargas', r.id);
      const sr = await t.get(refR);
      if (!sr.exists() || !['manual', 'revisando', 'rechazada'].includes(sr.data().estado)) throw new Error('Esta recarga ya fue procesada.');
      const refU = doc(db, 'usuarios', r.conductor_id);
      const su = await t.get(refU);
      if (!su.exists()) throw new Error('Conductor no encontrado.');
      const referencia = (r.lectura?.referencia ?? '').replace(/\s/g, '');
      if (referencia) {
        const refRef = doc(db, 'recargas_referencias', referencia);
        if ((await t.get(refRef)).exists()) throw new Error('Ese número de referencia ya se usó en otra recarga.');
        t.set(refRef, { recarga_id: r.id, conductor_id: r.conductor_id, fecha: Date.now() });
      }
      const saldo = (Number(su.data().saldo) || 0) + valor;
      t.update(refU, { saldo });
      t.set(doc(collection(db, 'movimientos_saldo')), {
        conductor_id: r.conductor_id, tipo: 'recarga', valor, saldo_despues: saldo, fecha: Date.now(), por: admin,
        nota: 'Comprobante aprobado a mano', recarga_id: r.id,
      });
      t.update(refR, { estado: 'aprobada', valor_acreditado: valor, aprobada_por: admin, motivo: '' });
    });
  } catch (e) { throw mensajeError(e); }
}

export async function rechazarRecarga(r: Recarga, motivo: string) {
  try { await updateDoc(doc(db, 'recargas', r.id), { estado: 'rechazada', motivo }); } catch (e) { throw mensajeError(e); }
}

export async function verificarRecarga(r: Recarga, verificada: boolean, admin: string) {
  try { await updateDoc(doc(db, 'recargas', r.id), { verificada, verificada_por: verificada ? admin : '' }); } catch (e) { throw mensajeError(e); }
}

// La plata nunca llegó: se quita el saldo y se suspende al conductor.
export async function marcarRecargaFalsa(r: Recarga, admin: string) {
  try {
    await runTransaction(db, async (t) => {
      const refR = doc(db, 'recargas', r.id);
      const sr = await t.get(refR);
      if (!sr.exists() || sr.data().estado !== 'aprobada') throw new Error('Solo se puede marcar como falsa una recarga aprobada.');
      const valor = Number(sr.data().valor_acreditado) || r.valor_declarado;
      const refU = doc(db, 'usuarios', r.conductor_id);
      const su = await t.get(refU);
      const saldo = (Number(su.data()?.saldo) || 0) - valor; // puede quedar negativo: debe esa plata
      t.update(refU, { saldo, en_linea: false, estado_conductor: 'suspendido', motivo_estado: 'Recarga con comprobante falso' });
      t.set(doc(collection(db, 'movimientos_saldo')), {
        conductor_id: r.conductor_id, tipo: 'ajuste', valor: -valor, saldo_despues: saldo, fecha: Date.now(), por: admin,
        nota: 'Recarga falsa: se descuenta', recarga_id: r.id,
      });
      t.update(refR, { estado: 'falsa', verificada: false, motivo: 'La plata no llegó al Nequi' });
    });
  } catch (e) { throw mensajeError(e); }
}

// ---------- Lugares de Bosconia ----------

export async function listarLugares(): Promise<Lugar[]> {
  return [...vivo.lugares].sort((a, c) => a.nombre.localeCompare(c.nombre, 'es'));
}

export async function guardarLugar(l: Omit<Lugar, 'id' | 'creado'> & { id?: string }): Promise<void> {
  if (l.nombre.trim().length < 3) throw new Error('Escriba el nombre del lugar.');
  const { id, ...datos } = l;
  try {
    if (id) await updateDoc(doc(db, 'lugares', id), limpiar({ ...datos, nombre: l.nombre.trim() }));
    else await addDoc(collection(db, 'lugares'), limpiar({ ...datos, nombre: l.nombre.trim(), creado: Date.now() }));
  } catch (e) { throw mensajeError(e); }
}

export async function borrarLugar(id: string): Promise<void> {
  try { await deleteDoc(doc(db, 'lugares', id)); } catch (e) { throw mensajeError(e); }
}

// Últimos destinos de cada pasajero (solo en su teléfono).
export function leerRecientes(usuarioId: string): Punto[] {
  try { return JSON.parse(localStorage.getItem('bosconiago:recientes:' + usuarioId) ?? '[]') as Punto[]; } catch { return []; }
}
export function guardarReciente(usuarioId: string, p: Punto) {
  if (!p.nombre) return;
  const lista = [p, ...leerRecientes(usuarioId).filter((x) => x.nombre !== p.nombre)].slice(0, 5);
  try { localStorage.setItem('bosconiago:recientes:' + usuarioId, JSON.stringify(lista)); } catch { /* sin espacio */ }
}

// ---------- Utilidades ----------

export const NOMBRE_FOTO: Record<keyof FotosConductor, string> = {
  perfil: 'foto suya', cedula: 'cédula (frente)', cedula_reverso: 'cédula (atrás)', licencia: 'licencia de conducción',
  soat: 'SOAT', tecnomecanica: 'tecnomecánica',
  vehiculo: 'foto del vehículo', placa: 'foto de la placa',
};

// "keila maria" → "Keila" (el primer nombre con mayúscula inicial).
export function primerNombre(nombre: string): string {
  const n = nombre.trim().split(/\s+/)[0] ?? '';
  return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
}

export function pesos(v: number): string {
  return '$' + Math.round(v).toLocaleString('es-CO');
}

export const NOMBRE_VEHICULO: Record<TipoVehiculo, string> = { moto: 'Moto', motocarro: 'Motocarro', carro: 'Carro' };


