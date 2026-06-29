import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { LogoLicicar } from './LogoLicicar';

interface EnlaceNav { etiqueta: string; ruta: string }

const enlacesCliente: EnlaceNav[] = [
  { etiqueta: 'Inicio',          ruta: '/cliente/dashboard' },
  { etiqueta: 'Licitaciones',    ruta: '/cliente/licitaciones' },
  { etiqueta: 'Mis solicitudes', ruta: '/cliente/solicitudes' },
];

const enlacesAdmin: EnlaceNav[] = [
  { etiqueta: 'Inicio',         ruta: '/admin/dashboard' },
  { etiqueta: 'Licitaciones',   ruta: '/admin/licitaciones' },
  { etiqueta: 'Solicitudes',    ruta: '/admin/solicitudes' },
  { etiqueta: 'Concesionarios', ruta: '/admin/concesionarios' },
  { etiqueta: 'Usuarios',       ruta: '/admin/usuarios' },
  { etiqueta: 'Estadísticas',   ruta: '/admin/estadisticas' },
];

// Verde oscuro oficial de Licicar
const VERDE_OSCURO = '#1a5c35';
const VERDE_MARCA  = '#2eb87c';

export const Layout = ({ children }: { children: ReactNode }) => {
  const { usuario, logout, esAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const enlaces = esAdmin ? enlacesAdmin : enlacesCliente;

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Navbar — fondo verde oscuro igual que licicar.com */}
      <header style={{ backgroundColor: VERDE_OSCURO }} className="shadow-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            {/* Logo blanco sobre fondo verde */}
            <Link to={esAdmin ? '/admin/dashboard' : '/cliente/dashboard'}>
              <LogoLicicar variant="blanco" height={36} />
            </Link>

            <nav className="hidden md:flex gap-1">
              {enlaces.map(e => (
                <Link
                  key={e.ruta}
                  to={e.ruta}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition"
                  style={{
                    color: location.pathname.startsWith(e.ruta) ? '#ffffff' : 'rgba(255,255,255,0.75)',
                    backgroundColor: location.pathname.startsWith(e.ruta) ? 'rgba(255,255,255,0.15)' : 'transparent',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)')}
                  onMouseLeave={ev => {
                    ev.currentTarget.style.backgroundColor = location.pathname.startsWith(ev.currentTarget.getAttribute('href') || '') ? 'rgba(255,255,255,0.15)' : 'transparent';
                  }}
                >
                  {e.etiqueta}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              {!esAdmin ? (
                <Link to="/cliente/perfil">
                  <p className="text-sm font-semibold text-white hover:underline">{usuario?.nombre}</p>
                  <p className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>
                    {usuario?.concesionario?.nombre ?? 'Mi perfil'}
                  </p>
                </Link>
              ) : (
                <Link to="/admin/perfil" className="hover:opacity-80 transition-opacity">
                  <p className="text-sm font-semibold text-white">{usuario?.nombre}</p>
                  <p className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>Licicar.com</p>
                </Link>
              )}
            </div>
            {esAdmin && (
              <span
                className="text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ backgroundColor: VERDE_MARCA, color: '#ffffff' }}
              >
                Admin
              </span>
            )}
            <button
              onClick={handleLogout}
              className="text-sm px-4 py-1.5 rounded-lg border transition"
              style={{ color: 'rgba(255,255,255,0.8)', borderColor: 'rgba(255,255,255,0.3)' }}
              onMouseEnter={e => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.7)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.color = 'rgba(255,255,255,0.8)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
              }}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      {/* Contenido */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer style={{ backgroundColor: VERDE_OSCURO }} className="mt-auto py-6">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <LogoLicicar variant="blanco" height={32} />
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.5)' }}>
            © {new Date().getFullYear()} Licicar.com — Gestión de licitaciones públicas para el sector del automóvil
          </p>
        </div>
      </footer>
    </div>
  );
};
