import { useQuery } from '@tanstack/react-query';
import { Layout } from '@/components/common/Layout';
import { licitacionesService } from '@/services/licitaciones.service';
import api from '@/services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  LineChart, Line,
} from 'recharts';
import { format, subMonths, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';

const VERDE       = '#2eb87c';
const VERDE_OSC   = '#1a5c35';
const COLORES_PIE = ['#6b7280', '#f59e0b', '#2eb87c', '#ef4444', '#3b82f6'];

const ETIQUETAS_LICITACION: Record<string, string> = {
  disponible: 'Disponible',
  solicitada: 'Solicitada',
  en_proceso: 'En proceso',
  presentada: 'Presentada',
  ganada:   'Aceptada',
  rechazada:  'Rechazada',
};

const COLORES_LICITACION: Record<string, string> = {
  disponible: '#2eb87c',
  solicitada: '#3b82f6',
  en_proceso: '#f59e0b',
  presentada: '#8b5cf6',
  ganada:   '#1a5c35',
  rechazada:  '#ef4444',
};

const ETIQUETAS_SOLICITUD: Record<string, string> = {
  pendiente:  'Pendiente',
  en_estudio: 'En estudio',
  viable:     'Viable',
  no_viable:  'No viable',
  en_proceso: 'En proceso',
};

interface SolicitudResumen {
  id: number;
  estado: string;
  creadoEn: string;
  licitacion: { titulo: string };
  usuario: { nombre: string };
}

// Tooltip personalizado
const TooltipPersonalizado = ({ active, payload, label }: {
  active?: boolean;
  payload?: { value: number; name: string; color: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-lg px-4 py-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: <span className="font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  );
};

export const EstadisticasAdmin = () => {
  const { data: todasLic } = useQuery({
    queryKey: ['licitaciones-admin', 'estadisticas'],
    queryFn: () => licitacionesService.listar({ limite: 500 }),
  });

  const { data: todasSol } = useQuery({
    queryKey: ['solicitudes-estadisticas'],
    queryFn: () => api.get<{ solicitudes: SolicitudResumen[] }>('/solicitudes').then(r => r.data.solicitudes),
  });

  // Datos: licitaciones por estado
  const datosEstadoLic = Object.entries(ETIQUETAS_LICITACION).map(([estado, etiqueta]) => ({
    estado: etiqueta,
    total: todasLic?.datos.filter(l => l.estado === estado).length ?? 0,
    color: COLORES_LICITACION[estado],
  })).filter(d => d.total > 0);

  // Datos: solicitudes por estado (para tarta)
  const datosEstadoSol = Object.entries(ETIQUETAS_SOLICITUD).map(([estado, etiqueta]) => ({
    name:  etiqueta,
    value: todasSol?.filter(s => s.estado === estado).length ?? 0,
  })).filter(d => d.value > 0);

  // Datos: evolución por mes (últimos 6 meses)
  const meses = Array.from({ length: 6 }, (_, i) => {
    const fecha = startOfMonth(subMonths(new Date(), 5 - i));
    return {
      mes: format(fecha, 'MMM yy', { locale: es }),
      fecha,
    };
  });

  const datosEvolucion = meses.map(({ mes, fecha }) => {
    const siguiente = startOfMonth(subMonths(new Date(), 5 - meses.indexOf({ mes, fecha })));
    return {
      mes,
      licitaciones: todasLic?.datos.filter(l => {
        const d = new Date(l.creadoEn ?? l.fechaLimite);
        return d >= fecha && d < subMonths(fecha, -1);
      }).length ?? 0,
      solicitudes: todasSol?.filter(s => {
        const d = new Date(s.creadoEn);
        return d >= fecha && d < subMonths(fecha, -1);
      }).length ?? 0,
    };
  });

  const totalLic = todasLic?.total ?? 0;
  const totalSol = todasSol?.length ?? 0;
  const tasaExito = totalLic > 0
    ? Math.round(((todasLic?.datos.filter(l => l.estado === 'ganada').length ?? 0) / totalLic) * 100)
    : 0;
  const pendientes = todasSol?.filter(s => s.estado === 'pendiente').length ?? 0;

  return (
    <Layout>
      <div className="space-y-8">
        {/* Cabecera */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Estadísticas</h1>
          <p className="text-gray-500 mt-1">Resumen de la actividad en la plataforma</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { etiqueta: 'Total licitaciones',    valor: totalLic,   color: VERDE_OSC },
            { etiqueta: 'Total solicitudes',      valor: totalSol,   color: VERDE },
            { etiqueta: 'Tasa de éxito',          valor: `${tasaExito}%`, color: '#6366f1' },
            { etiqueta: 'Solicitudes pendientes', valor: pendientes, color: '#f59e0b' },
          ].map(({ etiqueta, valor, color }) => (
            <div key={etiqueta} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm"
              style={{ borderTopWidth: '3px', borderTopColor: color }}>
              <p className="text-xs text-gray-500 font-medium">{etiqueta}</p>
              <p className="text-4xl font-bold mt-1" style={{ color }}>{valor}</p>
            </div>
          ))}
        </div>

        {/* Gráficos fila 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Barras — licitaciones por estado */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold text-gray-800 mb-6">Licitaciones por estado</h2>
            {datosEstadoLic.length === 0 ? (
              <p className="text-center text-gray-400 py-12 text-sm">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={datosEstadoLic} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="estado" tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} allowDecimals={false} />
                  <Tooltip content={<TooltipPersonalizado />} />
                  <Bar dataKey="total" name="Licitaciones" radius={[6, 6, 0, 0]}>
                    {datosEstadoLic.map((d, i) => (
                      <Cell key={i} fill={d.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Tarta — solicitudes por estado */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h2 className="font-semibold text-gray-800 mb-6">Solicitudes por estado</h2>
            {datosEstadoSol.length === 0 ? (
              <p className="text-center text-gray-400 py-12 text-sm">Sin datos</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={datosEstadoSol}
                    cx="50%"
                    cy="45%"
                    outerRadius={90}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {datosEstadoSol.map((_, i) => (
                      <Cell key={i} fill={COLORES_PIE[i % COLORES_PIE.length]} />
                    ))}
                  </Pie>
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                  <Tooltip formatter={(v: number) => [`${v} solicitudes`]} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Gráfico líneas — evolución mensual */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-semibold text-gray-800 mb-6">Evolución mensual (últimos 6 meses)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={datosEvolucion} margin={{ top: 0, right: 20, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#6b7280' }} />
              <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} allowDecimals={false} />
              <Tooltip content={<TooltipPersonalizado />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="licitaciones"
                name="Licitaciones"
                stroke={VERDE_OSC}
                strokeWidth={2.5}
                dot={{ r: 4, fill: VERDE_OSC }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="solicitudes"
                name="Solicitudes"
                stroke={VERDE}
                strokeWidth={2.5}
                dot={{ r: 4, fill: VERDE }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Layout>
  );
};
