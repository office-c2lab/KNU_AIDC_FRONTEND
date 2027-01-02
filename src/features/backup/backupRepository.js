import { backupName } from './backupHistory.js';
import { createMockBackups } from './mockBackups.js';

const databaseName = 'knu-aidc-backups';
const missingFile = '이 백업의 파일을 찾을 수 없습니다.';
const unsavedFailures = new Map();
const mockBackups = createMockBackups(Date.now());

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('history', { keyPath: 'id' });
      request.result.createObjectStore('files');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact(stores, mode, action) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(stores, mode);
      let request;
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () =>
        reject(transaction.error ?? new Error('백업 저장이 중단되었습니다.'));
      try {
        request = action(transaction);
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    });
  } finally {
    database.close();
  }
}

export async function loadBackupHistory() {
  try {
    const saved = await transact('history', 'readonly', transaction =>
      transaction.objectStore('history').getAll()
    );
    return { records: [...saved, ...unsavedFailures.values(), ...mockBackups.records], error: '' };
  } catch {
    return {
      records: [...unsavedFailures.values(), ...mockBackups.records],
      error: '이 브라우저의 백업 이력에 접근할 수 없습니다.',
    };
  }
}

export async function runBackup({ targets, actor, createSnapshot, onStart }) {
  const createdAt = new Date().toISOString();
  const id =
    globalThis.crypto?.randomUUID?.() ??
    Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16)).join('-');
  const name = backupName(createdAt);
  const entry = { id, name, type: 'manual', targets, actor, createdAt };
  onStart?.({ ...entry, status: 'running' });
  let failure = '백업 데이터를 만들 수 없습니다.';

  try {
    const json = JSON.stringify(createSnapshot(createdAt), null, 2);
    const file = new Blob([json], { type: 'application/json' });
    const saved = {
      ...entry,
      status: 'success',
      fileName: `${name}_${id.slice(0, 8)}.json`,
      bytes: file.size,
    };
    failure = '브라우저 저장소에 백업 파일을 저장할 수 없습니다.';
    // Commit the downloadable file and its success entry together.
    await transact(['history', 'files'], 'readwrite', transaction => {
      transaction.objectStore('history').add(saved);
      transaction.objectStore('files').add(file, id);
    });
    return saved;
  } catch {
    const failed = { ...entry, status: 'failure', failure };
    try {
      await transact('history', 'readwrite', transaction =>
        transaction.objectStore('history').add(failed)
      );
      return failed;
    } catch {
      const temporary = { ...failed, temporary: true };
      unsavedFailures.set(id, temporary);
      return temporary;
    }
  }
}

export async function downloadBackup({ id, fileName }) {
  let file = mockBackups.files.get(id);
  if (!file) {
    try {
      file = await transact('files', 'readonly', transaction =>
        transaction.objectStore('files').get(id)
      );
    } catch {
      throw new Error('브라우저 저장소에서 백업 파일을 읽을 수 없습니다.');
    }
  }
  if (!(file instanceof Blob)) throw new Error(missingFile);

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
