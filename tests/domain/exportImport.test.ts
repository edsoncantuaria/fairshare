import {
  exportNotebook,
  serializeNotebook,
  parseNotebook,
  detectImportDuplicates,
  mergeImported,
  SCHEMA_VERSION,
} from '../../src/domain/exportImport';
import type { Group } from '../../src/domain/types';

const group: Group = {
  id: 'g1',
  name: 'Trip',
  baseCurrency: 'USD',
  members: [
    { id: 'a', name: 'Alice', color: '#111111' },
    { id: 'b', name: 'Bob', color: '#222222' },
  ],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('export/import', () => {
  test('round trip JSON with version', () => {
    const nb = exportNotebook(
      group,
      [
        {
          id: 'e1',
          groupId: 'g1',
          description: 'Lunch',
          amountMinor: 2000,
          currency: 'USD',
          date: '2026-01-02',
          payerId: 'a',
          participantIds: ['a', 'b'],
          splitMode: 'equal',
          shares: [],
          category: 'food',
          createdAt: '2026-01-02T00:00:00Z',
          updatedAt: '2026-01-02T00:00:00Z',
        },
      ],
      [],
      {},
      '2026-01-03T00:00:00Z',
    );
    expect(nb.schemaVersion).toBe(SCHEMA_VERSION);
    const json = serializeNotebook(nb);
    const parsed = parseNotebook(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.notebook.group.name).toBe('Trip');
      expect(parsed.notebook.expenses).toHaveLength(1);
    }
  });

  test('rejects invalid JSON', () => {
    const r = parseNotebook('{nope');
    expect(r.ok).toBe(false);
  });

  test('rejects missing schema version', () => {
    const r = parseNotebook(JSON.stringify({ group: {} }));
    expect(r.ok).toBe(false);
  });

  test('rejects mismatched groupId', () => {
    const nb = {
      schemaVersion: 1,
      exportedAt: '2026-01-03T00:00:00Z',
      group,
      expenses: [
        {
          id: 'e1',
          groupId: 'other',
          description: 'Lunch',
          amountMinor: 2000,
          currency: 'USD',
          date: '2026-01-02',
          payerId: 'a',
          participantIds: ['a', 'b'],
          splitMode: 'equal',
          shares: [],
          category: 'food',
          createdAt: '2026-01-02T00:00:00Z',
          updatedAt: '2026-01-02T00:00:00Z',
        },
      ],
      settlements: [],
      rates: [],
    };
    const r = parseNotebook(JSON.stringify(nb));
    expect(r.ok).toBe(false);
  });

  test('detects duplicates on import', () => {
    const nb = exportNotebook(
      group,
      [
        {
          id: 'e1',
          groupId: 'g1',
          description: 'Lunch',
          amountMinor: 2000,
          currency: 'USD',
          date: '2026-01-02',
          payerId: 'a',
          participantIds: ['a', 'b'],
          splitMode: 'equal',
          shares: [],
          category: 'food',
          createdAt: '2026-01-02T00:00:00Z',
          updatedAt: '2026-01-02T00:00:00Z',
        },
      ],
      [],
      {},
      '2026-01-03T00:00:00Z',
    );
    const dups = detectImportDuplicates(nb, ['e1'], []);
    expect(dups.duplicateExpenseIds).toEqual(['e1']);
  });

  test('merge skips duplicates', () => {
    const nb = exportNotebook(
      group,
      [
        {
          id: 'e1',
          groupId: 'g1',
          description: 'Lunch',
          amountMinor: 2000,
          currency: 'USD',
          date: '2026-01-02',
          payerId: 'a',
          participantIds: ['a', 'b'],
          splitMode: 'equal',
          shares: [],
          category: 'food',
          createdAt: '2026-01-02T00:00:00Z',
          updatedAt: '2026-01-02T00:00:00Z',
        },
      ],
      [],
      {},
      '2026-01-03T00:00:00Z',
    );
    const merged = mergeImported(
      nb,
      nb.expenses as unknown as import('../../src/domain/types').Expense[],
      [],
    );
    expect(merged.addedExpenses).toBe(0);
    expect(merged.expenses).toHaveLength(1);
  });

  test('round trips member pixKey and remains compatible with notebooks without pixKey', () => {
    const groupWithPix: Group = {
      ...group,
      members: [
        { id: 'a', name: 'Alice', color: '#9A5B13', pixKey: 'alice@email.com' },
        { id: 'b', name: 'Bob', color: '#0284C7' },
      ],
    };
    const nb = exportNotebook(groupWithPix, [], [], {}, '2026-01-03T00:00:00Z');
    const parsed = parseNotebook(serializeNotebook(nb));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.notebook.group.members[0].pixKey).toBe('alice@email.com');
      expect(parsed.notebook.group.members[1].pixKey).toBeUndefined();
    }

    const legacyNb = exportNotebook(group, [], [], {}, '2026-01-03T00:00:00Z');
    const parsedLegacy = parseNotebook(serializeNotebook(legacyNb));
    expect(parsedLegacy.ok).toBe(true);
    if (parsedLegacy.ok) {
      expect(parsedLegacy.notebook.group.members[0].pixKey).toBeUndefined();
    }
  });
});
