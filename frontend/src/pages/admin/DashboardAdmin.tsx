import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Layout } from '@/components/common/Layout';
import { BadgeEstado } from '@/components/common/BadgeEstado';
import { licitacionesService } from '@/services/licitaciones.service';
import api from '@/services/api';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface SolicitudResumen {
  id: number;
  estado: string;
  creadoEn: string;
  licitacion: { titulo: string; referencia: string };
  usuario: { nombre: string; concesionario?: { nombre: string } };
}

export const DashboardAdmin = () => {
  const { data: todas } = useQuery({
    queryKey: ['licitaciones-admin', 'todas'],
    queryFn: () => licitacionesService.listar({ limite: 100 }),
  });

  const { data: recientes } = useQuery({
    queryKey: ['licitaciones-admin', 'recientes'],
    queryFn: () => licitacionesService.listar({ limite: 8 }),
  });

  const { data: solicitudesPendientes } = useQuery({
    queryKey: ['solicitudes-pendientes'],
    queryFn: () =>
      api.get<{ solicitudes: SolicitudResumen[] }>('/solicitudes', { params: { estado: 'pendiente' } })
        .then(r => r.data.solicitudes),
    refetchInterval: 60_000, // refresca cada minuto
  });

  const contarPorEstado = (estado: string) =>
    todas?.datos.filter(l => l.estado === estado).length ?? 0;

  return (
    <Layout>
      <div className="space-y-8">
        {/* Cabecera */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Panel de administración</h1>
            <p className="text-gray-500 mt-1">Resumen general de la actividad en Licicar</p>
          </div>
          <Link
            to="/admin/licitaciones"
            state={{ abrirFormulario: true }}
            className="text-white font-semibold px-5 py-2.5 rounded-full text-sm transition flex items-center gap-2"
            style={{ backgroundColor: '#2eb87c', borderRadius: '999px' }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#259e6a')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#2eb87c')}
          >
            <span>+ Nueva licitación</span>
          </Link>
        </div>

        {/* Aviso solicitudes pendientes */}
        {solicitudesPendientes && solicitudesPendientes.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="text-2xl">🔔</span>
                <div>
                  <p className="font-semibold text-amber-800">
                    {solicitudesPendientes.length === 1
                      ? 'Hay 1 solicitud pendiente de revisión'
                      : `Hay ${solicitudesPendientes.length} solicitudes pendientes de revisión`}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {solicitudesPendientes.slice(0, 3).map(s => (
                      <li key={s.id} className="text-sm text-amber-700">
                        · <span className="font-medium">{s.usuario.concesionario?.nombre ?? s.usuario.nombre}</span>
                        {' — '}{s.licitacion.titulo}
                      </li>
                    ))}
                    {solicitudesPendientes.length > 3 && (
                      <li className="text-sm text-amber-600">
                        · y {solicitudesPendientes.length - 3} más...
                      </li>
                    )}
                  </ul>
                </div>
              </div>
              <Link
                to="/admin/solicitudes?estado=pendiente"
                className="flex-shrink-0 text-white font-semibold px-4 py-2 rounded-full text-sm transition"
                style={{ backgroundColor: '#d97706' }}
                onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#b45309')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = '#d97706')}
              >
                Gestionar →
              </Link>
            </div>
          </div>
        )}

        {/* Banner total */}
        <div
          className="rounded-2xl p-8 text-white flex items-center justify-between"
          style={{ backgroundColor: '#1a5c35', backgroundImage: 'none' }}
        >
          <div>
            <p className="text-green-300 text-sm mb-1">Total de licitaciones gestionadas</p>
            <p className="text-6xl font-bold">{todas?.total ?? 0}</p>
          </div>
          <div className="opacity-20 text-8xl">🚗</div>
        </div>

        {/* Tarjetas por estado */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { estado: 'disponible', etiqueta: 'Disponibles' },
            { estado: 'solicitada', etiqueta: 'Solicitadas' },
            { estado: 'en_proceso', etiqueta: 'En proceso' },
            { estado: 'presentada', etiqueta: 'Presentadas' },
            { estado: 'ganada',   etiqueta: 'Ganadas' },
            { estado: 'rechazada',  etiqueta: 'Rechazadas' },
          ].map(({ estado, etiqueta }) => (
            <Link
              key={estado}
              to={`/admin/licitaciones?estado=${estado}`}
              className="bg-white border border-gray-100 rounded-xl p-4 text-center hover:shadow-md transition group"
              style={{ borderTopWidth: '3px', borderTopColor: '#2eb87c' }}
            >
              <p className="text-3xl font-bold text-gray-800 group-hover:text-[#2eb87c] transition">
                {contarPorEstado(estado)}
              </p>
              <p className="text-xs text-gray-500 mt-1">{etiqueta}</p>
            </Link>
          ))}
        </div>

        {/* Últimas licitaciones */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">Últimas licitaciones</h2>
            <Link to="/admin/licitaciones" className="text-sm font-medium hover:underline" style={{ color: '#2eb87c' }}>
              Ver todas →
            </Link>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead className="border-b border-gray-100" style={{ backgroundColor: '#f0fdf4' }}>
                <tr>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Referencia</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Título</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Concesionario</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Estado</th>
                  <th className="text-left px-6 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">Fecha límite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recientes?.datos.map(lic => (
                  <tr key={lic.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-mono text-xs text-gray-400">{lic.referencia}</td>
                    <td className="px-6 py-4 font-medium">
                      <Link
                        to={`/admin/licitaciones/${lic.id}`}
                        className="text-gray-800 hover:underline"
                        onMouseEnter={e => (e.currentTarget.style.color = '#2eb87c')}
                        onMouseLeave={e => (e.currentTarget.style.color = '#1a1a1a')}
                      >
                        {lic.titulo}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-gray-500">{lic.concesionario.nombre}</td>
                    <td className="px-6 py-4"><BadgeEstado estado={lic.estado} /></td>
                    <td className="px-6 py-4 text-gray-500">
                      {format(new Date(lic.fechaLimite), 'dd MMM yyyy', { locale: es })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Layout>
  );
};
