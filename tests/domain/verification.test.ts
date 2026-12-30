import { exportNotebook } from '../../src/domain/exportImport';
import type { Group } from '../../src/domain/types';
import {
  addDays,
  fnv1a,
  identityChallenge,
  matchesIdentity,
  notebookCode,
  transferReceipt,
  verificationCode,
} from '../../src/domain/verification';

const group: Group = {
  id: 'g1',
  name: 'Trip',
  baseCurrency: 'EUR',
  members: [
    { id: 'a', name: 'Alice', color: '#111111' },
    { id: 'b', name: 'Bob', color: '#222222' },
  ],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};
const transfer = { fromMemberId: 'a', toMemberId: 'b', amountMinor: 1000 };

describe('verification', () => {
  test('uses FNV-1a and the PR-XXXX-XXXX format', () => {
    expect(fnv1a('a')).toBe(0xe40c292c);
    expect(verificationCode('a')).toBe('PR-E40C-292C');
  });

  test('receipt is deterministic, changes with values and expires in 7 days', () => {
    const receipt = transferReceipt(group, transfer, '2026-12-28');
    expect(receipt).toEqual(transferReceipt(group, transfer, '2026-12-28'));
    expect(receipt.validUntil).toBe('2027-01-04');
    expect(transferReceipt(group, { ...transfer, amountMinor: 1001 }, '2026-12-28').code).not.toBe(
      receipt.code,
    );
  });

  test('addDays crosses month boundaries', () => {
    expect(addDays('2028-02-25', 7)).toBe('2028-03-03');
  });

  test('notebook code ignores export time but not content', () => {
    const first = exportNotebook(group, [], [], {}, '2026-01-01T00:00:00Z');
    const later = exportNotebook(group, [], [], {}, '2026-02-01T00:00:00Z');
    const renamed = exportNotebook({ ...group, name: 'Other' }, [], [], {}, first.exportedAt);
    expect(notebookCode(first)).toBe(notebookCode(later));
    expect(notebookCode(first)).not.toBe(notebookCode(renamed));
  });

  test('asks for last 4 digits on numeric keys and for the name otherwise', () => {
    const digits = identityChallenge('(11) 98765-4321', 'José');
    expect(matchesIdentity(digits, '4321')).toBe(true);
    expect(matchesIdentity(digits, '0000')).toBe(false);
    const name = identityChallenge('jose@example.com', 'José');
    expect(name.kind).toBe('name');
    expect(matchesIdentity(name, ' jose ')).toBe(true);
    expect(matchesIdentity(identityChallenge(undefined, 'José'), '')).toBe(false);
  });
});
