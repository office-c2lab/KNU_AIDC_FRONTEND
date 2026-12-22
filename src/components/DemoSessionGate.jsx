import { Navigate, useLocation } from 'react-router-dom';
import { adminPaths, studentPaths } from '../router/appPaths.js';
import { useDemoSessionStore } from '../stores/demoSessionStore.js';

const studentPageKeys = ['twin', 'equipment', 'dashboard', 'history', 'profile'];

export default function DemoSessionGate({ admin = false, children }) {
  const hasEntered = useDemoSessionStore(state => state.hasEntered);
  const isAdmin = useDemoSessionStore(state => state.accountType === 'admin');
  const location = useLocation();

  if (admin && (!hasEntered || !isAdmin)) return <Navigate to={adminPaths.login} replace />;
  if (!hasEntered) return <Navigate to={studentPaths.login} replace />;
  if (!admin && isAdmin) {
    const pathname = location.pathname.replace(/\/+$/, '') || '/';
    const page = studentPageKeys.find(key => studentPaths[key] === pathname);
    const destination = adminPaths[page] ?? adminPaths.equipment;
    return <Navigate to={`${destination}${location.search}${location.hash}`} replace />;
  }
  return children;
}
