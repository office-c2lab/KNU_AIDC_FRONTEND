import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '../layouts/AppLayout.jsx';
import DemoSessionGate from '../components/DemoSessionGate.jsx';
import DigitalTwinPage from '../pages/DigitalTwinPage.jsx';
import { adminPaths, studentPaths } from './appPaths.js';

const sharedRoutes = paths => [
  {
    path: paths.dashboard,
    lazy: async () => ({
      Component: (await import('../pages/OperationsDashboardPage.jsx')).default,
    }),
  },
  {
    path: paths.profile,
    lazy: async () => ({
      Component: (await import('../pages/ProfilePage.jsx')).default,
    }),
  },
  {
    path: paths.history,
    lazy: async () => ({
      Component: (await import('../pages/PracticeHistoryPage.jsx')).default,
    }),
  },
];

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
  {
    path: '/scenario-control',
    element: <Navigate to={adminPaths.scenarioControl} replace />,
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
        index: true,
        element: <DigitalTwinPage />,
      },
      ...sharedRoutes(studentPaths),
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
        element: <Navigate to={adminPaths.scenarioControl} replace />,
      },
      {
        path: adminPaths.scenarioControl,
        lazy: async () => ({
          Component: (await import('../pages/DashboardPage.jsx')).default,
        }),
      },
      {
        path: adminPaths.twin,
        element: <DigitalTwinPage admin />,
      },
      ...sharedRoutes(adminPaths),
    ],
  },
]);

export default router;
