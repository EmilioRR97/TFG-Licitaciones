import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Layout } from '@/components/common/Layout';
import { BadgeEstado } from '@/components/common/BadgeEstado';
import { SeccionDocumentos } from '@/components/common/SeccionDocumentos';
import { licitacionesService } from '@/services/licitaciones.service';
import api from '@/services/api';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { SolicitudParticipacion } from '@/types';

const etiquetaEstadoSolicitud: Record<string, string> = {
  pendiente:  'Tu solicitud está pendiente de revisión por Licicar.',
  en_estudio: 'Licicar está estudiando la viabilidad de tu solicitud.',
  viable:     'Tu solicitud ha sido valorada como viable. Licicar procederá con la presentación.',
  no_viable:  'Tras el estudio, Licicar ha determinado que la solicitud no es viable en este momento.',
};

export const DetalleLicitacionCliente = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [comentario, setComentario] = useState('');
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [enviada, setEnviada] = useState(false);

  const { data: licitacion, isLoading } = useQuery({
    queryKey: ['licitacion', id],
    queryFn: () => licitacionesService.obtener(Number(id)),
  });

  // Comprueba si el usuario ya tiene una solicitud para esta licitación
  const { data: miSolicitud, isLoading: cargandoSolicitud } = useQuery({
    queryKey: ['mi-solicitud', id],
    queryFn: () =>
      api.get<{ solicitud: SolicitudParticipacion | null }>(`/licitaciones/${id}/mi-solicitud`)
        .then(r => r.data.solicitud),
    enabled: !!id,
  });

  const solicitar = useMutation({
    mutationFn: () => licitacionesService.solicitarParticipacion(Number(id), comentario),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licitacion', id] });
      queryClient.invalidateQueries({ queryKey: ['mi-solicitud', id] });
      queryClient.invalidateQueries({ queryKey: ['licitaciones'] });
      queryClient.refetchQueries({ queryKey: ['licitacion', id] });
      setMostrarFormulario(false);
      setComentario('');
      setEnviada(true);
    },
  });

  const [confirmRetirar, setConfirmRetirar] = useState(false);
  const retirar = useMutation({
    mutationFn: () => api.delete(`/solicitudes/${miSolicitud!.id}/retirar`).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licitacion', id] });
      queryClient.invalidateQueries({ queryKey: ['mi-solicitud', id] });
      queryClient.refetchQueries({ queryKey: ['licitacion', id] });
      setConfirmRetirar(false);
      setEnviada(false);
    },
  });

  if (isLoading) return <Layout><p className="text-center py-20 text-gray-400">Cargando...</p></Layout>;
  if (!licitacion) return <Layout><p className="text-center py-20 text-gray-400">Licitación no encontrada.</p></Layout>;

  const fmt = (fecha: string) => format(new Date(fecha), "d 'de' MMMM yyyy", { locale: es });
  const fmtEuro = (n: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n);

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Cabecera */}
        <div>
          <Link to="/cliente/licitaciones" className="text-sm text-blue-600 hover:underline">
            ← Volver a licitaciones
          </Link>
          <div className="mt-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-gray-400 mb-1">{licitacion.referencia}</p>
              <h1 className="text-2xl font-bold text-gray-900">{licitacion.titulo}</h1>
              <p className="text-sm text-gray-500 mt-1">{licitacion.concesionario.nombre}</p>
            </div>
            <BadgeEstado estado={licitacion.estado} />
          </div>
        </div>

        {/* Datos principales */}
        <div className="bg-white rounded-xl border p-6 grid grid-cols-2 gap-4 text-sm">
          <Dato etiqueta="Fecha límite" valor={fmt(licitacion.fechaLimite)} />
          {licitacion.fechaPublicacion && <Dato etiqueta="Publicada el" valor={fmt(licitacion.fechaPublicacion)} />}
          {licitacion.presupuestoBase && <Dato etiqueta="Presupuesto base" valor={fmtEuro(licitacion.presupuestoBase)} />}
          {licitacion.fechaAdjudicacion && <Dato etiqueta="Adjudicada el" valor={fmt(licitacion.fechaAdjudicacion)} />}
        </div>

        {/* Descripción */}
        {licitacion.descripcion && (
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold text-gray-800 mb-2">Descripción</h2>
            <p className="text-sm text-gray-600 whitespace-pre-line">{licitacion.descripcion}</p>
          </div>
        )}

        {/* Vehículos */}
        {licitacion.vehiculos && licitacion.vehiculos.length > 0 && (
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold text-gray-800 mb-4">Vehículos requeridos</h2>
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr className="text-left text-gray-500">
                  <th className="pb-2 pr-4">Marca / Modelo</th>
                  <th className="pb-2 pr-4">Versión</th>
                  <th className="pb-2 pr-4 text-right">Cantidad</th>
                  <th className="pb-2 text-right">P. unitario</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {licitacion.vehiculos.map(v => (
                  <tr key={v.id}>
                    <td className="py-2 pr-4 font-medium">{v.marca} {v.modelo}</td>
                    <td className="py-2 pr-4 text-gray-500">{v.version ?? '—'}</td>
                    <td className="py-2 pr-4 text-right">{v.cantidad}</td>
                    <td className="py-2 text-right">{v.precioUnitario ? fmtEuro(v.precioUnitario) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Documentos */}
        <SeccionDocumentos
          licitacionId={licitacion.id}
          puedeAdjuntar={!!miSolicitud && miSolicitud.estado === 'viable'}
        />

        {/* Sección de solicitud — visible si está disponible O si el usuario ya tiene solicitud */}
        {(licitacion.estado === 'disponible' || miSolicitud) && !cargandoSolicitud && (
          <div
            className="rounded-xl p-6 border"
            style={{ backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}
          >
            <h2 className="font-semibold mb-1" style={{ color: '#1a5c35' }}>
              Solicitar presentación a Licicar
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Solicita que Licicar gestione y presente esta licitación en nombre de tu concesionario.
            </p>

            {/* Solicitud ya existente */}
            {miSolicitud && !enviada ? (
              <div className="bg-white border border-green-200 rounded-xl px-5 py-4 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">📋</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-gray-800">Solicitud enviada</p>
                      <BadgeEstado estado={miSolicitud.estado} tipo="solicitud" />
                    </div>
                    <p className="text-sm text-gray-600">
                      {etiquetaEstadoSolicitud[miSolicitud.estado]}
                    </p>
                    {miSolicitud.respuesta && (
                      <div className="mt-2 bg-gray-50 rounded-lg px-3 py-2">
                        <p className="text-xs font-medium text-gray-500 mb-0.5">Respuesta de Licicar:</p>
                        <p className="text-sm text-gray-700">{miSolicitud.respuesta}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Botón retirar — solo si está pendiente o en estudio */}
                {['pendiente', 'en_estudio'].includes(miSolicitud.estado) && (
                  <div className="border-t pt-3">
                    {!confirmRetirar ? (
                      <button
                        onClick={() => setConfirmRetirar(true)}
                        className="text-sm text-red-500 hover:text-red-700 hover:underline transition"
                      >
                        Retirar solicitud
                      </button>
                    ) : (
                      <div className="flex items-center gap-3">
                        <p className="text-sm text-gray-600">¿Seguro que quieres retirar la solicitud?</p>
                        <button
                          onClick={() => retirar.mutate()}
                          disabled={retirar.isPending}
                          className="text-sm font-medium text-red-600 hover:underline disabled:opacity-60"
                        >
                          {retirar.isPending ? 'Retirando...' : 'Sí, retirar'}
                        </button>
                        <button
                          onClick={() => setConfirmRetirar(false)}
                          className="text-sm text-gray-400 hover:underline"
                        >
                          Cancelar
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : enviada ? (
              <div className="flex items-start gap-3 bg-white border border-green-200 rounded-xl px-5 py-4">
                <span className="text-2xl">✅</span>
                <div>
                  <p className="font-semibold text-green-800">Solicitud enviada correctamente</p>
                  <p className="text-sm text-green-700 mt-0.5">
                    Licicar ha recibido tu solicitud y la revisará en breve. Podrás consultar el estado en <strong>Mis solicitudes</strong>.
                  </p>
                </div>
              </div>
            ) : !mostrarFormulario ? (
              <button
                onClick={() => setMostrarFormulario(true)}
                className="text-white font-semibold px-6 py-2.5 rounded-full text-sm transition"
                style={{ backgroundColor: '#2eb87c' }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#259e6a')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#2eb87c')}
              >
                Solicitar presentación →
              </button>
            ) : (
              <form
                onSubmit={e => { e.preventDefault(); solicitar.mutate(); }}
                className="space-y-3"
              >
                <textarea
                  value={comentario}
                  onChange={e => setComentario(e.target.value)}
                  placeholder="Comentario opcional: disponibilidad de stock, experiencia previa, condiciones especiales..."
                  rows={3}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none resize-none"
                />
                <div className="flex gap-3">
                  <button
                    type="submit"
                    disabled={solicitar.isPending}
                    className="text-white font-semibold px-6 py-2.5 rounded-full text-sm disabled:opacity-60 transition"
                    style={{ backgroundColor: '#2eb87c' }}
                    onMouseEnter={e => !solicitar.isPending && (e.currentTarget.style.backgroundColor = '#259e6a')}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#2eb87c')}
                  >
                    {solicitar.isPending ? 'Enviando...' : 'Enviar solicitud'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarFormulario(false)}
                    className="px-5 py-2.5 rounded-full text-sm border border-gray-300 hover:bg-white transition"
                  >
                    Cancelar
                  </button>
                </div>
                {solicitar.isError && (
                  <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">
                    Error al enviar la solicitud. Inténtalo de nuevo.
                  </p>
                )}
              </form>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

const Dato = ({ etiqueta, valor }: { etiqueta: string; valor: string }) => (
  <div>
    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-0.5">{etiqueta}</p>
    <p className="text-gray-800 font-semibold">{valor}</p>
  </div>
);
