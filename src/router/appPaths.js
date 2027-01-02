export const studentPaths = {
  login: '/login',
  twin: '/',
  equipment: '/equipment',
  profile: '/profile',
};

const adminScenarioPath = '/admin/scenario';

export const adminPaths = {
  login: '/admin/login',
  twin: '/admin/digital-twin',
  equipment: '/admin/digital-twin/equipment',
  history: '/admin/practice-history',
  profile: '/admin/profile',
  scenario: adminScenarioPath,
  scenarioRegistration: `${adminScenarioPath}/new`,
  scenarioEdit: `${adminScenarioPath}/:scenarioId/edit`,
  users: '/admin/users',
  backup: '/admin/system-backup',
};
