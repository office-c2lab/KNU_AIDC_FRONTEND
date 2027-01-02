import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '../layouts/AppLayout.jsx';
import DemoSessionGate from '../components/DemoSessionGate.jsx';
import TwinLayout from '../layouts/TwinLayout.jsx';
import { adminPaths, studentPaths } from './appPaths.js';

const equipmentListRoute = async () => ({
  Component: (await import('../pages/EquipmentListPage.jsx')).default,
});

const profileRoute = path => ({
  path,
  lazy: async () => ({
    Component: (await import('../pages/ProfilePage.jsx')).default,
  }),
});

const router = createBrowserRouter([
  {
    path: studentPaths.login,
    lazy: async () => ({
      Component: (await import('../pages/LoginPage.jsx')).default,
    }),
  },
  {
    path: adminPaths.login,
    lazy: async () => {
      const { default: LoginPage } = await import('../pages/LoginPage.jsx');
      return { element: <LoginPage admin /> };
    },
  },
  // The rack terminals, opened in their own small window from the digital twin.
  {
    path: '/terminal',
    lazy: async () => ({
      Component: (await import('../pages/TerminalPage.jsx')).default,
    }),
  },
  // Old address of the admin equipment list.
  {
    path: '/scenario-control',
    element: <Navigate to={adminPaths.equipment} replace />,
  },
  {
    path: studentPaths.twin,
    element: (
      <DemoSessionGate>
        <AppLayout />
      </DemoSessionGate>
    ),
    children: [
      {
        element: <TwinLayout />,
        children: [
          // The 3D view itself is part of TwinLayout, so it survives the list view.
          { index: true, element: null },
          { path: studentPaths.equipment, lazy: equipmentListRoute },
        ],
      },
      {
        path: '/scenario/:scenarioId?',
        element: <Navigate to={studentPaths.twin} replace />,
      },
      {
        path: '/practice-history',
        element: <Navigate to={studentPaths.twin} replace />,
      },
      profileRoute(studentPaths.profile),
    ],
  },
  {
    path: '/admin',
    element: (
      <DemoSessionGate admin>
        <AppLayout admin />
      </DemoSessionGate>
    ),
    children: [
      {
        index: true,
        element: <Navigate to={adminPaths.equipment} replace />,
      },
      {
        path: '/admin/scenario-control',
        element: <Navigate to={adminPaths.equipment} replace />,
      },
      {
        path: adminPaths.scenarioRegistration,
        lazy: async () => ({
          Component: (await import('../pages/ScenarioRegistrationPage.jsx')).default,
        }),
      },
      {
        path: adminPaths.scenarioEdit,
        lazy: async () => ({
          Component: (await import('../pages/ScenarioEditPage.jsx')).default,
        }),
      },
      {
        path: `${adminPaths.scenario}/:scenarioId?`,
        lazy: async () => ({
          Component: (await import('../pages/ScenarioPage.jsx')).default,
        }),
      },
      {
        path: adminPaths.twin,
        element: <TwinLayout admin />,
        children: [
          { index: true, element: null },
          { path: adminPaths.equipment, lazy: equipmentListRoute },
        ],
      },
      {
        path: adminPaths.history,
        lazy: async () => ({
          Component: (await import('../pages/PracticeHistoryPage.jsx')).default,
        }),
      },
      {
        path: adminPaths.users,
        lazy: async () => ({
          Component: (await import('../pages/UserManagementPage.jsx')).default,
        }),
      },
      {
        path: adminPaths.backup,
        lazy: async () => ({
          Component: (await import('../pages/SystemBackupPage.jsx')).default,
        }),
      },
      profileRoute(adminPaths.profile),
    ],
  },
]);

export default router;
