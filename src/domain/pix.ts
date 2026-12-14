/**
 * Pure EMVCo / Banco Central do Brasil Pix BR Code ("Pix copia e cola") generator.
 * Implements TLV formatting, ASCII sanitization, and CRC16-CCITT (0x1021, init 0xFFFF).
 */

export interface PixPayloadInput {
  pixKey: string;
  merchantName: string;
  merchantCity?: string;
  amountMinor?: number; // BRL cents; omitted when undefined or <= 0
  txid?: string;
  description?: string;
}

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

export function sanitizePixText(input: string, maxLength: number, fallback: string): string {
  const cleaned = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
    .slice(0, maxLength)
    .trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizePixTxid(input?: string): string {
  if (!input) return '***';
  const cleaned = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 25);
  return cleaned.length > 0 ? cleaned : '***';
}

export function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function buildPixPayload(input: PixPayloadInput): string {
  const key = input.pixKey.trim();
  if (!key) {
    throw new Error('Pix key is required');
  }

  const gui = tlv('00', 'br.gov.bcb.pix');
  const keyField = tlv('01', key);
  let descField = '';
  if (input.description) {
    const maxDesc = Math.max(0, 99 - gui.length - keyField.length - 4);
    if (maxDesc > 0) {
      const cleanDesc = sanitizePixText(input.description, Math.min(25, maxDesc), '');
      if (cleanDesc) descField = tlv('02', cleanDesc);
    }
  }
  const merchantAccount = tlv('26', `${gui}${keyField}${descField}`);

  const parts: string[] = [
    tlv('00', '01'), // Payload Format Indicator
    merchantAccount,
    tlv('52', '0000'), // Merchant Category Code
    tlv('53', '986'), // Currency: BRL (ISO 4217 numeric)
  ];

  if (
    typeof input.amountMinor === 'number' &&
    Number.isInteger(input.amountMinor) &&
    input.amountMinor > 0
  ) {
    const major = Math.floor(input.amountMinor / 100);
    const minor = String(input.amountMinor % 100).padStart(2, '0');
    parts.push(tlv('54', `${major}.${minor}`));
  }

  const name = sanitizePixText(input.merchantName, 25, 'FAIRSHARE');
  const city = sanitizePixText(input.merchantCity ?? 'BRASIL', 15, 'BRASIL');
  const txid = sanitizePixTxid(input.txid);

  parts.push(tlv('58', 'BR'));
  parts.push(tlv('59', name));
  parts.push(tlv('60', city));
  parts.push(tlv('62', tlv('05', txid)));

  const withoutCrc = `${parts.join('')}6304`;
  const crc = crc16Ccitt(withoutCrc);
  return `${withoutCrc}${crc}`;
}
