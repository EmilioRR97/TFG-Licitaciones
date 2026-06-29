import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/context/AuthContext';

// Páginas de autenticación
import { PaginaLogin } from '@/pages/auth/PaginaLogin';

// Páginas del cliente
import { DashboardCliente } from '@/pages/cliente/DashboardCliente';
import { ListaLicitacionesCliente } from '@/pages/cliente/ListaLicitacionesCliente';
import { DetalleLicitacionCliente } from '@/pages/cliente/DetalleLicitacionCliente';
import { PerfilCliente } from '@/pages/cliente/PerfilCliente';
import { MisSolicitudes } from '@/pages/cliente/MisSolicitudes';

// Páginas del administrador
import { DashboardAdmin } from '@/pages/admin/DashboardAdmin';
import { ListaLicitacionesAdmin } from '@/pages/admin/ListaLicitacionesAdmin';
import { GestionConcesionarios } from '@/pages/admin/GestionConcesionarios';
import { GestionUsuarios } from '@/pages/admin/GestionUsuarios';
import { GestionSolicitudes } from '@/pages/admin/GestionSolicitudes';
import { DetalleLicitacionAdmin } from '@/pages/admin/DetalleLicitacionAdmin';
import { EstadisticasAdmin } from '@/pages/admin/EstadisticasAdmin';
import { PerfilAdmin } from '@/pages/admin/PerfilAdmin';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

// Ruta protegida genérica
const RutaProtegida = ({ children, soloAdmin = false }: { children: JSX.Element; soloAdmin?: boolean }) => {
  const { usuario, cargando, esAdmin } = useAuth();
  if (cargando) return <div className="flex items-center justify-center h-screen">Cargando...</div>;
  if (!usuario) return <Navigate to="/login" replace />;
  if (soloAdmin && !esAdmin) return <Navigate to="/cliente/dashboard" replace />;
  return children;
};

const RutasApp = () => {
  const { usuario, cargando } = useAuth();

  if (cargando) return <div className="flex items-center justify-center h-screen">Cargando...</div>;

  return (
    <Routes>
      <Route path="/login" element={
        usuario ? <Navigate to={usuario.rol === 'admin' ? '/admin/dashboard' : '/cliente/dashboard'} replace /> : <PaginaLogin />
      } />

      {/* Rutas del cliente */}
      <Route path="/cliente/dashboard" element={<RutaProtegida><DashboardCliente /></RutaProtegida>} />
      <Route path="/cliente/licitaciones" element={<RutaProtegida><ListaLicitacionesCliente /></RutaProtegida>} />
      <Route path="/cliente/licitaciones/:id" element={<RutaProtegida><DetalleLicitacionCliente /></RutaProtegida>} />
      <Route path="/cliente/perfil" element={<RutaProtegida><PerfilCliente /></RutaProtegida>} />
      <Route path="/cliente/solicitudes" element={<RutaProtegida><MisSolicitudes /></RutaProtegida>} />

      {/* Rutas del administrador */}
      <Route path="/admin/dashboard" element={<RutaProtegida soloAdmin><DashboardAdmin /></RutaProtegida>} />
      <Route path="/admin/licitaciones" element={<RutaProtegida soloAdmin><ListaLicitacionesAdmin /></RutaProtegida>} />
      <Route path="/admin/solicitudes" element={<RutaProtegida soloAdmin><GestionSolicitudes /></RutaProtegida>} />
      <Route path="/admin/licitaciones/:id" element={<RutaProtegida soloAdmin><DetalleLicitacionAdmin /></RutaProtegida>} />
      <Route path="/admin/estadisticas" element={<RutaProtegida soloAdmin><EstadisticasAdmin /></RutaProtegida>} />
      <Route path="/admin/concesionarios" element={<RutaProtegida soloAdmin><GestionConcesionarios /></RutaProtegida>} />
      <Route path="/admin/usuarios" element={<RutaProtegida soloAdmin><GestionUsuarios /></RutaProtegida>} />
      <Route path="/admin/perfil" element={<RutaProtegida soloAdmin><PerfilAdmin /></RutaProtegida>} />

      {/* Redirección raíz */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <BrowserRouter>
        <RutasApp />
      </BrowserRouter>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
