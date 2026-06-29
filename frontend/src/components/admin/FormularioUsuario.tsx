import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import type { Usuario, Concesionario, RolUsuario } from '@/types';

const VERDE = '#2eb87c';

interface Props {
  usuario?: Usuario | null;
  onCerrar: () => void;
}

export const FormularioUsuario = ({ usuario, onCerrar }: Props) => {
  const queryClient = useQueryClient();
  const esEdicion = !!usuario;

  const [nombre, setNombre]               = useState(usuario?.nombre ?? '');
  const [email, setEmail]                 = useState(usuario?.email ?? '');
  const [rol, setRol]                     = useState<RolUsuario>(usuario?.rol ?? 'cliente');
  const [concesionarioId, setConcesionarioId] = useState(usuario?.concesionario?.id?.toString() ?? '');
  const [contrasena, setContrasena]       = useState('');
  const [activo, setActivo]               = useState(usuario?.activo ?? true);
  const [error, setError]                 = useState('');

  const { data: concesionarios } = useQuery({
    queryKey: ['concesionarios'],
    queryFn: () => api.get<{ concesionarios: Concesionario[] }>('/concesionarios').then(r => r.data.concesionarios),
  });

  const crear = useMutation({
    mutationFn: (datos: Record<string, unknown>) =>
      api.post('/auth/registro', datos).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      onCerrar();
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: { mensaje?: string } } } })
        ?.response?.data?.error?.mensaje;
      setError(msg ?? 'Error al crear el usuario.');
    },
  });

  const editar = useMutation({
    mutationFn: (datos: Record<string, unknown>) =>
      api.patch(`/usuarios/${usuario!.id}`, datos).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      onCerrar();
    },
    onError: () => setError('Error al guardar los cambios.'),
  });

  const cargando = crear.isPending || editar.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!nombre.trim() || !email.trim()) {
      setError('El nombre y el email son obligatorios.');
      return;
    }
    if (!esEdicion && !contrasena) {
      setError('La contraseña es obligatoria para nuevos usuarios.');
      return;
    }
    if (rol === 'cliente' && !concesionarioId) {
      setError('Los usuarios cliente deben tener un concesionario asignado.');
      return;
    }

    const datos: Record<string, unknown> = {
      nombre: nombre.trim(),
      email: email.trim(),
      rol,
      concesionarioId: concesionarioId ? parseInt(concesionarioId) : null,
    };

    if (!esEdicion) {
      datos.contrasena = contrasena;
    } else {
      datos.activo = activo;
      if (contrasena) datos.contrasena = contrasena;
    }

    if (esEdicion) {
      editar.mutate(datos);
    } else {
      crear.mutate(datos);
    }
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50 }}
      onClick={e => e.target === e.currentTarget && onCerrar()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Cabecera */}
        <div className="flex items-center justify-between px-7 py-5 border-b">
          <h2 className="text-lg font-bold text-gray-900">
            {esEdicion ? 'Editar usuario' : 'Nuevo usuario'}
          </h2>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
        </div>

        <form onSubmit={handleSubmit} className="px-7 py-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre completo *</label>
            <input
              value={nombre}
              onChange={e => setNombre(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
              placeholder="Nombre y apellidos"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
              placeholder="usuario@empresa.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rol *</label>
            <div className="grid grid-cols-2 gap-2">
              {(['cliente', 'admin'] as RolUsuario[]).map(r => (
                <label
                  key={r}
                  className="flex items-center gap-2 border rounded-lg px-4 py-2.5 cursor-pointer transition"
                  style={{
                    borderColor: rol === r ? VERDE : '#e5e7eb',
                    backgroundColor: rol === r ? '#f0fdf4' : '#ffffff',
                  }}
                >
                  <input
                    type="radio"
                    name="rol"
                    value={r}
                    checked={rol === r}
                    onChange={() => setRol(r)}
                    className="accent-green-600"
                  />
                  <span className="text-sm font-medium capitalize">{r === 'admin' ? 'Administrador' : 'Cliente'}</span>
                </label>
              ))}
            </div>
          </div>

          {rol === 'cliente' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Concesionario *</label>
              <select
                value={concesionarioId}
                onChange={e => setConcesionarioId(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
              >
                <option value="">Selecciona un concesionario...</option>
                {concesionarios?.map(c => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {esEdicion ? 'Nueva contraseña' : 'Contraseña *'}
              {esEdicion && <span className="text-gray-400 font-normal"> (dejar vacío para no cambiar)</span>}
            </label>
            <input
              type="password"
              value={contrasena}
              onChange={e => setContrasena(e.target.value)}
              required={!esEdicion}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
              placeholder="Mínimo 8 caracteres"
              minLength={8}
            />
          </div>

          {esEdicion && (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-700">Estado de la cuenta</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {activo ? 'El usuario puede acceder a la plataforma' : 'El usuario no puede iniciar sesión'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivo(!activo)}
                className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                style={{ backgroundColor: activo ? VERDE : '#d1d5db' }}
              >
                <span
                  className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow"
                  style={{ transform: activo ? 'translateX(22px)' : 'translateX(4px)' }}
                />
              </button>
            </div>
          )}

          {error && (
            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t">
            <button
              type="button"
              onClick={onCerrar}
              className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={cargando}
              className="px-6 py-2.5 text-white font-semibold rounded-full text-sm transition disabled:opacity-60"
              style={{ backgroundColor: VERDE }}
              onMouseEnter={e => !cargando && (e.currentTarget.style.backgroundColor = '#259e6a')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
            >
              {cargando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
