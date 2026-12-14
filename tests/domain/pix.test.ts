import {
  buildPixPayload,
  crc16Ccitt,
  sanitizePixText,
  sanitizePixTxid,
} from '../../src/domain/pix';

describe('Pix EMV / BR Code generator', () => {
  test('crc16Ccitt matches standard check value for 123456789', () => {
    expect(crc16Ccitt('123456789')).toBe('29B1');
  });

  test('generates valid EMV payload with amount and valid CRC', () => {
    const payload = buildPixPayload({
      pixKey: 'edson@email.com',
      merchantName: 'Edson Cantuária',
      merchantCity: 'São Paulo',
      amountMinor: 55700,
      txid: 'FAIRSHARE01',
    });

    expect(payload.startsWith('000201')).toBe(true);
    expect(payload).toContain('0014br.gov.bcb.pix');
    expect(payload).toContain('0115edson@email.com');
    expect(payload).toContain('52040000');
    expect(payload).toContain('5303986');
    expect(payload).toContain('5406557.00');
    expect(payload).toContain('5802BR');
    expect(payload).toContain('5915EDSON CANTUARIA');
    expect(payload).toContain('6009SAO PAULO');
    expect(payload).toContain('62150511FAIRSHARE01');
    expect(payload).toMatch(/6304[0-9A-F]{4}$/);

    // Verify trailing CRC matches recomputed CRC16-CCITT
    const body = payload.slice(0, -4);
    const crc = payload.slice(-4);
    expect(crc).toBe(crc16Ccitt(body));
  });

  test('omits amount tag 54 when amountMinor is omitted or zero', () => {
    const noAmount = buildPixPayload({
      pixKey: '11999990102',
      merchantName: 'Bruno',
    });
    expect(noAmount).not.toContain('540');
    expect(noAmount).toContain('62070503***');

    const zeroAmount = buildPixPayload({
      pixKey: '11999990102',
      merchantName: 'Bruno',
      amountMinor: 0,
    });
    expect(zeroAmount).toBe(noAmount);
  });

  test('sanitizes accents and special characters in name, city, and txid', () => {
    expect(sanitizePixText('José & Maria — Café!', 25, 'FALLBACK')).toBe('JOSE MARIA CAFE');
    expect(sanitizePixText('   ', 15, 'BRASIL')).toBe('BRASIL');
    expect(sanitizePixTxid('viagem-lençóis#44')).toBe('viagemlencois44');
    expect(sanitizePixTxid('')).toBe('***');
  });

  test('throws on empty pixKey', () => {
    expect(() =>
      buildPixPayload({
        pixKey: '   ',
        merchantName: 'Ana',
      }),
    ).toThrow('Pix key is required');
  });
});
