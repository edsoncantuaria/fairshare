import { formatPixOrPhone, isValidCpf, toPixKey } from '../../src/domain/masks';

describe('formatPixOrPhone', () => {
  test('formats mobile, landline, CPF and CNPJ from digits', () => {
    expect(formatPixOrPhone('11987654321')).toBe('(11) 98765-4321');
    expect(formatPixOrPhone('2133334444')).toBe('(21) 3333-4444');
    expect(formatPixOrPhone('52998224725')).toBe('529.982.247-25');
    expect(formatPixOrPhone('11222333000181')).toBe('11.222.333/0001-81');
  });

  test('is idempotent', () => {
    expect(formatPixOrPhone('(11) 98765-4321')).toBe('(11) 98765-4321');
    expect(formatPixOrPhone('529.982.247-25')).toBe('529.982.247-25');
  });

  test('leaves e-mail, random key, international and partial values untouched', () => {
    for (const value of [
      'ana@example.com',
      '123e4567-e89b-12d3-a456-426614174000',
      '+5511987654321',
      '12345',
      '',
    ]) {
      expect(formatPixOrPhone(value)).toBe(value);
    }
  });

  test('validates CPF check digits', () => {
    expect(isValidCpf('52998224725')).toBe(true);
    expect(isValidCpf('52998224724')).toBe(false);
    expect(isValidCpf('11111111111')).toBe(false);
  });
});

describe('toPixKey', () => {
  test('converts masked values to the BR Code key format', () => {
    expect(toPixKey('(11) 98765-4321')).toBe('+5511987654321');
    expect(toPixKey('11987654321')).toBe('+5511987654321');
    expect(toPixKey('529.982.247-25')).toBe('52998224725');
    expect(toPixKey('11.222.333/0001-81')).toBe('11222333000181');
    expect(toPixKey('ana@example.com')).toBe('ana@example.com');
  });
});
