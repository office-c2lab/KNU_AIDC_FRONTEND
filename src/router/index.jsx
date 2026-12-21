import { createBrowserRouter } from 'react-router-dom';
import AppLayout from '../layouts/AppLayout.jsx';
import DemoSessionGate from '../components/DemoSessionGate.jsx';
import DigitalTwinPage from '../pages/DigitalTwinPage.jsx';
import DashboardPage from '../pages/DashboardPage.jsx';

const router = createBrowserRouter([
  {
    path: '/login',
    lazy: async () => ({
      Component: (await import('../pages/LoginPage.jsx')).default,
    }),
  },
  {
    path: '/admin/login',
    lazy: async () => {
      const { default: LoginPage } = await import('../pages/LoginPage.jsx');
      return { element: <LoginPage admin /> };
    },
  },
  {
    path: '/',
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
      {
        path: 'scenario-control',
        element: <DashboardPage />,
      },
      {
        path: 'dashboard',
        lazy: async () => ({
          Component: (await import('../pages/OperationsDashboardPage.jsx')).default,
        }),
      },
      {
        path: 'profile',
        lazy: async () => ({
          Component: (await import('../pages/ProfilePage.jsx')).default,
        }),
      },
      {
        path: 'practice-history',
        lazy: async () => ({
          Component: (await import('../pages/PracticeHistoryPage.jsx')).default,
        }),
      },
    ],
  },
]);

export default router;
