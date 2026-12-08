import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import { SesionProvider } from './lib/sesion';
import App from './App';
import './estilos.css';

// Actualización automática: si hay versión nueva, la app se recarga sola con lo último.
try {
  let recargando = false;
  navigator.serviceWorker?.addEventListener('controllerchange', () => { if (!recargando) { recargando = true; window.location.reload(); } });
  registerSW({ immediate: true });
} catch { /* en vistas previas sin service worker no pasa nada */ }

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <SesionProvider>
        <App />
      </SesionProvider>
    </HashRouter>
  </StrictMode>,
);
