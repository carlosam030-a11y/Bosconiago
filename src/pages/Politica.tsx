// Política de datos en su propia dirección (https://bosconiago.web.app/#/politica) para la ficha de Google Play.
import { Link } from 'react-router-dom';
import PoliticaDatos from '../componentes/PoliticaDatos';
import { Barra } from '../componentes/Comunes';

export default function Politica() {
  return (
    <div className="pantalla">
      <Barra />
      <main className="contenido">
        <h1 className="saludo">Política de datos personales</h1>
        <section className="tarjeta"><PoliticaDatos completa /></section>
        <Link to="/borrar-cuenta" className="boton boton-gris">Cómo borrar mi cuenta</Link>
        <Link to="/" className="boton boton-secundario">Volver</Link>
      </main>
    </div>
  );
}
