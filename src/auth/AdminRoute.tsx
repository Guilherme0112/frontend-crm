import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

/**
 * Guarda das rotas administrativas (owner|admin). A hidratação da sessão e a
 * autenticação continuam sendo responsabilidade do `ProtectedRoute` pai — daqui
 * só sai quem já tem sessão válida, mas papel insuficiente.
 *
 * Espelha `permission:team|settings|reports` do backend; a autorização de
 * verdade é a API, este redirect apenas evita piscar a tela pro member.
 */
export function AdminRoute() {
  const { isAdmin } = useAuth();
  const location = useLocation();

  if (!isAdmin) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
