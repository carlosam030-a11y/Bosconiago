// Funciones de BosconiaGo (proyecto bosconiago).
//
// revisarRecarga: cuando un conductor sube el comprobante de una recarga a Nequi, Gemini (Vertex AI) lee la foto
// (valor, fecha, hora, referencia, a quién se envió) y, si todo cuadra, carga el saldo al instante.
// Si algo no cuadra, la deja "manual" para que el administrador la revise en la app.
// El administrador después compara las recargas del día con lo que llegó al Nequi (verificar / marcar falsa).
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { setGlobalOptions, logger } = require('firebase-functions/v2');
const admin = require('firebase-admin');
const { GoogleGenAI } = require('@google/genai');

admin.initializeApp();
const db = admin.firestore();
setGlobalOptions({ region: 'us-central1', maxInstances: 5 });

const MODELO_POR_DEFECTO = 'gemini-3.8-flash';
const LIMITES_POR_DEFECTO = { activa: true, max_por_recarga: 50000, max_por_dia: 100000 };

const INSTRUCCIONES = `Eres un verificador de comprobantes de transferencias de Nequi (Colombia).
Mira la imagen y responde SOLO con el JSON pedido.
- es_comprobante_nequi: true si es la pantalla o captura de un envío/pago hecho con Nequi.
- exitoso: true si dice que el envío fue exitoso / "¡Listo!" / "Envío realizado".
- valor: el valor enviado en pesos colombianos, como número entero sin puntos (ej: 20000).
- fecha: la fecha del envío en formato AAAA-MM-DD. Si dice "hoy" o no trae año, deja el año en blanco solo si de verdad no aparece.
- hora: la hora del envío en formato 24 horas HH:MM.
- referencia: el número de referencia o comprobante del envío, tal cual aparece (solo letras y números).
- destino_nombre: el nombre de quien RECIBE la plata.
- destino_numero: el celular de quien RECIBE (puede venir parcialmente oculto, cópialo tal cual).
- parece_editado: true si ves señales de que la imagen fue modificada (letras con otra fuente, números desalineados, recortes raros).
- observaciones: una frase corta en español si algo te parece raro; si no, vacío.`;

const ESQUEMA = {
  type: 'OBJECT',
  properties: {
    es_comprobante_nequi: { type: 'BOOLEAN' },
    exitoso: { type: 'BOOLEAN' },
    valor: { type: 'NUMBER' },
    fecha: { type: 'STRING' },
    hora: { type: 'STRING' },
    referencia: { type: 'STRING' },
    destino_nombre: { type: 'STRING' },
    destino_numero: { type: 'STRING' },
    parece_editado: { type: 'BOOLEAN' },
    observaciones: { type: 'STRING' },
  },
  required: ['es_comprobante_nequi', 'exitoso', 'valor', 'fecha', 'hora', 'referencia', 'destino_nombre', 'destino_numero', 'parece_editado'],
};

async function leerComprobante(mime, base64, modelo) {
  const ai = new GoogleGenAI({ vertexai: true, project: process.env.GCLOUD_PROJECT || 'bosconiago', location: 'global' });
  const r = await ai.models.generateContent({
    model: modelo,
    contents: [{ role: 'user', parts: [{ inlineData: { mimeType: mime, data: base64 } }, { text: INSTRUCCIONES }] }],
    config: { temperature: 0, responseMimeType: 'application/json', responseSchema: ESQUEMA },
  });
  return JSON.parse(r.text);
}

const soloDigitos = (t) => String(t || '').replace(/\D/g, '');
const normalizar = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z\s]/g, ' ').trim();

// Hora del comprobante (Colombia, UTC-5) en milisegundos.
function momentoDelComprobante(fecha, hora) {
  const f = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha || '');
  const h = /^(\d{1,2}):(\d{2})/.exec(hora || '');
  if (!f || !h) return null;
  return Date.UTC(+f[1], +f[2] - 1, +f[3], +h[1] + 5, +h[2]);
}

function inicioDelDiaColombia(ms) {
  const d = new Date(ms - 5 * 3600 * 1000);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + 5 * 3600 * 1000;
}

