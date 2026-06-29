import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import type { Documento } from '@/types';

const VERDE = '#2eb87c';
const API_URL = import.meta.env.VITE_API_URL || '/api';

const TIPOS_ADMIN = [
  { valor: 'pliego_condiciones',           etiqueta: 'Pliego de condiciones' },
  { valor: 'oferta_tecnica',               etiqueta: 'Oferta técnica' },
  { valor: 'oferta_economica',             etiqueta: 'Oferta económica' },
  { valor: 'documentacion_administrativa', etiqueta: 'Doc. administrativa' },
  { valor: 'otro',                         etiqueta: 'Otro' },
];

const TIPOS_CLIENTE = [
  { valor: 'oferta_economica',             etiqueta: 'Factura proforma' },
  { valor: 'oferta_tecnica',               etiqueta: 'Oferta técnica' },
  { valor: 'documentacion_administrativa', etiqueta: 'Doc. administrativa' },
  { valor: 'otro',                         etiqueta: 'Otro' },
];


const iconoTipo = (mimeType?: string) => {
  if (!mimeType) return '📄';
  if (mimeType === 'application/pdf') return '📕';
  if (mimeType.includes('word'))      return '📘';
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return '📗';
  if (mimeType.includes('image'))     return '🖼️';
  return '📄';
};

