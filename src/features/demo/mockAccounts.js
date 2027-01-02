// Fictional accounts for the demo roster. Student IDs also key their practice records.
const students = [
  ['김민준', '2024102141'],
  ['이서윤', '2024102147'],
  ['박지우', '2024102153'],
  ['최도현', '2023102086'],
  ['정하은', '2024102164'],
  ['강서준', '2023102112'],
  ['조하린', '2024102172'],
  ['윤시우', '2025102105'],
  ['장수아', '2024102181', false],
  ['임예준', '2023102129'],
  ['한지민', '2025102121'],
  ['오유나', '2024102195'],
  ['신현우', '2025102146'],
  ['서지안', '2025102152'],
  ['권태윤', '2024102216'],
  ['송다은', '2025102167'],
  ['유건우', '2023102168', false],
  ['배소율', '2025102183'],
  ['문지호', '2024102237'],
  ['남수빈', '2025102194'],
  ['노준호', '2026102041'],
  ['이채원', '2026102058'],
  ['고은재', '2024102249'],
  ['백민서', '2025102217'],
  ['홍유찬', '2026102073'],
  ['전서아', '2026102086'],
  ['황도윤', '2025102245'],
  ['강유진', '2026102098', false],
  ['안서현', '2026102104'],
  ['김지후', '2026102116'],
];

function mockAccount(name, username, role, active = true) {
  const domain = role === 'student' ? 'student.example' : 'aidc.example';
  return {
    id: `mock-${username}`,
    name,
    username,
    email: `${username}@${domain}`,
    role,
    active,
    requiresPasswordSetup: true,
  };
}

export const mockStudentAccounts = students.map(([name, username, active]) =>
  mockAccount(name, username, 'student', active)
);

export const mockAccounts = [
  mockAccount('박수현', 'aidc-ops', 'admin'),
  mockAccount('이준석', 'prof.junseok', 'instructor'),
  mockAccount('김현정', 'prof.hyeonjeong', 'instructor'),
  mockAccount('최민호', 'prof.minho', 'instructor'),
  ...mockStudentAccounts,
];
