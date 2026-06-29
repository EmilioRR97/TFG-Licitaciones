import api from './api';
import type { SesionUsuario, Usuario } from '@/types';

export const authService = {
  login: (email: string, contrasena: string) =>
    api.post<SesionUsuario>('/auth/login', { email, contrasena }).then(r => r.data),

  perfil: () =>
    api.get<{ usuario: Usuario }>('/auth/perfil').then(r => r.data.usuario),

  cambiarContrasena: (contrasenaActual: string, nuevaContrasena: string) =>
    api.patch('/auth/cambiar-contrasena', { contrasenaActual, nuevaContrasena }).then(r => r.data),
};
