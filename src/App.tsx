import { Navigate, Route, Routes } from 'react-router-dom';
import { useSesion } from './lib/sesion';
import Ingreso from './pages/Ingreso';
import Registro from './pages/Registro';
import PasajeroInicio from './pages/PasajeroInicio';
import ConductorInicio from './pages/ConductorInicio';
import AdminInicio from './pages/AdminInicio';

export default function App() {
  const { usuario, cargando } = useSesion();

  if (cargando) return <div className="pantalla-centro"><div className="spinner" /></div>;

  if (!usuario) {
    return (
      <Routes>
        <Route path="/registro" element={<Registro />} />
        <Route path="*" element={<Ingreso />} />
      </Routes>
    );
  }

  // Cada perfil entra directo a su inicio.
  const inicio = usuario.rol === 'admin' ? <AdminInicio /> : usuario.rol === 'conductor' ? <ConductorInicio /> : <PasajeroInicio />;
  return (
    <Routes>
      <Route path="/" element={inicio} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
