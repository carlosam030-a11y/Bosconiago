# BosconiaGo

App de viajes (tipo inDrive / Uber) SOLO para Bosconia, Cesar: moto, motocarro y carro, con regateo (el pasajero ofrece
el precio y el conductor acepta o contraoferta). Más adelante también entregas de paquetes.
El dueño y administrador es Carlos. No programa: explícale en español sencillo, paso a paso, sin jerga.

## Negocio (decisiones de Carlos)
- Carlos cobra una COMISIÓN FIJA por carrera, descontada del SALDO PREPAGO del conductor. Desde 2026-12-09, por vehículo:
  MOTO $200 (config.comision_moto), MOTOCARRO $300 (config.comision_motocarro), CARRO $1.000 (config.comision_viaje).
  config.comision_fija queda igual a la de moto (compatibilidad). Conductor con saldo menor a SU comisión no puede conectarse
  (`comisionDe(config, tipo)`, regla comisionPara en firestore.rules; hay que publicar las reglas). Editable en Ajustes.
- CARRO = solo VIAJES FUERA de Bosconia (Valledupar, Pueblo Nuevo, El Copey, La Loma…, hasta 160 km,
  RADIO_VIAJES_CARRO_KM). Sin precio estándar: el pasajero pide (precio opcional, 0 = "a convenir"), dice cuántos
  viajan (1-4) y cuándo sale ("ahora" o HH:MM); los conductores de carro responden con su precio.
  Moto/motocarro: destinos en Bosconia y pueblos cercanos hasta 30 km (Carlos 2026-12-08: "más o menos hasta Caracolí";
  config.radio_moto_km editable en Ajustes, antes 55) con precio sugerido y regateo. Más lejos (Valledupar, El Difícil…):
  SOLO carro, y solo lo ven los conductores de carro (solicitudes filtradas por tipo + regla de ofertas por tipo).
- Parte legal: se estructura como las plataformas grandes (DiDi/Uber): viaje = arrendamiento de vehículo con conductor, más entregas.
- Se lanza con viajes de personas desde el principio (no solo entregas).

## Cómo se arma (igual que la plataforma de mantenimiento de Carlos)
React 18 + Vite + TypeScript, PWA (vite-plugin-pwa), HashRouter, lucide-react. Después: Capacitor para la APK que se
actualiza sola, Firebase (Auth + Firestore + Hosting) y publicación automática con GitHub Actions.
- `npm run dev` para probar, `npm run build` para compilar. Antes de cada commit: `npm run build` sin errores.
- Todo se guarda directo en `main`.

## Firebase
- Proyecto `bosconiago` (cuenta de la esposa de Carlos; Carlos es Propietario). Totalmente aparte del proyecto de la
  empresa `cmms-equipo-menor`: nunca mezclar datos ni llaves. `.firebaserc` y `firebase.json` (Hosting, carpeta dist).
- Dirección: https://bosconiago.web.app. Se publica sola con cada cambio en main (`.github/workflows/publicar.yml`, secreto
  FIREBASE_SERVICE_ACCOUNT_BOSCONIAGO). Carlos tiene la carpeta en C:\Users\carlo\Documents\Bosconiago.

## Datos — `src/lib/datos.ts` (FIREBASE desde 2026-12-08)
- Firestore (default, nam5, modo producción) + Authentication correo/contraseña. App web "BosconiaGo web".
  Ingreso: celular + clave de 4 números → correo <celular>@bosconiago.app, contraseña "bgo-<clave>".
- Datos en vivo con onSnapshot (`vivo`: usuario propio, config/general, lugares, viaje activo; admin: todos los usuarios).
- usuarios/{uid} = perfil PÚBLICO (perfil.descripcion, perfil.fotos.perfil/vehiculo); usuarios_privado/{uid} = cédula,
  dirección, vencimientos y fotos de documentos (solo dueño y admin; `conDocumentos(u)` los junta). Fotos como data URL
  comprimidas dentro del documento (no se usa Storage todavía).
