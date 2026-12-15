/** Resolve a pending IndexedDB request with its native result. */
export function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result), { once: true });
    request.addEventListener('error', () => reject(request.error), { once: true });
  });
}

/** Resolve on commit and reject on abort. Observe the transaction as soon as it starts. */
export function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.addEventListener('complete', () => resolve(), { once: true });
    transaction.addEventListener('abort', () => {
      reject(transaction.error ?? new DOMException('Transaction aborted', 'AbortError'));
    }, { once: true });
  });
}

function abortIfActive(transaction) {
  try {
    transaction.abort();
  } catch (error) {
    if (error.name !== 'InvalidStateError') throw error;
  }
}

/**
 * Open a native IDBDatabase. The synchronous upgrade callback receives the
 * database, version numbers, and native versionchange transaction.
 */
export function openDatabase(name, {
  version,
  upgrade,
  onBlocked,
  indexedDB = globalThis.indexedDB,
} = {}) {
  return new Promise((resolve, reject) => {
    if (!indexedDB) throw new ReferenceError('IndexedDB is required');
    const request = indexedDB.open(name, version);
    let upgradeFailure;

    if (upgrade) request.addEventListener('upgradeneeded', event => {
      const { oldVersion, newVersion } = event;
      const transaction = request.transaction;
      try {
        const result = upgrade(request.result, { oldVersion, newVersion, transaction });
        if (typeof result?.then === 'function') {
          Promise.resolve(result).catch(() => {});
          throw new TypeError('The IndexedDB upgrade callback must be synchronous');
        }
      } catch (error) {
        upgradeFailure = { error };
        abortIfActive(transaction);
      }
    }, { once: true });

    if (onBlocked) request.addEventListener('blocked', onBlocked, { once: true });
    request.addEventListener('error', () => {
      reject(upgradeFailure ? upgradeFailure.error : request.error);
    }, { once: true });
    request.addEventListener('success', () => resolve(request.result), { once: true });
  });
}

/**
 * Run operations on a native transaction. Await IndexedDB requests inside
 * operation, and keep unrelated async work outside the transaction.
 */
export async function runTransaction(database, storeNames, mode, operation) {
  const transaction = database.transaction(storeNames, mode);
  const done = transactionDone(transaction);

  try {
    const [result] = await Promise.all([operation(transaction), done]);
    return result;
  } catch (error) {
    abortIfActive(transaction);
    await done.catch(() => {});
    throw error;
  }
}