exports.revisarRecarga = onDocumentCreated({ document: 'recargas/{id}', memory: '512MiB', timeoutSeconds: 120 }, async (event) => {
  const snap = event.data;
  if (!snap) return;
  const r = snap.data();
  const ref = snap.ref;
  if (r.estado !== 'revisando') return;

  const cfg = (await db.doc('config/general').get()).data() || {};
  const lim = { ...LIMITES_POR_DEFECTO, ...(cfg.recarga_auto || {}) };
  const nequi = cfg.nequi || {};
  const dejar = (estado, motivo, extra = {}) => ref.update({ estado, motivo, revisado_en: Date.now(), ...extra });

  const m = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(r.comprobante || '');
  if (!m) return dejar('manual', 'No se pudo leer la imagen del comprobante.');

  let lectura;
  try {
    lectura = await leerComprobante(m[1], m[2], cfg.modelo_ia || MODELO_POR_DEFECTO);
  } catch (e) {
    logger.error('Lectura del comprobante falló', e);
    return dejar('manual', 'La lectura automática falló. Revíselo usted.');
  }
  const referencia = soloDigitos(lectura.referencia) || String(lectura.referencia || '').replace(/[^A-Za-z0-9]/g, '');
  lectura.referencia = referencia;
  const base = { lectura };

  if (!lim.activa) return dejar('manual', 'La recarga automática está apagada.', base);
  if (!lectura.es_comprobante_nequi) return dejar('manual', 'La foto no parece un comprobante de Nequi.', base);
  if (!lectura.exitoso) return dejar('manual', 'El comprobante no dice que el envío fue exitoso.', base);
  if (lectura.parece_editado) return dejar('manual', 'La imagen podría estar editada: ' + (lectura.observaciones || 'revísela.'), base);
  if (!referencia) return dejar('manual', 'No se encontró el número de referencia.', base);

  // ¿Se envió al Nequi de BosconiaGo?
  const numeroNequi = soloDigitos(nequi.numero);
  const numeroLeido = soloDigitos(lectura.destino_numero);
  const nombreNequi = normalizar(nequi.titular).split(/\s+/).filter((x) => x.length > 2);
  const nombreLeido = normalizar(lectura.destino_nombre);
  if (!numeroNequi && !nombreNequi.length) return dejar('manual', 'Falta configurar el Nequi en Ajustes.', base);
  const numeroCoincide = numeroLeido.length >= 4 && numeroNequi.endsWith(numeroLeido.slice(-4));
  const nombreCoincide = nombreNequi.length > 0 && nombreNequi.filter((p) => nombreLeido.includes(p)).length >= Math.min(2, nombreNequi.length);
  if (numeroLeido.length >= 4 && !numeroCoincide) return dejar('rechazada', `El pago se envió a otro Nequi (${lectura.destino_numero}).`, base);
  if (!numeroCoincide && !nombreCoincide) return dejar('manual', 'No se pudo confirmar que el pago fue al Nequi de BosconiaGo.', base);

  // Valor
  const valor = Math.round(Number(lectura.valor) || 0);
  if (valor <= 0) return dejar('manual', 'No se pudo leer el valor.', base);
  if (valor !== r.valor_declarado) return dejar('manual', `El conductor escribió ${r.valor_declarado} pero el comprobante dice ${valor}.`, base);
  if (valor > lim.max_por_recarga) return dejar('manual', `Supera el máximo automático por recarga (${lim.max_por_recarga}).`, base);

  // Fecha y hora: de las últimas 24 horas (y no del futuro).
  const momento = momentoDelComprobante(lectura.fecha, lectura.hora);
  const ahora = Date.now();
  if (!momento) return dejar('manual', 'No se pudo leer la fecha y hora del comprobante.', base);
  if (momento > ahora + 15 * 60 * 1000 || momento < ahora - 24 * 3600 * 1000) return dejar('manual', 'El comprobante no es de las últimas 24 horas.', base);

  // Máximo automático por día por conductor.
  const desde = inicioDelDiaColombia(ahora);
  const hoy = await db.collection('recargas').where('conductor_id', '==', r.conductor_id).where('estado', '==', 'aprobada').get();
  const yaHoy = hoy.docs.filter((d) => d.data().creado >= desde && d.data().aprobada_por === 'automatico').reduce((s, d) => s + (d.data().valor_acreditado || 0), 0);
  if (yaHoy + valor > lim.max_por_dia) return dejar('manual', `Supera el máximo automático del día (${lim.max_por_dia}).`, base);

  // Todo cuadra: se carga el saldo (y la referencia queda usada, para que no se repita).
  try {
    await db.runTransaction(async (t) => {
      const refRef = db.doc(`recargas_referencias/${referencia}`);
      if ((await t.get(refRef)).exists) throw new Error('REPETIDA');
      const refU = db.doc(`usuarios/${r.conductor_id}`);
      const su = await t.get(refU);
      if (!su.exists) throw new Error('SIN_CONDUCTOR');
      const saldo = (Number(su.data().saldo) || 0) + valor;
      t.create(refRef, { recarga_id: ref.id, conductor_id: r.conductor_id, fecha: ahora });
      t.update(refU, { saldo });
      t.create(db.collection('movimientos_saldo').doc(), {
        conductor_id: r.conductor_id, tipo: 'recarga', valor, saldo_despues: saldo, fecha: ahora,
        por: 'Automático (comprobante Nequi)', nota: `Ref. ${referencia}`, recarga_id: ref.id,
      });
      t.update(ref, { estado: 'aprobada', aprobada_por: 'automatico', valor_acreditado: valor, motivo: '', revisado_en: ahora, lectura, verificada: false });
    });
  } catch (e) {
    if (e.message === 'REPETIDA') return dejar('rechazada', `Ese comprobante (ref. ${referencia}) ya se usó en otra recarga.`, base);
    logger.error('No se pudo cargar el saldo', e);
    return dejar('manual', 'No se pudo cargar el saldo automáticamente.', base);
  }
});