- admins/{uid} existe = administrador (se crea a mano en la consola). Admin actual: Carlos Aguilar, celular 3217092902,
  uid pwR4qficISVYmG4KgAAI0AFWhP92 (2026-12-08). Reglas en `firestore.rules` (publicadas en consola).
- Colecciones: `usuarios` (nombre, telefono, rol pasajero|conductor|admin, creado; conductor: vehiculo{tipo,placa,
  marca,color}, estado_conductor pendiente|aprobado|rechazado|suspendido, saldo, en_linea, motivo_estado),
  `movimientos_saldo` (conductor_id, tipo recarga|comision|ajuste, valor, saldo_despues, fecha, por, nota),
  `config/general` (comision_fija, por defecto 1000).

## Recargas con comprobante de Nequi (Carlos 2026-12-08)
- El conductor consigna al Nequi de la ESPOSA de Carlos (config/general.nequi {numero, titular, qr}), sube la captura
  (`Recargar.tsx`, colección `recargas`, estado "revisando"). La Cloud Function `revisarRecarga` (functions/index.js,
  us-central1, Firestore trigger) lee la foto con Gemini en Vertex AI (modelo config.modelo_ia, por defecto
  gemini-3.8-flash; gemini-2.5 se retiró en oct-2026) y valida: es Nequi, exitoso, no editado, destino = Nequi
  configurado (últimos 4 dígitos o nombre), valor = el declarado, de las últimas 24 h, referencia no usada
  (`recargas_referencias/{ref}`), topes config.recarga_auto (activa, max_por_recarga 50.000, max_por_dia 100.000).
  Si cuadra: carga el saldo (transacción + movimientos_saldo). Si no: "manual" (admin decide) o "rechazada".
- Admin, pestaña Recargas (`AdminRecargas.tsx`): día por día (Colombia UTC-5), total recargado, "sin verificar en
  Nequi", por aprobar; cada recarga con foto, lectura, "Llegó al Nequi" (verificada), Aprobar y cargar / Rechazar /
  Recarga falsa (quita el saldo, puede quedar negativo, y suspende al conductor). La esposa revisa una vez al día.
- Conductor: saldo en rojo si no alcanza una comisión, aviso si le quedan < 3 carreras, botón Recargar, "Mis recargas".
- Desplegar funciones y reglas desde el PC de Carlos: `firebase deploy --only functions,firestore:rules`
  (requiere API de Vertex AI habilitada en el proyecto bosconiago).

## Diseño (Carlos 2026-12-08: no le gustó el verde)
- Estilo de app de viajes profesional tipo Uber/inDrive: negro tinta #111214 + amarillo taxi #ffc21a, fondos claros,
  letra Plus Jakarta Sans, mapa grande con "hoja" blanca que sube desde abajo.
- MAPA = GOOGLE MAPS (Carlos 2026-12-08): `src/lib/google.ts` (llave "BosconiaGo web", restringida a bosconiago.web.app
  y bosconiago.firebaseapp.com, APIs Maps JavaScript + Places API (New); proyecto bosconiago con su PROPIA cuenta de
  facturación "BosconiaGo", separada de CMMS). Búsqueda mientras se escribe = Places Autocomplete (New) limitada a la
  caja de Bosconia, con sesión; al escoger, fetchFields(location). 10.000 usos gratis/mes por servicio; PUESTOS (2026-12-08): 300/día en Map loads,
  Autocomplete y GetPlace; presupuesto "Alerta BosconiaGo 1 USD". Las búsquedas se guardan en memoria (yaBuscado) para no repetir. Leaflet/OSM/CARTO/Photon ya no se usan.