const formatBytes = (bytes?: number) => {
  if (!bytes) return '';
  if (bytes < 1024)       return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

interface Props {
  licitacionId: number;
  puedeAdjuntar?: boolean;
}

export const SeccionDocumentos = ({ licitacionId, puedeAdjuntar = true }: Props) => {
  const { esAdmin, usuario } = useAuth();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const [nombre, setNombre]               = useState('');
  const [tipo, setTipo]                   = useState('otro');
  const [archivoSeleccionado, setArchivo] = useState<File | null>(null);
  const [confirmEliminar, setConfirmEliminar] = useState<number | null>(null);
  const [error, setError]                 = useState('');
  const [preview, setPreview]             = useState<{ doc: Documento; blobUrl: string } | null>(null);
  const [cargandoPreview, setCargandoPreview] = useState(false);

  const { data: documentos, isLoading } = useQuery({
    queryKey: ['documentos', licitacionId],
    queryFn: () =>
      api.get<{ documentos: Documento[] }>(`/documentos/licitacion/${licitacionId}`)
        .then(r => r.data.documentos),
  });

  const subir = useMutation({
    mutationFn: () => {
      const formData = new FormData();
      formData.append('archivo', archivoSeleccionado!);
      formData.append('nombre', nombre || archivoSeleccionado!.name);
      formData.append('tipo', tipo);
      return api.post(`/documentos/licitacion/${licitacionId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then(r => r.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentos', licitacionId] });
      setNombre('');
      setTipo('otro');
      setArchivo(null);
      setError('');
      if (inputRef.current) inputRef.current.value = '';
    },
    onError: () => setError('Error al subir el archivo. Comprueba el tamaño y formato.'),
  });

  const eliminar = useMutation({
    mutationFn: (id: number) => api.delete(`/documentos/${id}`).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documentos', licitacionId] });
      setConfirmEliminar(null);
    },
  });

  const handleSubir = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!archivoSeleccionado) { setError('Selecciona un archivo.'); return; }
    subir.mutate();
  };

  const cerrarPreview = () => setPreview(null);

  const fetchBlob = (docId: number): Promise<string> => {
    const token = localStorage.getItem('token');
    return fetch(`${API_URL}/documentos/${docId}/descargar`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(r => r.blob()).then(blob => URL.createObjectURL(blob));
  };

  const verDocumento = (doc: Documento) => {
    setCargandoPreview(true);
    fetchBlob(doc.id)
      .then(blobUrl => setPreview({ doc, blobUrl }))
      .finally(() => setCargandoPreview(false));
  };

  const descargarDocumento = (doc: Documento) => {
    fetchBlob(doc.id).then(url => {
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.nombre;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    });
  };

  return (
    <>
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Cabecera */}
      <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50">
        <h2 className="font-semibold text-gray-800">
          Documentación
          {documentos && documentos.length > 0 && (
            <span className="ml-2 text-xs font-normal text-gray-400">({documentos.length})</span>
          )}
        </h2>
      </div>

      {/* Lista de documentos */}
      <div className="divide-y divide-gray-50">
        {isLoading ? (
          <p className="px-6 py-6 text-sm text-gray-400 text-center">Cargando documentos...</p>
        ) : documentos?.length === 0 ? (
          <p className="px-6 py-6 text-sm text-gray-400 text-center">
            No hay documentos adjuntos a esta licitación.
          </p>
        ) : (
          documentos?.map(doc => (
            <div key={doc.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-2xl flex-shrink-0">{iconoTipo(doc.mimeType)}</span>
                <div className="min-w-0">
                  <button
                    onClick={() => verDocumento(doc)}
                    className="text-sm font-medium text-left hover:underline truncate block max-w-xs"
                    style={{ color: VERDE }}
                  >
                    {doc.nombre}
                  </button>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {TIPOS_ADMIN.find(t => t.valor === doc.tipo)?.etiqueta ?? doc.tipo}
                    {doc.tamanoBytes ? ` · ${formatBytes(doc.tamanoBytes)}` : ''}
                    {doc.subioPor && (
                      <span className={`ml-1.5 px-1.5 py-0.5 rounded text-xs font-medium ${
                        doc.subioPor.rol === 'admin'
                          ? 'bg-purple-100 text-purple-600'
                          : 'bg-blue-100 text-blue-600'
                      }`}>
                        {doc.subioPor.rol === 'admin' ? 'Licicar' : doc.subioPor.nombre}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                {/* Eliminar — a la izquierda */}
                {(esAdmin || doc.subioPor?.id === usuario?.id) && (
                  confirmEliminar === doc.id
                    ? (
                      <span className="flex gap-2">
                        <button onClick={() => eliminar.mutate(doc.id)} className="text-xs text-red-600 font-medium hover:underline">
                          Confirmar
                        </button>
                        <button onClick={() => setConfirmEliminar(null)} className="text-xs text-gray-400 hover:underline">
                          Cancelar
                        </button>
                      </span>
                    )
                    : (
                      <button onClick={() => setConfirmEliminar(doc.id)} className="text-xs text-red-400 hover:text-red-600 hover:underline">
                        Eliminar
                      </button>
                    )
                )}
                <button
                  onClick={() => verDocumento(doc)}
                  className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 hover:border-gray-400 px-3 py-1.5 rounded-lg transition"
                >
                  {cargandoPreview ? '...' : 'Ver'}
                </button>
                <button
                  onClick={() => descargarDocumento(doc)}
                  className="text-xs text-gray-500 hover:text-gray-700 border border-gray-200 hover:border-gray-400 px-3 py-1.5 rounded-lg transition"
                  title="Descargar"
                >
                  ↓
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Formulario de subida — admin siempre; cliente solo si su solicitud está aprobada */}
      {(esAdmin || (!esAdmin && puedeAdjuntar)) && (
        <div className="border-t px-6 py-5 bg-gray-50">
          <h3 className="text-sm font-medium text-gray-700 mb-3">
            {esAdmin ? 'Subir documento' : 'Adjuntar documento'}
          </h3>
          <form onSubmit={handleSubir} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Nombre del documento</label>
                <input
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  placeholder="Dejar vacío para usar el nombre del archivo"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Tipo de documento</label>
                <select
                  value={tipo}
                  onChange={e => setTipo(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1"
                >
                  {(esAdmin ? TIPOS_ADMIN : TIPOS_CLIENTE).map(t => (
                    <option key={t.valor} value={t.valor}>{t.etiqueta}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-500 mb-1">Archivo *</label>
              <div
                className="flex items-center gap-3 border border-dashed border-gray-300 rounded-xl px-4 py-3 cursor-pointer hover:border-green-400 transition bg-white"
                onClick={() => inputRef.current?.click()}
              >
                <span className="text-xl">📎</span>
                <div className="flex-1 min-w-0">
                  {archivoSeleccionado ? (
                    <>
                      <p className="text-sm font-medium text-gray-800 truncate">{archivoSeleccionado.name}</p>
                      <p className="text-xs text-gray-400">{formatBytes(archivoSeleccionado.size)}</p>
                    </>
                  ) : (
                    <p className="text-sm text-gray-400">Haz clic para seleccionar un archivo</p>
                  )}
                </div>
                <span
                  className="text-xs font-semibold px-3 py-1.5 rounded-full text-white flex-shrink-0"
                  style={{ backgroundColor: VERDE }}
                >
                  {archivoSeleccionado ? 'Cambiar' : 'Seleccionar'}
                </span>
              </div>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                onChange={e => setArchivo(e.target.files?.[0] ?? null)}
                className="hidden"
              />
            </div>

            {error && (
              <p className="text-red-600 text-xs bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={subir.isPending || !archivoSeleccionado}
                className="px-5 py-2 text-white font-semibold rounded-full text-sm transition disabled:opacity-50"
                style={{ backgroundColor: VERDE }}
                onMouseEnter={e => !subir.isPending && (e.currentTarget.style.backgroundColor = '#259e6a')}
                onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
              >
                {subir.isPending ? 'Subiendo...' : 'Subir archivo'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>

    {/* Modal de preview */}
    {preview && (
      <div
        className="fixed inset-0 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 50 }}
        onClick={e => e.target === e.currentTarget && cerrarPreview()}
      >
        <div className="bg-white rounded-2xl shadow-2xl flex flex-col w-full max-w-4xl" style={{ height: '90vh' }}>
          {/* Cabecera del preview */}
          <div className="flex items-center justify-between px-5 py-4 border-b flex-shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-xl">{iconoTipo(preview.doc.mimeType)}</span>
              <p className="font-semibold text-gray-800 truncate">{preview.doc.nombre}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 ml-4">
              <button
                onClick={() => descargarDocumento(preview.doc)}
                className="text-xs font-medium px-4 py-2 rounded-full border transition"
                style={{ color: VERDE, borderColor: VERDE }}
              >
                ↓ Descargar
              </button>
              <button
                onClick={cerrarPreview}
                className="text-gray-400 hover:text-gray-700 text-2xl leading-none ml-2"
              >
                ×
              </button>
            </div>
          </div>

          {/* Contenido del preview */}
          <div className="flex-1 overflow-hidden rounded-b-2xl bg-gray-100">
            {preview.doc.mimeType?.startsWith('image/') ? (
              <div className="w-full h-full flex items-center justify-center p-6">
                <img
                  src={preview.blobUrl}
                  alt={preview.doc.nombre}
                  className="max-w-full max-h-full object-contain rounded-lg shadow"
                />
              </div>
            ) : preview.doc.mimeType === 'application/pdf' ? (
              <object
                data={preview.blobUrl}
                type="application/pdf"
                style={{ width: '100%', height: '100%' }}
              >
                <div className="w-full h-full flex flex-col items-center justify-center gap-4 text-gray-400">
                  <p className="text-sm">Tu navegador no puede mostrar el PDF aquí.</p>
                  <button
                    onClick={() => descargarDocumento(preview.doc)}
                    className="text-white font-semibold px-5 py-2.5 rounded-full text-sm"
                    style={{ backgroundColor: VERDE }}
                  >
                    Descargar PDF
                  </button>
                </div>
              </object>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4 text-gray-400">
                <span className="text-6xl">{iconoTipo(preview.doc.mimeType)}</span>
                <p className="text-sm">Vista previa no disponible para este tipo de archivo</p>
                <button
                  onClick={() => descargarDocumento(preview.doc)}
                  className="text-white font-semibold px-5 py-2.5 rounded-full text-sm"
                  style={{ backgroundColor: VERDE }}
                >
                  Descargar archivo
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    )}
    </>
  );
};
