import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import type { Concesionario } from '@/types';

const VERDE = '#2eb87c';

interface Props {
  concesionario?: Concesionario | null;
  onCerrar: () => void;
}

export const FormularioConcesionario = ({ concesionario, onCerrar }: Props) => {
  const queryClient = useQueryClient();
  const esEdicion = !!concesionario;

  const [nombre,       setNombre]       = useState(concesionario?.nombre       ?? '');
  const [cif,          setCif]          = useState(concesionario?.cif          ?? '');
  const [direccion,    setDireccion]    = useState(concesionario?.direccion    ?? '');
  const [ciudad,       setCiudad]       = useState(concesionario?.ciudad       ?? '');
  const [provincia,    setProvincia]    = useState(concesionario?.provincia    ?? '');
  const [codigoPostal, setCodigoPostal] = useState(concesionario?.codigoPostal ?? '');
  const [telefono,     setTelefono]     = useState(concesionario?.telefono     ?? '');
  const [email,        setEmail]        = useState(concesionario?.email        ?? '');
  const [activo,       setActivo]       = useState(concesionario?.activo       ?? true);
  const [error,        setError]        = useState('');

  const crear = useMutation({
    mutationFn: (datos: Record<string, unknown>) =>
      api.post('/concesionarios', datos).then(r => r.data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['concesionarios'] }); onCerrar(); },
    onError: () => setError('Error al crear el concesionario.'),
  });

  const editar = useMutation({
    mutationFn: (datos: Record<string, unknown>) =>
      api.patch(`/concesionarios/${concesionario!.id}`, datos).then(r => r.data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['concesionarios'] }); onCerrar(); },
    onError: () => setError('Error al guardar los cambios.'),
  });

  const cargando = crear.isPending || editar.isPending;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!nombre.trim() || !cif.trim()) {
      setError('El nombre y el CIF son obligatorios.');
      return;
    }
    const datos = {
      nombre:       nombre.trim(),
      cif:          cif.trim(),
      direccion:    direccion.trim()    || null,
      ciudad:       ciudad.trim()       || null,
      provincia:    provincia.trim()    || null,
      codigoPostal: codigoPostal.trim() || null,
      telefono:     telefono.trim()     || null,
      email:        email.trim()        || null,
      activo,
    };
    esEdicion ? editar.mutate(datos) : crear.mutate(datos);
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center px-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50 }}
      onClick={e => e.target === e.currentTarget && onCerrar()}
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Cabecera */}
        <div className="flex items-center justify-between px-7 py-5 border-b sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold text-gray-900">
            {esEdicion ? 'Editar concesionario' : 'Nuevo concesionario'}
          </h2>
          <button onClick={onCerrar} className="text-gray-400 hover:text-gray-600 text-2xl">×</button>
        </div>

        <form onSubmit={handleSubmit} className="px-7 py-5 space-y-4">
          {/* Datos obligatorios */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
              <input value={nombre} onChange={e => setNombre(e.target.value)} required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="Nombre del concesionario" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">CIF *</label>
              <input value={cif} onChange={e => setCif(e.target.value)} required
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="B12345678" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
              <input value={telefono} onChange={e => setTelefono(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="910001001" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="contacto@concesionario.com" />
            </div>
          </div>

          {/* Dirección */}
          <div className="border-t pt-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Dirección</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
                <input value={direccion} onChange={e => setDireccion(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                  placeholder="Calle, número..." />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ciudad</label>
                <input value={ciudad} onChange={e => setCiudad(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                  placeholder="Madrid" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Provincia</label>
                <input value={provincia} onChange={e => setProvincia(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                  placeholder="Madrid" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Código postal</label>
                <input value={codigoPostal} onChange={e => setCodigoPostal(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2"
                  placeholder="28001" />
              </div>
            </div>
          </div>

          {/* Estado */}
          {esEdicion && (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-700">Estado</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {activo ? 'Concesionario activo en la plataforma' : 'Concesionario desactivado'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivo(!activo)}
                className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                style={{ backgroundColor: activo ? VERDE : '#d1d5db' }}
              >
                <span
                  className="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  style={{ transform: activo ? 'translateX(22px)' : 'translateX(4px)' }}
                />
              </button>
            </div>
          )}

          {error && (
            <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</p>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t">
            <button type="button" onClick={onCerrar}
              className="px-5 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition">
              Cancelar
            </button>
            <button type="submit" disabled={cargando}
              className="px-6 py-2.5 text-white font-semibold rounded-full text-sm transition disabled:opacity-60"
              style={{ backgroundColor: VERDE }}
              onMouseEnter={e => !cargando && (e.currentTarget.style.backgroundColor = '#259e6a')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE)}
            >
              {cargando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear concesionario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