- REDISEÑO aprobado por Carlos (2026-12-08), lienzo Design "BosconiaGo — rediseño de pantallas"
  (https://claude.ai/artifact/FtQqhQTyh2uuHLksjW6oPn): "Paso N de 3" arriba (paso-chip), UN botón principal amarillo por
  pantalla, inicio con "Hola, X" + "¿A dónde vas?" (NO "¿A dónde lo llevamos?") y buscador con borde negro, píldora
  "N conductores conectados", atajos en cuadrícula de 3, oferta en caja negra con −/+, pago en 2×2, ofertas con cabecera
  negra y botones No / Ver perfil / Aceptar, viaje con barra de 3 etapas y placa grande, conductor con cabecera negra (saldo,
  Recargar, botón conectar verde/amarillo), viaje del conductor con UN botón que cambia (Ya llegué → X subió: empezar →
  Llegamos: terminar), registro con barra de 4 pasos con nombres y Atrás/Siguiente. Íconos: moto, MOTOCARRO ENCARPADO
  (cabina cubierta), carro. Estilos al final de estilos.css ("Rediseño").
- Pin de recogida = círculo negro; destino = pin amarillo con cuadro negro; ruta = línea negra curva.

## Pantallas
- Ingreso y Registro (pasajero o conductor; el conductor registra su vehículo y queda "en revisión").
- Registro de conductor en 4 pasos (Carlos 2026-12-08): 1) nombre, celular, cédula, dirección donde vive, clave;
  2) vehículo (tipo, placa, modelo, marca, color) + foto del vehículo y de la placa; 3) foto suya (de frente),
  cédula frente y cédula atrás (obligatorias; Carlos 2026-12-08: como Uber/inDrive) y documentos OPCIONALES con fecha de vencimiento: licencia,
  SOAT y tecnomecánica (Carlos 2026-12-08: dejar registrar con o sin ellos; después se decide cómo lo ve el pasajero); 4) "Sobre mí" (descripción corta con atajos) y
  vista previa de cómo lo verá el pasajero. Fotos comprimidas (`src/lib/fotos.ts`); `PerfilConductor.tsx` muestra el
  perfil (pasajero: foto, nombre, vehículo, placa, descripción, foto del vehículo; admin `completo`: + documentos).
- Pasajero (`PasajeroInicio.tsx`), como Uber/inDrive: inicio con mapa y "¿A dónde vas?" que se ESCRIBE AHÍ MISMO abajo
  (Carlos: no otra pantalla), resultados mientras escribe (`ResultadosLugar.tsx`) + atajos (recientes y lugares);
  buscador a pantalla completa (`BuscadorLugar.tsx`): escribir sitio o dirección, filtrar por categoría, "Mi ubicación
  actual", recientes, lugares del administrador y resultados de Google dentro de Bosconia; "Fijar en el mapa"
  (pin fijo en el centro, se mueve el mapa, nombre/dirección y referencia opcionales); confirmar: vehículos con precio
  sugerido, oferta −/+ $500 (nunca menos de la mínima), referencia y comentario para el conductor; espera.
- Lugares (`lugares` + pestaña Lugares del admin, `AdminLugares.tsx`): nombre, categoría (mercado, salud, plaza,
  transporte, colegios, iglesias, oficinas públicas, comercio, barrios, otros), dirección y punto en el mapa.
  Sugeridos para ubicar: mercado, el cruce, plaza, hospital, terminal, iglesia, alcaldía, policía, registraduría, bomba.
- Zona de servicio (`src/lib/geo.ts`): la RECOGIDA siempre dentro de 6 km del centro de Bosconia (9.9711, -73.8882).
  El DESTINO puede ser Bosconia o pueblos cercanos hasta 55 km (Carlos 2026-12-08: El Copey, Pueblo Nuevo, La Loma,
  Caracolí); NO se muestran como atajos ni se dice "Bosconia" en los resultados: solo se escribe a dónde va. Distancia = línea recta × 1,3 (dentro del
  pueblo) o × 1,2 (hacia otro pueblo); no hay servicio de rutas. Precio (Carlos 2026-12-08): DENTRO de Bosconia arranca en la
  tarifa mínima (moto $3.000, motocarro $4.000) y el pasajero solo puede SUBIR; hacia pueblos cercanos = mínima + por_km × km
  fuera del pueblo, redondeado a $500. El conductor tampoco puede ofrecer menos de lo que ofreció el pasajero (app + reglas;
  reglas también exigen precio_ofrecido ≥ minimaPara(tipo)). 'base' ya no se usa. Tarifas por vehículo en Ajustes del administrador (config.tarifas).
