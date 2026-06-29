import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import type { Licitacion, Concesionario, EstadoLicitacion, VehiculoLicitacion } from '@/types';

const VERDE = '#2eb87c';

interface Props {
  licitacion?: Licitacion | null; // null = crear nueva
  onCerrar: () => void;
}

const ESTADOS: { valor: EstadoLicitacion; etiqueta: string }[] = [
  { valor: 'disponible',  etiqueta: 'Disponible' },
  { valor: 'solicitada',  etiqueta: 'Solicitada' },
  { valor: 'en_proceso',  etiqueta: 'En proceso' },
  { valor: 'presentada',  etiqueta: 'Presentada' },
  { valor: 'ganada',    etiqueta: 'Ganada' },
  { valor: 'rechazada',   etiqueta: 'Rechazada' },
];

const TIPOS_DOC = [
  { valor: 'pliego_condiciones',           etiqueta: 'Pliego de condiciones' },
  { valor: 'oferta_tecnica',               etiqueta: 'Oferta técnica' },
  { valor: 'oferta_economica',             etiqueta: 'Oferta económica' },
  { valor: 'documentacion_administrativa', etiqueta: 'Doc. administrativa' },
  { valor: 'otro',                         etiqueta: 'Otro' },
];

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

interface DocPendiente { archivo: File; nombre: string; tipo: string }

interface VehiculoForm {
  id?: number;
  marca: string;
  modelo: string;
  version: string;
  cantidad: number;
  precioUnitario: string;
}

const vehiculoVacio = (): VehiculoForm => ({
  marca: '', modelo: '', version: '', cantidad: 1, precioUnitario: '',
});

