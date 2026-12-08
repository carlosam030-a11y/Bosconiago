# BosconiaGo

App de viajes (tipo inDrive / Uber) SOLO para Bosconia, Cesar: moto, motocarro y carro, con regateo (el pasajero ofrece
el precio y el conductor acepta o contraoferta). Más adelante también entregas de paquetes.
El dueño y administrador es Carlos. No programa: explícale en español sencillo, paso a paso, sin jerga.

## Negocio (decisiones de Carlos)
- Carlos cobra una COMISIÓN FIJA por carrera, descontada del SALDO PREPAGO del conductor (lo recarga el administrador).
  Conductor con saldo menor a la comisión no puede conectarse.
- Parte legal: se estructura como las plataformas grandes (DiDi/Uber): viaje = arrendamiento de vehículo con conductor, más entregas.
- Se lanza con viajes de personas desde el principio (no solo entregas).

## Cómo se arma (igual que la plataforma de mantenimiento de Carlos)
React 18 + Vite + TypeScript, PWA (vite-plugin-pwa), HashRouter, lucide-react. Después: Capacitor para la APK que se
actualiza sola, Firebase (Auth + Firestore + Hosting) y publicación automática con GitHub Actions.
- `npm run dev` para probar, `npm run build` para compilar. Antes de cada commit: `npm run build` sin errores.
- Todo se guarda directo en `main`.

## Datos — `src/lib/datos.ts`
- HOY no hay Firebase (Carlos va a crear una cuenta de Firebase nueva para esta app). Todo se guarda en el teléfono
  (localStorage "bosconiago:datos"). Cuando exista Firebase, SOLO se reemplaza datos.ts; las pantallas no cambian.
- Colecciones futuras: `usuarios` (nombre, telefono, rol pasajero|conductor|admin, creado; conductor: vehiculo{tipo,placa,
  marca,color}, estado_conductor pendiente|aprobado|rechazado|suspendido, saldo, en_linea, motivo_estado),
  `movimientos_saldo` (conductor_id, tipo recarga|comision|ajuste, valor, saldo_despues, fecha, por, nota),
  `config/general` (comision_fija, por defecto 1000).
- Ingreso con celular (10 dígitos) + clave de 4 números. Administrador de prueba: 3000000000 / 1234.

## Pantallas
- Ingreso y Registro (pasajero o conductor; el conductor registra su vehículo y queda "en revisión").
- Pasajero (`PasajeroInicio.tsx`): escoger moto/motocarro/carro. Falta: mapa, origen/destino, oferta de precio.
- Conductor (`ConductorInicio.tsx`): estado de la cuenta, saldo, conectarse/desconectarse, movimientos de saldo.
- Administrador (`AdminInicio.tsx`): indicadores, conductores (aprobar, rechazar/suspender con motivo, recargar saldo,
  WhatsApp), pasajeros, ajustes (comisión fija).

## Orden de trabajo acordado
1. Base (hecho). 2. Pasajero: mapa de Bosconia (OpenStreetMap/Leaflet, gratis), origen y destino, ofrecer precio.
3. Conductor: solicitudes cercanas, aceptar o contraofertar, iniciar y terminar viaje (descuenta comisión).
4. Administrador: lo que falte (viajes, reportes). 5. Entregas. 6. Firebase, notificaciones con sonido, APK.

## Reglas
- Interfaz y textos en español. Pensada primero para el celular (nada que se mueva de lado).
- Íconos que correspondan con lo que representan.