- Colección futura `viajes`: pasajero_id/nombre/telefono, tipo_vehiculo, origen/destino {lat,lng,referencia},
  distancia_km, precio_sugerido, precio_ofrecido, pago (efectivo|nequi|daviplata|transferencia, lo escoge el pasajero
  y lo ve el conductor; Carlos 2026-12-08), estado buscando|aceptado|en_curso|terminado|cancelado,
  creado, cancelado_por. Un pasajero solo puede tener un viaje activo.
- Conductor (`ConductorInicio.tsx`): estado de la cuenta, saldo, conectarse/desconectarse, movimientos de saldo.
- Administrador (`AdminInicio.tsx`): indicadores, conductores (aprobar, rechazar/suspender con motivo, recargar saldo,
  WhatsApp), pasajeros, ajustes (comisión fija y tarifas por vehículo: arranque, por km, mínima).

## Viaje completo (2026-12-08) — `ConductorViaje.tsx`, `PasajeroInicio.tsx`, `src/lib/vivos.ts`, `src/lib/avisos.ts`
- Conductor conectado: GPS (`useGpsConductor`) guarda `ubicaciones/{uid}` {lat,lng,tipo,en_linea,t} cada 25 m o 30 s; pantalla
  encendida (wakeLock). Solicitudes = viajes "buscando" de su tipo, a ≤ 4 km (carro: todas), suenan al llegar (`sonar`).
  Responde con OFERTA `viajes/{id}/ofertas/{uid}` (acepta el precio o propone otro); vale 3 min (VIGENCIA_OFERTA_MS).
- Pasajero: ve conductores conectados en el mapa (inicio, confirmar con "N conectados · el más cerca a X m", esperando);
  ofertas con foto, estrellas, vehículo, placa, distancia y barra de tiempo; Aceptar / Perfil / No (`escogerOferta`, transacción).
- Viaje aceptado: el pasajero ve al conductor moverse, "llega en X min", llamar/WhatsApp; el conductor: Ruta (abre Google
  Maps del teléfono, gratis), "Ya llegué" (suena al pasajero), "El pasajero subió: empezar viaje" = se DESCUENTA la comisión
  (transacción viaje + saldo + movimientos_saldo; las reglas exigen que el saldo baje exactamente comisionPara), "Terminar".
  "No puedo ir" (antes de empezar) devuelve el viaje a "buscando" sin cobro. Pasajero puede cancelar antes de empezar.
- CALIFICACIÓN (Carlos 2026-12-08): al terminar, el pasajero califica al conductor y el conductor al pasajero (1–5 estrellas
  + comentario; `calificacion_conductor` / `calificacion_pasajero` en el viaje, una vez). La función `calificaciones` suma a
  usuarios.calificacion {suma, cantidad}; `<Promedio>` muestra ★ 4,8 (23) en ofertas, perfil, viaje y solicitudes.

## Conductores confiables (Carlos 2026-12-08)
- Registro: dirección + BARRIO + referencia + "Estoy en mi casa: guardar la ubicación" (opcional, `casa`), CONTACTO de un
  familiar (nombre, parentesco, celular distinto) obligatorio. Foto de la cara solo tomada en el momento (`soloCamara`).
  Licencia/SOAT/tecnomecánica OPCIONALES detrás de "¿Tiene licencia, SOAT o tecnomecánica? presione aquí" (se aprueba sin ellos
  por ahora). NO poner RUNT, SIMIT ni consultas externas (Carlos).