export const FormularioLicitacion = ({ licitacion, onCerrar }: Props) => {
  const queryClient = useQueryClient();
  const esEdicion = !!licitacion;

  const [titulo, setTitulo]                   = useState(licitacion?.titulo ?? '');
  const [referencia, setReferencia]           = useState(licitacion?.referencia ?? '');
  const [descripcion, setDescripcion]         = useState(licitacion?.descripcion ?? '');
  const [estado, setEstado]                   = useState<EstadoLicitacion>(licitacion?.estado ?? 'disponible');
  const [concesionarioId, setConcesionarioId] = useState(licitacion?.concesionario?.id?.toString() ?? '');
  // Filtros de destinatario (solo en creación)
  const [filtroCiudad, setFiltroCiudad]       = useState('');
  const [destinatario, setDestinatario]       = useState<'todos' | 'uno'>('uno');
  const [fechaLimite, setFechaLimite]         = useState(
    licitacion?.fechaLimite ? licitacion.fechaLimite.split('T')[0] : ''
  );
  const [fechaPublicacion, setFechaPublicacion] = useState(
    licitacion?.fechaPublicacion ? licitacion.fechaPublicacion.split('T')[0] : ''
  );
  const [presupuesto, setPresupuesto]         = useState(licitacion?.presupuestoBase?.toString() ?? '');
  const [observaciones, setObservaciones]     = useState(licitacion?.observaciones ?? '');
  const [vehiculos, setVehiculos]             = useState<VehiculoForm[]>(
    licitacion?.vehiculos?.length
      ? licitacion.vehiculos.map(v => ({
          id: v.id,
          marca: v.marca,
          modelo: v.modelo,
          version: v.version ?? '',
          cantidad: v.cantidad,
          precioUnitario: v.precioUnitario?.toString() ?? '',
        }))
      : [vehiculoVacio()]
  );
  const [error, setError] = useState('');
  const [docsPendientes, setDocsPendientes] = useState<DocPendiente[]>([]);
  const docInputRef = useRef<HTMLInputElement>(null);

  const subirDocumentos = async (licitacionId: number) => {
    for (const doc of docsPendientes) {
      const fd = new FormData();
      fd.append('archivo', doc.archivo);
      fd.append('nombre', doc.nombre || doc.archivo.name);
      fd.append('tipo', doc.tipo);
      await api.post(`/documentos/licitacion/${licitacionId}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
  };

  // Cargar concesionarios
  const { data: concesionarios } = useQuery({
    queryKey: ['concesionarios'],
    queryFn: () => api.get<{ concesionarios: Concesionario[] }>('/concesionarios').then(r => r.data.concesionarios),
  });

  // Ciudades únicas para el filtro
  const ciudades = [...new Set((concesionarios ?? []).map(c => c.ciudad).filter(Boolean))].sort() as string[];

  // Concesionarios filtrados por ciudad (activos)
  const concesionariosFiltrados = (concesionarios ?? []).filter(c =>
    c.activo && (!filtroCiudad || c.ciudad === filtroCiudad)
  );

  const crear = useMutation({
    mutationFn: (datos: Record<string, unknown>) =>
      api.post('/licitaciones', datos).then(r => r.data),
    onSuccess: async (data) => {
      if (docsPendientes.length > 0) await subirDocumentos(data.licitacion.id);
      queryClient.invalidateQueries({ queryKey: ['licitaciones-admin'] });
      onCerrar();
    },
    onError: () => setError('Error al crear la licitación. Revisa los datos.'),
  });

  const editar = useMutation({
    mutationFn: (datos: Record<string, unknown>) =>
      api.patch(`/licitaciones/${licitacion!.id}`, datos).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['licitaciones-admin'] });
      queryClient.invalidateQueries({ queryKey: ['licitacion-admin'] });
      onCerrar();
    },
    onError: () => setError('Error al guardar los cambios.'),
  });

  const crearLote = useMutation({
    mutationFn: (datos: Record<string, unknown>) =>
      api.post('/licitaciones/lote', datos).then(r => r.data),
    onSuccess: async (data) => {
      if (docsPendientes.length > 0) {
        for (const lic of data.licitaciones) {
          await subirDocumentos(lic.id);
        }
      }
      queryClient.invalidateQueries({ queryKey: ['licitaciones-admin'] });
      onCerrar();
    },
    onError: () => setError('Error al crear las licitaciones.'),
  });

  const cargando = crear.isPending || editar.isPending || crearLote.isPending;

  const buildVehiculos = () =>
    vehiculos
      .filter(v => v.marca && v.modelo)
      .map(v => ({
        ...(v.id ? { id: v.id } : {}),
        marca: v.marca,
        modelo: v.modelo,
        version: v.version || undefined,
        cantidad: v.cantidad,
        precioUnitario: v.precioUnitario ? parseFloat(v.precioUnitario) : undefined,
      }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!titulo.trim() || !referencia.trim() || !fechaLimite) {
      setError('Rellena todos los campos obligatorios.');
      return;
    }

    if (esEdicion) {
      if (!concesionarioId) { setError('Selecciona un concesionario.'); return; }
      editar.mutate({
        titulo: titulo.trim(),
        referencia: referencia.trim(),
        descripcion: descripcion.trim() || undefined,
        estado,
        concesionarioId: parseInt(concesionarioId),
        fechaLimite,
        fechaPublicacion: fechaPublicacion || undefined,
        presupuestoBase: presupuesto ? parseFloat(presupuesto) : undefined,
        observaciones: observaciones.trim() || undefined,
        vehiculos: buildVehiculos(),
      });
      return;
    }

    // Creación: uno o varios
    const datosBase = {
      titulo: titulo.trim(),
      referencia: referencia.trim(),
      descripcion: descripcion.trim() || undefined,
      estado,
      fechaLimite,
      fechaPublicacion: fechaPublicacion || undefined,
      presupuestoBase: presupuesto ? parseFloat(presupuesto) : undefined,
      observaciones: observaciones.trim() || undefined,
      vehiculos: buildVehiculos(),
    };

    if (destinatario === 'todos') {
      if (concesionariosFiltrados.length === 0) {
        setError('No hay concesionarios activos para los filtros seleccionados.');
        return;
      }
      crearLote.mutate({ ...datosBase, concesionarioIds: concesionariosFiltrados.map(c => c.id) });
    } else {
      if (!concesionarioId) { setError('Selecciona un concesionario.'); return; }
      crear.mutate({ ...datosBase, concesionarioId: parseInt(concesionarioId) });
    }
  };

  const actualizarVehiculo = (idx: number, campo: keyof VehiculoForm, valor: string | number) => {
    setVehiculos(prev => prev.map((v, i) => i === idx ? { ...v, [campo]: valor } : v));
  };
  const añadirVehiculo  = () => setVehiculos(prev => [...prev, vehiculoVacio()]);
  const eliminarVehiculo = (idx: number) => setVehiculos(prev => prev.filter((_, i) => i !== idx));

  return (
    // Overlay
    <div
      className="fixed inset-0 flex items-start justify-center overflow-y-auto py-8 px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50 }}
      onClick={e => e.target === e.currentTarget && onCerrar()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl">
        {/* Cabecera */}
        <div className="flex items-center justify-between px-8 py-5 border-b">
          <h2 className="text-xl font-bold text-gray-900">
            {esEdicion ? 'Editar licitación' : 'Nueva licitación'}
          </h2>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="px-8 py-6 space-y-6">
          {/* Datos principales */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
              <input
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                style={{ '--tw-ring-color': VERDE } as React.CSSProperties}
                placeholder="Ej: Adquisición de turismos para flota municipal"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Referencia *</label>
              <input
                value={referencia}
                onChange={e => setReferencia(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="Ej: LIC-2024-007"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estado *</label>
              <select
                value={estado}
                onChange={e => setEstado(e.target.value as EstadoLicitacion)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
              >
                {ESTADOS.map(e => (
                  <option key={e.valor} value={e.valor}>{e.etiqueta}</option>
                ))}
              </select>
            </div>

            {/* Destinatario */}
            <div className="col-span-2 space-y-3">
              <label className="block text-sm font-medium text-gray-700">Destinatario *</label>

              {esEdicion ? (
                // En edición: selector simple
                <select
                  value={concesionarioId}
                  onChange={e => setConcesionarioId(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                >
                  <option value="">Selecciona un concesionario...</option>
                  {concesionarios?.filter(c => c.activo).map(c => (
                    <option key={c.id} value={c.id}>{c.nombre} — {c.ciudad}</option>
                  ))}
                </select>
              ) : (
                // En creación: filtro de ciudad + todos/uno
                <div className="border border-gray-200 rounded-xl p-4 bg-gray-50 space-y-3">
                  {/* Filtro por ciudad */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="block text-xs text-gray-500 mb-1">Filtrar por ciudad</label>
                      <select
                        value={filtroCiudad}
                        onChange={e => { setFiltroCiudad(e.target.value); setDestinatario('uno'); setConcesionarioId(''); }}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 bg-white"
                      >
                        <option value="">Todas las ciudades</option>
                        {ciudades.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    {/* Botón Todos */}
                    <div className="flex-shrink-0 pt-5">
                      <button
                        type="button"
                        onClick={() => { setDestinatario('todos'); setConcesionarioId(''); }}
                        className="px-4 py-2 rounded-lg text-sm font-medium border transition"
                        style={destinatario === 'todos'
                          ? { backgroundColor: VERDE, color: '#fff', borderColor: VERDE }
                          : { backgroundColor: '#fff', color: '#374151', borderColor: '#d1d5db' }}
                      >
                        {filtroCiudad
                          ? `Todos en ${filtroCiudad} (${concesionariosFiltrados.length})`
                          : `Todos (${concesionariosFiltrados.length})`}
                      </button>
                    </div>
                  </div>

                  {/* Selector de concesionario concreto */}
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">O selecciona uno en concreto</label>
                    <select
                      value={destinatario === 'uno' ? concesionarioId : ''}
                      onChange={e => { setConcesionarioId(e.target.value); setDestinatario('uno'); }}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 bg-white"
                    >
                      <option value="">Selecciona un concesionario...</option>
                      {concesionariosFiltrados.map(c => (
                        <option key={c.id} value={c.id}>{c.nombre} — {c.ciudad}</option>
                      ))}
                    </select>
                  </div>

                  {/* Resumen selección */}
                  {destinatario === 'todos' && (
                    <p className="text-xs font-medium rounded-lg px-3 py-2 bg-green-50 border border-green-200 text-green-700">
                      Se crearán <strong>{concesionariosFiltrados.length}</strong> licitaciones
                      {filtroCiudad ? ` para todos los concesionarios de ${filtroCiudad}` : ' para todos los concesionarios activos'}.
                      La referencia se numerará automáticamente.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha límite *</label>
              <input
                type="date"
                value={fechaLimite}
                onChange={e => setFechaLimite(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de publicación</label>
              <input
                type="date"
                value={fechaPublicacion}
                onChange={e => setFechaPublicacion(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Presupuesto base (€)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={presupuesto}
                onChange={e => setPresupuesto(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="0.00"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
              <textarea
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 resize-none"
                placeholder="Descripción detallada de la licitación..."
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Observaciones internas</label>
              <textarea
                value={observaciones}
                onChange={e => setObservaciones(e.target.value)}
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 resize-none"
                placeholder="Notas internas para el equipo de Licicar..."
              />
            </div>
          </div>

          {/* Documentos */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-800">
                Documentos adjuntos
                {docsPendientes.length > 0 && (
                  <span className="ml-2 text-xs font-normal text-gray-400">({docsPendientes.length})</span>
                )}
              </h3>
              <button
                type="button"
                onClick={() => docInputRef.current?.click()}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border transition"
                style={{ color: VERDE, borderColor: VERDE }}
              >
                + Añadir archivo
              </button>
              <input
                ref={docInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                className="hidden"
                onChange={e => {
                  const archivo = e.target.files?.[0];
                  if (archivo) {
                    setDocsPendientes(prev => [...prev, { archivo, nombre: archivo.name, tipo: 'pliego_condiciones' }]);
                    e.target.value = '';
                  }
                }}
              />
            </div>

            {docsPendientes.length === 0 ? (
              <div
                className="border border-dashed border-gray-300 rounded-xl px-4 py-6 text-center text-sm text-gray-400 cursor-pointer hover:border-green-400 transition"
                onClick={() => docInputRef.current?.click()}
              >
                Haz clic para adjuntar el pliego de condiciones u otros documentos
              </div>
            ) : (
              <div className="space-y-2">
                {docsPendientes.map((doc, idx) => (
                  <div key={idx} className="flex items-center gap-3 border border-gray-200 rounded-xl px-4 py-3 bg-gray-50">
                    <span className="text-lg flex-shrink-0">📄</span>
                    <div className="flex-1 min-w-0 grid grid-cols-2 gap-2">
                      <input
                        value={doc.nombre}
                        onChange={e => setDocsPendientes(prev => prev.map((d, i) => i === idx ? { ...d, nombre: e.target.value } : d))}
                        className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1"
                        placeholder="Nombre del documento"
                      />
                      <select
                        value={doc.tipo}
                        onChange={e => setDocsPendientes(prev => prev.map((d, i) => i === idx ? { ...d, tipo: e.target.value } : d))}
                        className="border border-gray-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-1 bg-white"
                      >
                        {TIPOS_DOC.map(t => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
                      </select>
                    </div>
                    <span className="text-xs text-gray-400 flex-shrink-0">{formatBytes(doc.archivo.size)}</span>
                    <button
                      type="button"
                      onClick={() => setDocsPendientes(prev => prev.filter((_, i) => i !== idx))}
                      className="text-red-400 hover:text-red-600 text-lg leading-none flex-shrink-0"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Vehículos */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-800">Vehículos requeridos</h3>
              <button
                type="button"
                onClick={añadirVehiculo}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border transition"
                style={{ color: VERDE, borderColor: VERDE }}
              >
                + Añadir vehículo
              </button>
            </div>

            <div className="space-y-3">
              {vehiculos.map((v, idx) => (
                <div key={idx} className="border border-gray-200 rounded-xl p-4 bg-gray-50">
                  <div className="grid grid-cols-6 gap-3">
                    <div className="col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">Marca *</label>
                      <input
                        value={v.marca}
                        onChange={e => actualizarVehiculo(idx, 'marca', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1"
                        placeholder="Volkswagen"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">Modelo *</label>
                      <input
                        value={v.modelo}
                        onChange={e => actualizarVehiculo(idx, 'modelo', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1"
                        placeholder="Passat"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Cantidad</label>
                      <input
                        type="number"
                        min="1"
                        value={v.cantidad}
                        onChange={e => actualizarVehiculo(idx, 'cantidad', parseInt(e.target.value))}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1"
                      />
                    </div>
                    <div className="flex items-end">
                      {vehiculos.length > 1 && (
                        <button
                          type="button"
                          onClick={() => eliminarVehiculo(idx)}
                          className="w-full py-2 text-red-400 hover:text-red-600 text-sm border border-red-200 hover:border-red-400 rounded-lg transition"
                        >
                          Eliminar
                        </button>
                      )}
                    </div>
                    <div className="col-span-3">
                      <label className="block text-xs text-gray-500 mb-1">Versión</label>
                      <input
                        value={v.version}
                        onChange={e => actualizarVehiculo(idx, 'version', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1"
                        placeholder="Business 2.0 TDI 150cv"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs text-gray-500 mb-1">Precio unitario (€)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={v.precioUnitario}
                        onChange={e => actualizarVehiculo(idx, 'precioUnitario', e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1"
                        placeholder="28000"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {error}
            </p>
          )}

          {/* Botones */}
          <div className="flex justify-end gap-3 pt-2 border-t">
            <button
              type="button"
              onClick={onCerrar}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={cargando}
              className="px-6 py-2.5 text-white font-semibold rounded-lg text-sm transition disabled:opacity-60"
              style={{ backgroundColor: VERDE }}
              onMouseEnter={e => !cargando && (e.currentTarget.style.backgroundColor = '#259e6a')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
            >
              {cargando
                ? 'Guardando...'
                : esEdicion
                  ? 'Guardar cambios'
                  : destinatario === 'todos'
                    ? `Crear ${concesionariosFiltrados.length} licitaciones`
                    : 'Crear licitación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
