const storageKey = accountType => `knu-aidc-demo-password-${accountType}`;

function readDemoPassword(accountType) {
  try {
    return localStorage.getItem(storageKey(accountType));
  } catch {
    return null;
  }
}

async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600_000 },
    key,
    256
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

async function matchesPassword(record, password) {
  const { salt, verifier } = JSON.parse(record);
  return (await derivePassword(password, Uint8Array.from(salt))) === verifier;
}

export function hasDemoPassword(accountType) {
  return readDemoPassword(accountType) !== null;
}

export async function verifyDemoPassword(accountType, password) {
  const record = readDemoPassword(accountType);
  if (record === null) return true;
  return (await matchesPassword(record, password)) && readDemoPassword(accountType) === record;
}

export async function changeDemoPassword(accountType, currentPassword, newPassword) {
  const record = readDemoPassword(accountType);
  if (record !== null && !(await matchesPassword(record, currentPassword))) {
    return '현재 비밀번호가 올바르지 않습니다.';
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const verifier = await derivePassword(newPassword, salt);
  if (readDemoPassword(accountType) !== record) {
    return '다른 탭에서 비밀번호가 변경되었습니다. 현재 비밀번호를 다시 확인해주세요.';
  }
  localStorage.setItem(
    storageKey(accountType),
    JSON.stringify({ salt: Array.from(salt), verifier })
  );
  return '';
}
