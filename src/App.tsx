import { Navigate, Route, Routes } from 'react-router-dom';
import { useSesion } from './lib/sesion';
import Ingreso from './pages/Ingreso';
import Registro from './pages/Registro';
import PasajeroInicio from './pages/PasajeroInicio';
import ConductorInicio from './pages/ConductorInicio';
import MiPerfil from './pages/MiPerfil';
import AdminInicio from './pages/AdminInicio';
import BorrarCuenta from './pages/BorrarCuenta';
import Politica from './pages/Politica';
import Bendicion from './componentes/Bendicion';

export default function App() {
  const { usuario, cargando } = useSesion();

  if (cargando) return <div className="pantalla-centro"><div className="spinner" /></div>;

  if (!usuario) {
    return (
      <Routes>
        <Route path="/registro" element={<Registro />} />
        <Route path="/borrar-cuenta" element={<BorrarCuenta />} />
        <Route path="/politica" element={<Politica />} />
        <Route path="*" element={<Ingreso />} />
      </Routes>
    );
  }

  // Cada perfil entra directo a su inicio.
  const inicio = usuario.rol === 'admin' ? <AdminInicio /> : usuario.rol === 'conductor' ? <ConductorInicio /> : <PasajeroInicio />;
  return (
    <>
      <Routes>
        <Route path="/" element={inicio} />
        {usuario.rol === 'conductor' && <Route path="/mi-perfil" element={<MiPerfil />} />}
        <Route path="/borrar-cuenta" element={<BorrarCuenta />} />
        <Route path="/politica" element={<Politica />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Bendicion key={usuario.id} usuarioId={usuario.id} nombre={usuario.nombre} rol={usuario.rol} />
    </>
  );
}
