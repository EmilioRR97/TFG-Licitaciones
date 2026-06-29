import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Layout } from '@/components/common/Layout';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { authService } from '@/services/auth.service';

const VERDE = '#2eb87c';

export const PerfilCliente = () => {
  const { usuario } = useAuth();
  const queryClient = useQueryClient();

  // Datos personales
  const [nombre, setNombre] = useState(usuario?.nombre ?? '');
  const [email, setEmail]   = useState(usuario?.email ?? '');
  const [okDatos, setOkDatos] = useState(false);
  const [errDatos, setErrDatos] = useState('');

  // Contraseña
  const [contrasenaActual, setContrasenaActual]   = useState('');
  const [nuevaContrasena, setNuevaContrasena]     = useState('');
  const [confirmarContrasena, setConfirmarContrasena] = useState('');
  const [okPass, setOkPass]   = useState(false);
  const [errPass, setErrPass] = useState('');

  const guardarDatos = useMutation({
    mutationFn: () => api.patch(`/usuarios/perfil`, { nombre, email }).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['perfil'] });
      setOkDatos(true);
      setErrDatos('');
      setTimeout(() => setOkDatos(false), 3000);
    },
    onError: () => setErrDatos('Error al guardar los datos. Inténtalo de nuevo.'),
  });

  const cambiarPass = useMutation({
    mutationFn: () => authService.cambiarContrasena(contrasenaActual, nuevaContrasena),
    onSuccess: () => {
      setContrasenaActual('');
      setNuevaContrasena('');
      setConfirmarContrasena('');
      setOkPass(true);
      setErrPass('');
      setTimeout(() => setOkPass(false), 3000);
    },
    onError: () => setErrPass('Contraseña actual incorrecta o error al cambiar.'),
  });

  const handleDatos = (e: React.FormEvent) => {
    e.preventDefault();
    setErrDatos('');
    if (!nombre.trim() || !email.trim()) { setErrDatos('El nombre y el email son obligatorios.'); return; }
    guardarDatos.mutate();
  };

  const handlePass = (e: React.FormEvent) => {
    e.preventDefault();
    setErrPass('');
    if (nuevaContrasena.length < 8) { setErrPass('La nueva contraseña debe tener al menos 8 caracteres.'); return; }
    if (nuevaContrasena !== confirmarContrasena) { setErrPass('Las contraseñas no coinciden.'); return; }
    cambiarPass.mutate();
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mi perfil</h1>
          <p className="text-gray-500 mt-1">Gestiona tus datos personales y contraseña de acceso</p>
        </div>

        {/* Info concesionario */}
        <div
          className="rounded-xl p-5 border flex items-center gap-4"
          style={{ backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}
        >
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0"
            style={{ backgroundColor: '#1a5c35' }}
          >
            {usuario?.nombre?.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-gray-800">{usuario?.nombre}</p>
            <p className="text-sm text-gray-500">{usuario?.concesionario?.nombre ?? 'Sin concesionario asignado'}</p>
            <p className="text-xs text-gray-400 mt-0.5">Cliente · {usuario?.email}</p>
          </div>
        </div>

        {/* Datos personales */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <h2 className="font-semibold text-gray-800">Datos personales</h2>
          </div>
          <form onSubmit={handleDatos} className="px-6 py-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Nombre completo</label>
              <input
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="Tu nombre completo"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="tu@email.com"
              />
            </div>

            {errDatos && (
              <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">{errDatos}</p>
            )}
            {okDatos && (
              <p className="text-green-700 text-sm bg-green-50 border border-green-200 rounded-lg px-4 py-2">
                ✓ Datos actualizados correctamente
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={guardarDatos.isPending}
                className="px-6 py-2.5 text-white font-semibold rounded-full text-sm transition disabled:opacity-60"
                style={{ backgroundColor: VERDE }}
                onMouseEnter={e => !guardarDatos.isPending && (e.currentTarget.style.backgroundColor = '#259e6a')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
              >
                {guardarDatos.isPending ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>

        {/* Cambiar contraseña */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b bg-gray-50">
            <h2 className="font-semibold text-gray-800">Cambiar contraseña</h2>
          </div>
          <form onSubmit={handlePass} className="px-6 py-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Contraseña actual</label>
              <input
                type="password"
                value={contrasenaActual}
                onChange={e => setContrasenaActual(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Nueva contraseña</label>
              <input
                type="password"
                value={nuevaContrasena}
                onChange={e => setNuevaContrasena(e.target.value)}
                required
                minLength={8}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="Mínimo 8 caracteres"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirmar nueva contraseña</label>
              <input
                type="password"
                value={confirmarContrasena}
                onChange={e => setConfirmarContrasena(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="Repite la nueva contraseña"
              />
            </div>

            {errPass && (
              <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">{errPass}</p>
            )}
            {okPass && (
              <p className="text-green-700 text-sm bg-green-50 border border-green-200 rounded-lg px-4 py-2">
                ✓ Contraseña actualizada correctamente
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={cambiarPass.isPending}
                className="px-6 py-2.5 text-white font-semibold rounded-full text-sm transition disabled:opacity-60"
                style={{ backgroundColor: VERDE }}
                onMouseEnter={e => !cambiarPass.isPending && (e.currentTarget.style.backgroundColor = '#259e6a')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
              >
                {cambiarPass.isPending ? 'Cambiando...' : 'Cambiar contraseña'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
};
