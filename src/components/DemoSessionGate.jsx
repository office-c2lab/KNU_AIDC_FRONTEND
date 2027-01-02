import { Navigate, useLocation } from 'react-router-dom';
import { adminPaths, studentPaths } from '../router/appPaths.js';
import { useDemoSessionAccount } from '../stores/demoSessionStore.js';

const studentPageKeys = ['twin', 'equipment', 'history', 'profile'];

export default function DemoSessionGate({ admin = false, children }) {
  const account = useDemoSessionAccount();
  const isAdmin = account?.role === 'admin';
  const location = useLocation();

  if (admin && (!account?.active || !isAdmin)) return <Navigate to={adminPaths.login} replace />;
  if (!account?.active) return <Navigate to={studentPaths.login} replace />;
  if (!admin && isAdmin) {
    const pathname = location.pathname.replace(/\/+$/, '') || '/';
    const page = studentPageKeys.find(key => studentPaths[key] === pathname);
    const destination = adminPaths[page] ?? adminPaths.equipment;
    return <Navigate to={`${destination}${location.search}${location.hash}`} replace />;
  }
  return children;
}
