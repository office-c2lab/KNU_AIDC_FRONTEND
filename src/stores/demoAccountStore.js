import { create } from 'zustand';
import { mockAccounts } from '../features/demo/mockAccounts.js';
import {
  createDemoPassword,
  readLegacyDemoPassword,
  verifyDemoPassword,
} from '../features/login/demoPassword.js';

const storageKey = 'knu-aidc-demo-accounts';
export const demoRoles = { admin: '관리자', instructor: '교수자', student: '학생' };

const defaultAccounts = [
  {
    id: 'admin',
    name: '시스템 관리자',
    username: 'aidc-admin',
    email: 'aidc-admin@example.com',
    role: 'admin',
    active: true,
  },
  {
    id: 'user',
    name: '홍길동',
    username: 'aidc-user',
    email: 'aidc-user@example.com',
    role: 'student',
    active: true,
  },
];

const normalizeUsername = username => username.trim().toLowerCase();

function addMockAccounts(accounts) {
  const ids = new Set(accounts.map(account => account.id));
  const usernames = new Set(accounts.map(account => normalizeUsername(account.username)));
  return [
    ...accounts,
    ...mockAccounts.filter(account => !ids.has(account.id) && !usernames.has(account.username)),
  ];
}

const initialAccounts = addMockAccounts(defaultAccounts);

function readAccounts() {
  const stored = localStorage.getItem(storageKey);
  if (stored === null) return initialAccounts;
  const snapshot = JSON.parse(stored);
  // Older browser saves were plain arrays. The new snapshot retains the exact roster after edits.
  return Array.isArray(snapshot) ? addMockAccounts(snapshot) : snapshot.accounts;
}

function loadAccounts() {
  try {
    return readAccounts();
  } catch {
    return initialAccounts;
  }
}

export const useDemoAccountStore = create(() => ({ accounts: loadAccounts() }));

if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      useDemoAccountStore.setState({ accounts: loadAccounts() });
    }
  });
}

const isActiveAdmin = account =>
  account.active &&
  account.role === 'admin' &&
  (!account.requiresPasswordSetup || account.password != null);
const passwordRecord = account => account.password ?? readLegacyDemoPassword(account.id);

function saveAccounts(update) {
  const save = () => {
    const accounts = update(readAccounts());
    localStorage.setItem(storageKey, JSON.stringify({ accounts }));
    useDemoAccountStore.setState({ accounts });
  };
  return navigator.locks ? navigator.locks.request(storageKey, save) : save();
}

export async function loginDemoAccount(username, password, admin) {
  const id = normalizeUsername(username);
  const accounts = readAccounts();
  // An empty ID retains the original quick entry for the two demo accounts.
  const account = accounts.find(item =>
    id ? normalizeUsername(item.username) === id : item.id === (admin ? 'admin' : 'user')
  );
  if (!account) return { error: '아이디 또는 비밀번호가 올바르지 않습니다.' };
  if (!account.active) return { error: '비활성화된 계정입니다.' };
  if ((account.role === 'admin') !== admin) {
    return {
      error: admin ? '관리자 계정으로 로그인해주세요.' : '관리자 로그인 화면을 이용해주세요.',
    };
  }

  const record = passwordRecord(account);
  if (record === null && account.requiresPasswordSetup) {
    return { error: '초기 비밀번호 설정이 필요합니다. 관리자에게 문의해주세요.' };
  }
  if (!(await verifyDemoPassword(record, password))) {
    return { error: '아이디 또는 비밀번호가 올바르지 않습니다.' };
  }
  const latest = readAccounts();
  const current = latest.find(item => item.id === account.id);
  if (
    !current?.active ||
    current.role !== account.role ||
    current.username !== account.username ||
    passwordRecord(current) !== record
  ) {
    return { error: '계정 정보가 변경되었습니다. 다시 로그인해주세요.' };
  }
  useDemoAccountStore.setState({ accounts: latest });
  return { account: current };
}

export function hasAccountPassword(account) {
  return passwordRecord(account) !== null;
}

export async function changeAccountPassword(id, currentPassword, newPassword) {
  const account = readAccounts().find(item => item.id === id);
  if (!account?.active) return '사용할 수 없는 계정입니다.';
  const record = passwordRecord(account);
  if (!(await verifyDemoPassword(record, currentPassword))) {
    return '현재 비밀번호가 올바르지 않습니다.';
  }

  const password = await createDemoPassword(newPassword);
  await saveAccounts(accounts => {
    const latest = accounts.find(item => item.id === id);
    if (!latest?.active || passwordRecord(latest) !== record) {
      throw new Error('계정 또는 비밀번호가 변경되었습니다. 다시 확인해주세요.');
    }
    return accounts.map(item => (item.id === id ? { ...item, password } : item));
  });
  return '';
}

export async function manageDemoAccount(actorId, { id, fields, newPassword, remove = false }) {
  const password = newPassword === undefined ? undefined : await createDemoPassword(newPassword);
  return saveAccounts(accounts => {
    if (!accounts.some(item => item.id === actorId && isActiveAdmin(item))) {
      throw new Error('사용자 관리 권한이 없습니다.');
    }

    const account = accounts.find(item => item.id === id);
    if (id && !account) throw new Error('이미 삭제된 계정입니다.');

    const next = { ...account, ...fields };
    if (!remove) {
      next.name = next.name.trim();
      next.username = next.username.trim();
      next.email = next.email.trim();
      if (!next.name || !next.username) throw new Error('이름과 아이디를 입력해주세요.');
      if (!Object.hasOwn(demoRoles, next.role)) throw new Error('계정 역할을 선택해주세요.');
      if (!account && password === undefined) throw new Error('초기 비밀번호를 입력해주세요.');
      if (
        accounts.some(
          item =>
            item.id !== id && normalizeUsername(item.username) === normalizeUsername(next.username)
        )
      ) {
        throw new Error('이미 사용 중인 아이디입니다.');
      }
      if (password !== undefined) next.password = password;
    }

    const updated = remove
      ? accounts.filter(item => item.id !== id)
      : account
        ? accounts.map(item => (item.id === id ? next : item))
        : [...accounts, { ...next, id: crypto.randomUUID() }];
    if (!updated.some(isActiveAdmin)) {
      throw new Error('활성 상태의 관리자 계정이 한 개 이상 필요합니다.');
    }
    return updated;
  });
}
