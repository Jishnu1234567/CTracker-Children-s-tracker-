import { useAuth } from '../context/auth-context';
import ParentDashboard from './ParentDashboard';
import ChildDashboard from './ChildDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  return user.role === 'child' ? <ChildDashboard /> : <ParentDashboard />;
}