- Una cédula y una placa = una cuenta: `registros_unicos/cedula_<n>` y `placa_<P>` (create-only); el celular ya es único.
- Función `verificarConductor` (onDocumentWritten usuarios_privado): Gemini compara cédula (número y nombre), cara de la cédula
  vs. selfie, placa de la foto, vehículo vs. lo escrito y fotos de pantalla/editadas → usuarios_privado.verificacion. Lo ve el
  admin en "Perfil y documentos" (Revisión automática; "Revisar de nuevo" = pedir_revision true). No aprueba sola.

## Mi perfil y documentos del conductor (Carlos 2026-12-08) — `src/pages/MiPerfil.tsx`, `guardarMiPerfil` (datos.ts)
- Tarjeta «Mi perfil y documentos» en el inicio del conductor (avisa qué le falta subir). Ruta /mi-perfil: puede subir o cambiar sus
  fotos (suya, vehículo, placa, cédula, licencia, SOAT, tecnomecánica con vencimiento), dirección, barrio, referencia, ubicación de casa,
  familiar y «Sobre mí». NO puede cambiar cédula, placa ni tipo de vehículo (los corrige el admin). Al cambiar fotos se pide
  `pedir_revision` para que la IA las revise de nuevo. Reglas: usuarios_privado permite update al dueño solo en esos campos
  (hay que PUBLICAR las reglas: `firebase deploy --only firestore:rules`).

## Promociones de lanzamiento (Carlos 2026-12-08) — config.promo, `Fidelidad.tsx`
- Conductor: al APROBARLO por primera vez se le regalan $1.500 de saldo = 5 carreras (bono_conductor; Carlos lo bajó de $2.000), solo a los primeros 50
  (cupo_bono; contador bonos_dados en config). CARRO: $3.000 de regalo (promo.bono_carro), mismo cupo de 50. Movimiento "Regalo de bienvenida (conductor N de 50)". Carlos: 20 carreras era mucho.
- Pasajero: cada 50 carreras pagadas (carreras_para_gratis; Carlos lo subió de 30) la 51 es GRATIS, vaya donde vaya (tope_gratis 0 = sin tope,
  editable). Cuentan solo terminadas ≥ 500 m y máx. 2/día con el mismo conductor (`calcularAvance`). El pasajero ve
  "12 de 50 · 24 % · le faltan 38" con barra en el inicio y al terminar. viaje.gratis = true; el conductor lo ve antes de
  aceptar. CARLOS le paga al conductor a mano: Admin → Pasajeros → Carreras gratis (Por pagar / Pagadas, WhatsApp, "Ya le pagué").

## Domicilios (Carlos 2026-12-08)
- En el inicio del pasajero, selector "Viaje | Domicilio". Domicilio (restaurantes o cualquiera): origen = dónde se RECOGE,
  destino = dónde se ENTREGA, qué se lleva, quién recibe (nombre y celular). Solo moto y motocarro, mismo precio (mínima
  $3.000 / $4.000, solo subir) y misma comisión. viaje.servicio = 'domicilio', viaje.domicilio {que_lleva, recibe_nombre,
  recibe_telefono}. Al conductor le llega igual que una carrera con etiqueta DOMICILIO; pasos: Ya llegué a recoger → Ya lo
  tengo: salir a entregar (comisión) → Entregado: terminar; puede llamar/WhatsApp a quien recibe. Los domicilios SÍ cuentan para la carrera gratis y el número 51 puede ser un domicilio gratis (Carlos).

## Saludo con bendición (Carlos 2026-12-08) — `src/componentes/Bendicion.tsx`
- La PRIMERA vez que cada usuario abre la app en el día (localStorage por usuario y fecha de Colombia): "Buenos días/tardes/
  noches, <nombre>". MUY CORTO (Carlos): pasajero "¿A dónde vas hoy? Que Dios te acompañe y te guarde hoy." (botón "Continuar"; NUNCA "¿A dónde vamos?", siempre "¿A dónde vas?"); conductor "Que Dios
  bendiga tu día. Que Dios te bendiga en cada carrera y guarde a tu familia." + un versículo cortico distinto cada día
  (Reina-Valera 1909, dominio público). El administrador no lo ve.

