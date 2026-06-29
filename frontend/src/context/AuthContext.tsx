import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authService } from '@/services/auth.service';
import type { SesionUsuario, Usuario } from '@/types';

interface ContextoAuth {
  usuario: Usuario | null;
  cargando: boolean;
  login: (email: string, contrasena: string) => Promise<void>;
  logout: () => void;
  esAdmin: boolean;
  esCliente: boolean;
}

const AuthContext = createContext<ContextoAuth | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const queryClient = useQueryClient();

  // Al montar, recupera el perfil si hay token guardado
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setCargando(false);
      return;
    }
    authService.perfil()
      .then(setUsuario)
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setCargando(false));
  }, []);

  const login = async (email: string, contrasena: string) => {
    // Limpia el caché antes de cargar datos del nuevo usuario
    queryClient.clear();
    const sesion: SesionUsuario = await authService.login(email, contrasena);
    localStorage.setItem('token', sesion.token);
    const perfil = await authService.perfil();
    setUsuario(perfil);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUsuario(null);
    // Limpia todo el caché al cerrar sesión
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{
      usuario,
      cargando,
      login,
      logout,
      esAdmin: usuario?.rol === 'admin',
      esCliente: usuario?.rol === 'cliente',
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): ContextoAuth => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
};
