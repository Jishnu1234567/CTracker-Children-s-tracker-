import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import Loader from './Loader';
import { homeFor } from '../lib/roles';

// Guards a group of routes. `roles` limits which roles may enter.
export default function ProtectedRoute({ roles }) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) return <Loader full />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}

// For login/register: logged-in users go straight to their dashboard.
export function GuestRoute() {
  const { user, ready } = useAuth();
  if (!ready) return <Loader full />;
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}
