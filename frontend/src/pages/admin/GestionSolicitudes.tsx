import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Layout } from '@/components/common/Layout';
import { BadgeEstado } from '@/components/common/BadgeEstado';
import api from '@/services/api';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { EstadoSolicitud } from '@/types';

const VERDE = '#2eb87c';

interface Solicitud {
  id: number;
  estado: EstadoSolicitud;
  comentario?: string;
  respuesta?: string;
  creadoEn: string;
  actualizadoEn: string;
  licitacion: { id: number; referencia: string; titulo: string };
  usuario: { id: number; nombre: string; email: string; concesionario?: { nombre: string } };
}

const ESTADOS_SOLICITUD: { valor: EstadoSolicitud; etiqueta: string; descripcion: string }[] = [
  { valor: 'pendiente',   etiqueta: 'Pendiente',   descripcion: 'Recibida, pendiente de revisión' },
  { valor: 'en_estudio',  etiqueta: 'En estudio',  descripcion: 'Analizando la viabilidad' },
  { valor: 'viable',      etiqueta: 'Viable',      descripcion: 'Solicitud aprobada, se procederá' },
  { valor: 'no_viable',   etiqueta: 'No viable',   descripcion: 'No es posible presentarse' },
];

export const GestionSolicitudes = () => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [filtroEstado, setFiltroEstado] = useState<EstadoSolicitud | ''>((searchParams.get('estado') as EstadoSolicitud) || '');
  const [solicitudActiva, setSolicitudActiva] = useState<Solicitud | null>(null);
  const [nuevoEstado, setNuevoEstado] = useState<EstadoSolicitud>('pendiente');
  const [respuesta, setRespuesta] = useState('');

  const { data: solicitudes, isLoading } = useQuery({
    queryKey: ['solicitudes-admin', filtroEstado],
    queryFn: () =>
      api.get<{ solicitudes: Solicitud[] }>('/solicitudes', {
        params: filtroEstado ? { estado: filtroEstado } : {},
      }).then(r => r.data.solicitudes),
  });

  const { data: todasSolicitudes } = useQuery({
    queryKey: ['solicitudes-admin', ''],
    queryFn: () =>
      api.get<{ solicitudes: Solicitud[] }>('/solicitudes').then(r => r.data.solicitudes),
  });

  const [errorGuardar, setErrorGuardar] = useState('');

  const actualizar = useMutation({
    mutationFn: ({ id, estado, respuesta }: { id: number; estado: EstadoSolicitud; respuesta: string }) =>
      api.patch(`/solicitudes/${id}`, { estado, respuesta }).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['solicitudes-admin'] });
      queryClient.invalidateQueries({ queryKey: ['licitaciones-admin'] });
      setSolicitudActiva(null);
      setErrorGuardar('');
    },
    onError: () => setErrorGuardar('Error al guardar los cambios. Inténtalo de nuevo.'),
  });

  const [confirmEliminar, setConfirmEliminar] = useState<number | null>(null);
  const eliminar = useMutation({
    mutationFn: (id: number) => api.delete(`/solicitudes/${id}`).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['solicitudes-admin'] });
      setConfirmEliminar(null);
    },
  });

  const abrirDetalle = (s: Solicitud) => {
    setSolicitudActiva(s);
    setNuevoEstado(s.estado);
    setRespuesta(s.respuesta ?? '');
  };

  const contarPorEstado = (estado: EstadoSolicitud) =>
    todasSolicitudes?.filter(s => s.estado === estado).length ?? 0;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Cabecera */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestión de solicitudes</h1>
          <p className="text-gray-500 mt-1">Revisa y gestiona las solicitudes de presentación de los concesionarios</p>
        </div>

        {/* Resumen por estado */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {ESTADOS_SOLICITUD.map(({ valor, etiqueta }) => (
            <button
              key={valor}
              onClick={() => setFiltroEstado(filtroEstado === valor ? '' : valor)}
              className="rounded-xl border p-3 text-center transition"
              style={{
                borderColor: filtroEstado === valor ? VERDE : '#e5e7eb',
                backgroundColor: filtroEstado === valor ? '#f0fdf4' : '#ffffff',
              }}
            >
              <p className="text-2xl font-bold" style={{ color: filtroEstado === valor ? VERDE : '#1f2937' }}>
                {contarPorEstado(valor)}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">{etiqueta}</p>
            </button>
          ))}
        </div>

        {/* Filtro activo */}
        {filtroEstado && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Filtrando por:</span>
            <BadgeEstado estado={filtroEstado} tipo="solicitud" />
            <button
              onClick={() => setFiltroEstado('')}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              × Quitar filtro
            </button>
          </div>
        )}

        {/* Tabla de solicitudes */}
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
          {isLoading ? (
            <p className="text-center py-12 text-gray-400">Cargando solicitudes...</p>
          ) : solicitudes?.length === 0 ? (
            <p className="text-center py-12 text-gray-400">No hay solicitudes.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100" style={{ backgroundColor: '#f0fdf4' }}>
                <tr>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Concesionario</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Licitación</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Estado</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Recibida</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Comentario</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {solicitudes?.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">{s.usuario.nombre}</p>
                      <p className="text-xs text-gray-400">{s.usuario.concesionario?.nombre ?? s.usuario.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800 max-w-xs truncate">{s.licitacion.titulo}</p>
                      <p className="text-xs font-mono text-gray-400">{s.licitacion.referencia}</p>
                    </td>
                    <td className="px-5 py-4">
                      <BadgeEstado estado={s.estado} tipo="solicitud" />
                    </td>
                    <td className="px-5 py-4 text-gray-500 text-xs whitespace-nowrap">
                      {format(new Date(s.creadoEn), "dd MMM yyyy", { locale: es })}
                    </td>
                    <td className="px-5 py-4 text-gray-500 text-xs max-w-xs truncate">
                      {s.comentario ?? '—'}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => abrirDetalle(s)}
                          className="text-xs font-medium hover:underline"
                          style={{ color: VERDE }}
                        >
                          Gestionar
                        </button>
                        {confirmEliminar === s.id ? (
                          <span className="flex gap-1">
                            <button
                              onClick={() => eliminar.mutate(s.id)}
                              className="text-red-600 text-xs font-medium hover:underline"
                            >
                              Confirmar
                            </button>
                            <span className="text-gray-300">·</span>
                            <button
                              onClick={() => setConfirmEliminar(null)}
                              className="text-gray-400 text-xs hover:underline"
                            >
                              Cancelar
                            </button>
                          </span>
                        ) : (
                          <button
                            onClick={() => setConfirmEliminar(s.id)}
                            className="text-xs text-red-400 hover:text-red-600 hover:underline"
                          >
                            Eliminar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal de gestión */}
      {solicitudActiva && (
        <div
          className="fixed inset-0 flex items-center justify-center px-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50 }}
          onClick={e => e.target === e.currentTarget && setSolicitudActiva(null)}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
            {/* Cabecera modal */}
            <div className="flex items-center justify-between px-7 py-5 border-b">
              <h2 className="text-lg font-bold text-gray-900">Gestionar solicitud</h2>
              <button onClick={() => setSolicitudActiva(null)} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
            </div>

            <div className="px-7 py-5 space-y-5">
              {/* Info solicitud */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Concesionario</span>
                  <span className="font-medium">{solicitudActiva.usuario.nombre}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Licitación</span>
                  <span className="font-medium text-right max-w-xs truncate">{solicitudActiva.licitacion.titulo}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Estado actual</span>
                  <BadgeEstado estado={solicitudActiva.estado} tipo="solicitud" />
                </div>
                {solicitudActiva.comentario && (
                  <div>
                    <p className="text-gray-500 mb-1">Comentario del cliente:</p>
                    <p className="text-gray-700 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs">
                      {solicitudActiva.comentario}
                    </p>
                  </div>
                )}
              </div>

              {/* Cambiar estado */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Cambiar estado</label>
                <div className="grid grid-cols-1 gap-2">
                  {ESTADOS_SOLICITUD.map(({ valor, etiqueta, descripcion }) => (
                    <label
                      key={valor}
                      className="flex items-center gap-3 border rounded-xl px-4 py-3 cursor-pointer transition"
                      style={{
                        borderColor: nuevoEstado === valor ? VERDE : '#e5e7eb',
                        backgroundColor: nuevoEstado === valor ? '#f0fdf4' : '#ffffff',
                      }}
                    >
                      <input
                        type="radio"
                        name="estado"
                        value={valor}
                        checked={nuevoEstado === valor}
                        onChange={() => setNuevoEstado(valor)}
                        className="accent-green-600"
                      />
                      <div>
                        <p className="text-sm font-medium text-gray-800">{etiqueta}</p>
                        <p className="text-xs text-gray-400">{descripcion}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Respuesta al cliente */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Respuesta al cliente <span className="text-gray-400 font-normal">(opcional)</span>
                </label>
                <textarea
                  value={respuesta}
                  onChange={e => setRespuesta(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none resize-none"
                  placeholder="Mensaje que verá el concesionario sobre su solicitud..."
                />
              </div>
            </div>

            {errorGuardar && (
              <p className="mx-7 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">{errorGuardar}</p>
            )}

            {/* Botones */}
            <div className="flex justify-end gap-3 px-7 py-5 border-t">
              <button
                onClick={() => setSolicitudActiva(null)}
                className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
              >
                Cancelar
              </button>
              <button
                onClick={() => actualizar.mutate({ id: solicitudActiva.id, estado: nuevoEstado, respuesta })}
                disabled={actualizar.isPending}
                className="px-6 py-2.5 text-white font-semibold rounded-full text-sm transition disabled:opacity-60"
                style={{ backgroundColor: VERDE }}
                onMouseEnter={e => !actualizar.isPending && (e.currentTarget.style.backgroundColor = '#259e6a')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
              >
                {actualizar.isPending ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};
