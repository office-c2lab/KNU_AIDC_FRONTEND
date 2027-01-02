export function readLegacyDemoPassword(accountId) {
  try {
    return localStorage.getItem(`knu-aidc-demo-password-${accountId}`);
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

export async function verifyDemoPassword(record, password) {
  if (record === null) return true;
  const { salt, verifier } = JSON.parse(record);
  return (await derivePassword(password, Uint8Array.from(salt))) === verifier;
}

export async function createDemoPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const verifier = await derivePassword(password, salt);
  return JSON.stringify({ salt: Array.from(salt), verifier });
}
