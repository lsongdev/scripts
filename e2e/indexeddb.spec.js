import { expect, test } from '@playwright/test';

test('IndexedDB upgrades a native database and reports blocked upgrades', async ({ page }) => {
  await page.goto('/tests/blank.html');
  const result = await page.evaluate(async () => {
    const { openDatabase } = await import('/storage/indexeddb.js');
    const upgrades = [];
    const first = await openDatabase('upgrade-test', {
      version: 1,
      upgrade(db, { oldVersion, newVersion, transaction }) {
        upgrades.push([oldVersion, newVersion, transaction.mode]);
        db.createObjectStore('notes');
      },
    });
    let blocked;
    const second = await openDatabase('upgrade-test', {
      version: 2,
      onBlocked({ oldVersion, newVersion }) {
        blocked = [oldVersion, newVersion];
        first.close();
      },
      upgrade(db, { oldVersion, newVersion, transaction }) {
        upgrades.push([oldVersion, newVersion, transaction.mode]);
        db.createObjectStore('tags');
      },
    });
    second.close();

    let upgradeError;
    try {
      await openDatabase('upgrade-test', {
        version: 3,
        upgrade(db) {
          db.createObjectStore('unfinished');
          throw new Error('Migration stopped');
        },
      });
    } catch (error) {
      upgradeError = error.message;
    }
    const database = await openDatabase('upgrade-test');
    const result = {
      upgrades, blocked, upgradeError, version: database.version, stores: [...database.objectStoreNames],
    };
    database.close();
    return result;
  });

  expect(result).toEqual({
    upgrades: [[0, 1, 'versionchange'], [1, 2, 'versionchange']],
    blocked: [1, 2],
    upgradeError: 'Migration stopped',
    version: 2,
    stores: ['notes', 'tags'],
  });
});

test('IndexedDB waits for commit and rolls back failed transactions', async ({ page }) => {
  await page.goto('/tests/blank.html');
  const result = await page.evaluate(async () => {
    const { openDatabase, requestResult, runTransaction, transactionDone } = await import('/storage/indexeddb.js');
    const database = await openDatabase('transaction-test', {
      upgrade(db) { db.createObjectStore('notes'); },
    });
    const key = await runTransaction(database, 'notes', 'readwrite', transaction =>
      requestResult(transaction.objectStore('notes').put('Saved', 'a')));

    let lateAbort;
    try {
      await runTransaction(database, 'notes', 'readwrite', transaction => {
        const request = transaction.objectStore('notes').put('Uncommitted', 'late');
        request.addEventListener('success', () => transaction.abort());
        return requestResult(request);
      });
    } catch (error) {
      lateAbort = error.name;
    }

    let transactionError;
    try {
      await runTransaction(database, 'notes', 'readwrite', async transaction => {
        const notes = transaction.objectStore('notes');
        await requestResult(notes.put('Uncommitted', 'b'));
        await requestResult(notes.add('Duplicate', 'a'));
      });
    } catch (error) {
      transactionError = error.name;
    }
    let abortError;
    const transaction = database.transaction('notes', 'readwrite');
    const done = transactionDone(transaction);
    transaction.abort();
    try {
      await done;
    } catch (error) {
      abortError = error.name;
    }
    const records = await runTransaction(database, 'notes', 'readonly', tx =>
      requestResult(tx.objectStore('notes').getAll()));
    database.close();
    return { key, lateAbort, transactionError, abortError, records };
  });

  expect(result).toEqual({
    key: 'a',
    lateAbort: 'AbortError',
    transactionError: 'ConstraintError',
    abortError: 'AbortError',
    records: ['Saved'],
  });
});

test('IndexedDB example persists, updates, and deletes a note', async ({ page }) => {
  await page.goto('/examples/');
  await page.getByRole('link', { name: 'IndexedDB', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Local notes' })).toBeVisible();
  const save = page.getByRole('button', { name: 'Save note' });
  const note = page.getByRole('listitem');

  async function saveNote(text) {
    await page.getByRole('textbox', { name: 'Title' }).fill('Draft');
    await page.getByRole('textbox', { name: 'Note', exact: true }).fill(text);
    await save.click();
    await expect(note).toContainText(`Draft: ${text}`);
  }

  await saveNote('First version');
  await page.reload();
  await expect(note).toContainText('Draft: First version');
  await saveNote('Updated version');
  await page.getByRole('button', { name: 'Delete note: Draft' }).click();
  await expect(note).toHaveCount(0);
  await page.reload();
  await expect(save).toBeEnabled();
  await expect(note).toHaveCount(0);
});
