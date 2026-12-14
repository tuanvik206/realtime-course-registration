import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './useAuth';
import { homePathForRole } from './tokenStore';

// Keeps an already-logged-in user off /login and /register.
export function GuestRoute() {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated && user) {
    return <Navigate to={homePathForRole(user.role)} replace />;
  }

  return <Outlet />;
}