## Seguridad de datos (Carlos 2026-12-08)
- CELULAR fuera del perfil público: colección `telefonos/{uid}` {telefono} (solo dueño y admin). usuarios NO lleva telefono
  (regla); cuentas viejas se migran solas (`moverTelefono` al abrir la app y cuando el admin carga usuarios). vivo.usuario y
  vivo.usuarios juntan el celular. El viaje se crea SIN pasajero_telefono; el pasajero lo agrega al escoger oferta y se borra
  si el conductor suelta el viaje. Viajes: los leen pasajero, su conductor, admin y, mientras "buscando", conductores
  aprobados. Ofertas (con celular del conductor): solo ese conductor y el pasajero.
- Admin puede tener CLAVE LARGA (Ajustes → Seguridad de su cuenta, `cambiarClaveLarga`, mín. 10 con letras y números);
  en Ingreso "Administrador: entrar con clave larga". `clave()` usa "bgo-" solo si son 4 números.
- Registro: casilla obligatoria de autorización de datos (Ley 1581 de 2012) con `PoliticaDatos.tsx` (VERSION_POLITICA);
  se guarda usuarios.autorizacion_datos {version, fecha}. Texto para revisar con abogado.

## Play Store (Carlos 2026-12-09)
- App Android con Capacitor 9 (`capacitor.config.ts`, carpeta `android/`, paquete com.bosconiago.app, target SDK 37): carga
  https://bosconiago.web.app (se actualiza sola). Íconos y splash: pin amarillo sobre negro (/home/claude/herramientas/iconos.py
  los genera). Permisos SOLO: internet, ubicación, cámara, vibración, pantalla encendida.
- `.github/workflows/android.yml` arma BosconiaGo.aab (Play Store) + BosconiaGo.apk en Releases, firmadas con la LLAVE DE
  SUBIDA (secretos LLAVE_B64 y LLAVE_CLAVE, alias bosconiago; la llave la tiene Carlos, NUNCA en el repo). Sin secretos: APK de prueba + BosconiaGo-sin-firmar.aab en Releases; Claude lo baja (gh api releases/assets) y lo firma con jarsigner y la llave de /home/claude/llave-bosconiago (2026-12-09: AAB 1.3 firmado así y enviado a Carlos). versionCode = número de corrida: cada AAB nuevo sale con número mayor.
- Exigencias de Google ya hechas: borrar cuenta en la app (menú Mi cuenta → Borrar mi cuenta) y en la web
  https://bosconiago.web.app/#/borrar-cuenta (`BorrarCuenta.tsx` → `solicitudes_borrado/{uid}` → función `borrarCuenta` borra
  perfil, celular, privado, ubicación, registros únicos y la cuenta; viajes quedan sin nombre/celular). Política en
  https://bosconiago.web.app/#/politica. Imágenes de la ficha en `play-store/` (ícono 512, gráfico 1024×500).
- Falta (Carlos): cuenta de desarrollador (personal), prueba cerrada 12 personas × 14 días, formulario de Seguridad de los datos.

## Orden de trabajo acordado
1. Base (hecho). 2. Pasajero: mapa, origen y destino, ofrecer precio (hecho).
3. Conductor: solicitudes cercanas, aceptar o contraofertar, iniciar y terminar viaje (descuenta comisión) (hecho 2026-12-08).
4. Administrador: lo que falte (viajes, reportes). 5. Entregas. 6. Firebase, notificaciones con sonido, APK.

## Reglas
- Interfaz y textos en español. Pensada primero para el celular (nada que se mueva de lado).
- Íconos que correspondan con lo que representan.
