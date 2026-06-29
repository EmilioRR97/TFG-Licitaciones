import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { ModalContacto } from '@/components/common/ModalContacto';

// Logo oficial a color (para fondo blanco)
const LOGO_COLOR = 'https://licicar.com/wp-content/uploads/2022/10/logo-licicar.png';
const VERDE_OSCURO = '#1a5c35';
const VERDE_MARCA  = '#2eb87c';

// Patrón SVG de fondo — replica el estilo del header de licicar.com
const PatronSVG = () => (
  <svg
    className="absolute inset-0 w-full h-full opacity-20"
    style={{ pointerEvents: 'none', zIndex: 0, color: '#ffffff' }}
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <pattern id="patron" x="0" y="0" width="80" height="60" patternUnits="userSpaceOnUse">
        {/* Coche */}
        <g transform="translate(8,8)" stroke="currentColor" strokeWidth="1.2" fill="none">
          <path d="M2 11 Q2 4 12 4 Q22 4 22 11 M0 11h24v8a2 2 0 01-2 2H2a2 2 0 01-2-2z"/>
          <circle cx="5" cy="21" r="2.5"/>
          <circle cx="19" cy="21" r="2.5"/>
          <path d="M5 11 L8 6 L14 6 L14 11z M16 6 L20 6 L22 11 L16 11z"/>
        </g>
        {/* Campana */}
        <g transform="translate(48,6)" stroke="currentColor" strokeWidth="1.2" fill="none">
          <path d="M8 2a5 5 0 015 5v3l1.5 2H1.5L3 10V7a5 5 0 015-5z"/>
          <path d="M6 16a2 2 0 004 0"/>
        </g>
        {/* Documento */}
        <g transform="translate(6,36)" stroke="currentColor" strokeWidth="1.2" fill="none">
          <path d="M3 2h9l3 3v14H3z"/>
          <path d="M6 9h6M6 12h6M6 15h4"/>
        </g>
        {/* Usuario */}
        <g transform="translate(46,34)" stroke="currentColor" strokeWidth="1.2" fill="none">
          <circle cx="8" cy="6" r="4"/>
          <path d="M1 20a7 7 0 0114 0"/>
        </g>
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#patron)"/>
  </svg>
);

export const PaginaLogin = () => {
  const { login } = useAuth();
  const [email, setEmail]         = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError]         = useState('');
  const [cargando, setCargando]   = useState(false);
  const [mostrarContacto, setMostrarContacto] = useState(false);
  const [motivoContacto, setMotivoContacto] = useState<'activacion' | 'contrasena' | 'general'>('general');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setCargando(true);
    try {
      await login(email, contrasena);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const mensaje = (err as { response?: { data?: { error?: { mensaje?: string } } } })
        ?.response?.data?.error?.mensaje;
      // Solo mostramos el mensaje del servidor si es 403 (cuenta desactivada)
      // Para cualquier otro error mostramos el mensaje genérico
      if (status === 403 && mensaje) {
        setError(mensaje);
        setMotivoContacto('activacion');
      } else {
        setError('Email o contraseña incorrectos. Inténtalo de nuevo.');
        setMotivoContacto('general');
      }
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="relative overflow-hidden" style={{ backgroundColor: VERDE_OSCURO, height: '200px', flexShrink: 0 }}>
        <PatronSVG />
      </div>

      <div className="flex-1 bg-white flex flex-col items-center px-4 pb-12">
        <div className="flex flex-col items-center" style={{ marginTop: '-56px', position: 'relative', zIndex: 10 }}>
          <div className="bg-white rounded-2xl shadow-lg px-12 py-8 mb-6 flex items-center justify-center">
            <img src={LOGO_COLOR} alt="Licicar.com" style={{ height: 80, width: 'auto', display: 'block' }} />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">Portal de gestión</h2>
        <p className="text-gray-500 text-sm text-center max-w-sm mb-8">
          Accede a tu área privada para consultar y gestionar tus licitaciones
        </p>

        <div className="w-full max-w-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm outline-none transition focus:border-transparent"
                style={{ boxShadow: 'none' }}
                onFocus={e => (e.target.style.boxShadow = `0 0 0 2px ${VERDE_MARCA}`)}
                onBlur={e => (e.target.style.boxShadow = 'none')}
                placeholder="usuario@empresa.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                value={contrasena}
                onChange={e => setContrasena(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm outline-none transition"
                style={{ boxShadow: 'none' }}
                onFocus={e => (e.target.style.boxShadow = `0 0 0 2px ${VERDE_MARCA}`)}
                onBlur={e => (e.target.style.boxShadow = 'none')}
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="w-full text-white font-semibold py-3 rounded-full text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
              style={{ backgroundColor: VERDE_MARCA }}
              onMouseEnter={e => !cargando && (e.currentTarget.style.backgroundColor = '#259e6a')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = VERDE_MARCA)}
            >
              {cargando ? 'Iniciando sesión...' : <><span>Acceder</span><span>→</span></>}
            </button>
          </form>

          <p className="text-center text-xs text-gray-400 mt-6">
            ¿Problemas de acceso?{' '}
            <button
              type="button"
              onClick={() => { setMotivoContacto('general'); setMostrarContacto(true); }}
              className="hover:underline font-medium"
              style={{ color: VERDE_MARCA }}
            >
              Contacta con Licicar
            </button>
          </p>

          {mostrarContacto && (
            <ModalContacto
              motivo={motivoContacto}
              onCerrar={() => setMostrarContacto(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
};
