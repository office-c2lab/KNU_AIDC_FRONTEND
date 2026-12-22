import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppLayout from '../layouts/AppLayout.jsx';
import DemoSessionGate from '../components/DemoSessionGate.jsx';
import TwinLayout from '../layouts/TwinLayout.jsx';
import { adminPaths, studentPaths } from './appPaths.js';

const equipmentListRoute = async () => ({
  Component: (await import('../pages/EquipmentListPage.jsx')).default,
});

const sharedRoutes = paths => [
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
        path: `${studentPaths.scenario}/:scenarioId?`,
        lazy: async () => {
          const { default: ScenarioPage } = await import('../pages/ScenarioPage.jsx');
          return { element: <ScenarioPage learner /> };
        },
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
        element: <Navigate to={adminPaths.equipment} replace />,
      },
      {
        path: '/admin/scenario-control',
        element: <Navigate to={adminPaths.equipment} replace />,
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
      ...sharedRoutes(adminPaths),
    ],
  },
]);

export default router;
