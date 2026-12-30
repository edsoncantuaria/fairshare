/**
 * Código curto de conferência para comprovantes e cadernos importados.
 * Detecta divergência de conteúdo; não é assinatura criptográfica.
 */
import type { Notebook } from './exportImport';
import type { Group, Transfer } from './types';

export const VALIDITY_DAYS = 7;

/** FNV-1a de 32 bits. */
export function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function verificationCode(payload: string): string {
  const hex = fnv1a(payload).toString(16).toUpperCase().padStart(8, '0');
  return `PR-${hex.slice(0, 4)}-${hex.slice(4)}`;
}

export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function transferReceipt(
  group: Group,
  transfer: Transfer,
  issuedOn: string,
): { code: string; validUntil: string } {
  const payload = JSON.stringify([
    group.id,
    group.name,
    group.baseCurrency,
    transfer.fromMemberId,
    transfer.toMemberId,
    transfer.amountMinor,
    issuedOn,
  ]);
  return { code: verificationCode(payload), validUntil: addDays(issuedOn, VALIDITY_DAYS) };
}

/** Estável entre exportações do mesmo conteúdo: ignora `exportedAt`. */
export function notebookCode(notebook: Notebook): string {
  return verificationCode(JSON.stringify({ ...notebook, exportedAt: undefined }));
}

export interface IdentityChallenge {
  kind: 'digits' | 'name';
  expected: string;
}

function normalizeName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/** Telefone/CPF/CNPJ: últimos 4 dígitos. E-mail, chave aleatória ou sem chave: nome. */
export function identityChallenge(
  pixKey: string | undefined,
  receiverName: string,
): IdentityChallenge {
  const key = pixKey?.trim() ?? '';
  const digits = key.replace(/\D/g, '');
  if (/^[\d\s().+\-/]+$/.test(key) && digits.length >= 4) {
    return { kind: 'digits', expected: digits.slice(-4) };
  }
  return { kind: 'name', expected: normalizeName(receiverName) };
}

export function matchesIdentity(challenge: IdentityChallenge, input: string): boolean {
  const value = challenge.kind === 'digits' ? input.trim() : normalizeName(input);
  return value === challenge.expected;
}
