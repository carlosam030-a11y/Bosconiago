import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { escuchar, salir, usuarioActual, type Usuario } from './datos';

interface Sesion {
  usuario: Usuario | null;
  cargando: boolean;
  refrescar: () => Promise<void>;
  cerrar: () => void;
}

const Contexto = createContext<Sesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  const refrescar = useCallback(async () => {
    setUsuario(await usuarioActual());
    setCargando(false);
  }, []);

  useEffect(() => {
    void refrescar();
    return escuchar(() => void refrescar());
  }, [refrescar]);

  const cerrar = useCallback(() => {
    salir();
    setUsuario(null);
  }, []);

  return <Contexto.Provider value={{ usuario, cargando, refrescar, cerrar }}>{children}</Contexto.Provider>;
}

export function useSesion(): Sesion {
  const s = useContext(Contexto);
  if (!s) throw new Error('useSesion fuera de SesionProvider');
  return s;
}

// Lee datos y los vuelve a leer cada vez que algo cambia.
export function useDatos<T>(leer: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [valor, setValor] = useState<T>();
  useEffect(() => {
    let vivo = true;
    const cargar = () => void leer().then((v) => { if (vivo) setValor(v); });
    cargar();
    const quitar = escuchar(cargar);
    return () => { vivo = false; quitar(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return valor;
}
