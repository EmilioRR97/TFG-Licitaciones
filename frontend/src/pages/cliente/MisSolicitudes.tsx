import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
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
  licitacion: {
    id: number;
    referencia: string;
    titulo: string;
    estado: string;
    fechaLimite: string;
    presupuestoBase?: number;
  };
}

const etiquetaEstado: Record<EstadoSolicitud, string> = {
  pendiente:  'Pendiente de revisión por Licicar.',
  en_estudio: 'Licicar está estudiando la viabilidad.',
  viable:     'Solicitud aprobada. Licicar procederá con la presentación.',
  no_viable:  'Tras el estudio, no es viable en este momento.',
};

const colorFondo: Record<EstadoSolicitud, string> = {
  pendiente:  'bg-gray-50  border-gray-200',
  en_estudio: 'bg-amber-50 border-amber-200',
  viable:     'bg-green-50 border-green-200',
  no_viable:  'bg-red-50   border-red-200',
};

export const MisSolicitudes = () => {
  const queryClient = useQueryClient();
  const [filtro, setFiltro] = useState<EstadoSolicitud | ''>('');
  const [confirmRetirar, setConfirmRetirar] = useState<number | null>(null);

  const { data: solicitudes, isLoading } = useQuery({
    queryKey: ['mis-solicitudes', filtro],
    queryFn: () =>
      api.get<{ solicitudes: Solicitud[] }>('/solicitudes', {
        params: filtro ? { estado: filtro } : {},
      }).then(r => r.data.solicitudes),
  });

  const retirar = useMutation({
    mutationFn: (id: number) => api.delete(`/solicitudes/${id}/retirar`).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mis-solicitudes'] });
      queryClient.invalidateQueries({ queryKey: ['licitaciones'] });
      setConfirmRetirar(null);
    },
  });

  const FILTROS: { valor: EstadoSolicitud | ''; etiqueta: string }[] = [
    { valor: '',            etiqueta: 'Todas' },
    { valor: 'pendiente',   etiqueta: 'Pendiente' },
    { valor: 'en_estudio',  etiqueta: 'En estudio' },
    { valor: 'viable',      etiqueta: 'Viable' },
    { valor: 'no_viable',   etiqueta: 'No viable' },
  ];

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Cabecera */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mis solicitudes</h1>
          <p className="text-gray-500 mt-1">
            Consulta el estado de tus solicitudes de presentación a Licicar
          </p>
        </div>

        {/* Filtros por estado */}
        <div className="flex flex-wrap gap-2">
          {FILTROS.map(f => (
            <button
              key={f.valor}
              onClick={() => setFiltro(f.valor)}
              className="px-4 py-1.5 rounded-full text-sm font-medium border transition"
              style={{
                backgroundColor: filtro === f.valor ? VERDE : '#ffffff',
                borderColor:     filtro === f.valor ? VERDE : '#e5e7eb',
                color:           filtro === f.valor ? '#ffffff' : '#6b7280',
              }}
            >
              {f.etiqueta}
            </button>
          ))}
        </div>

        {/* Lista de solicitudes */}
        {isLoading ? (
          <p className="text-center py-12 text-gray-400">Cargando solicitudes...</p>
        ) : solicitudes?.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-4xl mb-3">📋</p>
            <p className="text-gray-500 font-medium">No tienes solicitudes todavía</p>
            <p className="text-gray-400 text-sm mt-1">
              Ve a <Link to="/cliente/licitaciones" className="hover:underline" style={{ color: VERDE }}>
                Licitaciones
              </Link> para solicitar una presentación
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {solicitudes?.map(s => (
              <div
                key={s.id}
                className={`rounded-xl border p-5 space-y-4 ${colorFondo[s.estado]}`}
              >
                {/* Cabecera de la tarjeta */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/cliente/licitaciones/${s.licitacion.id}`}
                      className="font-semibold text-gray-900 hover:underline block truncate"
                      style={{ color: '#1a1a1a' }}
                    >
                      {s.licitacion.titulo}
                    </Link>
                    <p className="text-xs font-mono text-gray-400 mt-0.5">{s.licitacion.referencia}</p>
                  </div>
                  <BadgeEstado estado={s.estado} tipo="solicitud" />
                </div>

                {/* Descripción del estado */}
                <p className="text-sm text-gray-600">{etiquetaEstado[s.estado]}</p>

                {/* Datos de la licitación */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-gray-400 mb-0.5">Fecha límite licitación</p>
                    <p className="font-medium text-gray-700">
                      {format(new Date(s.licitacion.fechaLimite), "d 'de' MMMM yyyy", { locale: es })}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 mb-0.5">Solicitud enviada</p>
                    <p className="font-medium text-gray-700">
                      {format(new Date(s.creadoEn), "d 'de' MMMM yyyy", { locale: es })}
                    </p>
                  </div>
                  {s.licitacion.presupuestoBase && (
                    <div>
                      <p className="text-gray-400 mb-0.5">Presupuesto base</p>
                      <p className="font-medium text-gray-700">
                        {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
                          .format(s.licitacion.presupuestoBase)}
                      </p>
                    </div>
                  )}
                </div>

                {/* Comentario enviado */}
                {s.comentario && (
                  <div className="bg-white/70 rounded-lg px-4 py-3">
                    <p className="text-xs font-medium text-gray-500 mb-1">Tu comentario:</p>
                    <p className="text-sm text-gray-700">{s.comentario}</p>
                  </div>
                )}

                {/* Respuesta de Licicar */}
                {s.respuesta && (
                  <div className="bg-white rounded-lg border px-4 py-3" style={{ borderColor: VERDE + '40' }}>
                    <p className="text-xs font-medium mb-1" style={{ color: VERDE }}>
                      Respuesta de Licicar:
                    </p>
                    <p className="text-sm text-gray-700">{s.respuesta}</p>
                  </div>
                )}

                {/* Botón retirar */}
                {['pendiente', 'en_estudio'].includes(s.estado) && (
                  <div className="border-t border-black/5 pt-3">
                    {confirmRetirar === s.id ? (
                      <div className="flex items-center gap-3">
                        <p className="text-sm text-gray-600">¿Seguro que quieres retirar esta solicitud?</p>
                        <button
                          onClick={() => retirar.mutate(s.id)}
                          disabled={retirar.isPending}
                          className="text-sm font-medium text-red-600 hover:underline disabled:opacity-60"
                        >
                          {retirar.isPending ? 'Retirando...' : 'Sí, retirar'}
                        </button>
                        <button
                          onClick={() => setConfirmRetirar(null)}
                          className="text-sm text-gray-400 hover:underline"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmRetirar(s.id)}
                        className="text-sm text-red-400 hover:text-red-600 hover:underline transition"
                      >
                        Retirar solicitud
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};
