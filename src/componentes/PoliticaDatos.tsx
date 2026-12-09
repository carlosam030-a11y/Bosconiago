// Autorización de tratamiento de datos personales (Ley 1581 de 2012, Colombia). Texto sencillo para revisar con un abogado.
export const VERSION_POLITICA = '2026-12-08';

export default function PoliticaDatos({ completa = false }: { completa?: boolean }) {
  return (
    <div className={completa ? 'politica politica-completa' : 'politica'}>
      <p><strong>Responsable:</strong> BosconiaGo, administrado por Carlos Aguilar, Bosconia (Cesar). Contacto: WhatsApp 321 709 2902.</p>
      <p><strong>Qué datos guardamos:</strong> nombre y celular. De los conductores además: cédula y sus fotos, foto de la cara,
        dirección, barrio, ubicación de la casa (si la da), datos y fotos del vehículo y la placa, documentos opcionales
        (licencia, SOAT, tecnomecánica) y el contacto de un familiar. Mientras usa la app: ubicación, viajes, pagos y calificaciones.</p>
      <p><strong>Para qué:</strong> verificar la identidad de los conductores, conectar pasajeros con conductores, mostrar
        dónde va el vehículo durante el viaje, cobrar comisiones y recargas, atender quejas y proteger a los usuarios.</p>
      <p><strong>Quién los ve:</strong> la cédula, la dirección, los documentos y el contacto del familiar solo los ve el
        administrador. El pasajero ve del conductor: nombre, foto, vehículo, placa y calificación. El celular solo lo ven las
        dos personas de un mismo viaje mientras está activo. Una herramienta de inteligencia artificial de Google revisa las
        fotos de la cédula y de los comprobantes para evitar fraudes. No vendemos sus datos.</p>
      <p><strong>Dónde se guardan:</strong> en los servidores de Google (Firebase), con conexión cifrada.</p>
      <p><strong>Sus derechos:</strong> puede conocer, actualizar, corregir o pedir que borremos sus datos, y retirar esta
        autorización, escribiendo al contacto de arriba. También puede quejarse ante la Superintendencia de Industria y Comercio.</p>
      <p><strong>Borrar su cuenta:</strong> desde la app (menú Mi cuenta → Borrar mi cuenta) o en
        bosconiago.web.app/#/borrar-cuenta. Se borran su perfil, celular, fotos, documentos, dirección, contacto y ubicación.
        Se conserva, sin su celular, el registro de viajes, recargas y comisiones por seguridad y contabilidad.</p>
      <p><strong>Datos sensibles:</strong> la foto de la cara es un dato sensible; usted no está obligado a darla, pero sin ella
        no se puede aprobar una cuenta de conductor.</p>
    </div>
  );
}
