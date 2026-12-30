/** Máscaras de telefone BR, CPF e CNPJ para o campo de chave Pix. */

const NUMERIC_KEY = /^[\d\s().\-/]+$/;

function cpfCheckDigit(digits: string, length: number): number {
  let sum = 0;
  for (let i = 0; i < length; i++) sum += Number(digits[i]) * (length + 1 - i);
  const rest = (sum * 10) % 11;
  return rest === 10 ? 0 : rest;
}

export function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  return (
    cpfCheckDigit(digits, 9) === Number(digits[9]) &&
    cpfCheckDigit(digits, 10) === Number(digits[10])
  );
}

/**
 * Formata quando o valor é só numérico; e-mail e chave aleatória ficam intactos.
 * Aplicar no blur, para nunca mascarar o começo de um valor ainda em digitação.
 */
export function formatPixOrPhone(input: string): string {
  const value = input.trim();
  if (!NUMERIC_KEY.test(value)) return input;
  const d = value.replace(/\D/g, '');
  if (d.length === 14) {
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  }
  if (d.length === 11 && isValidCpf(d) && !value.startsWith('(')) {
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  }
  if (d.length === 11 && d[2] === '9') return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return input;
}

/** Converte a chave exibida para o formato que o BR Code do Pix aceita. */
export function toPixKey(stored: string): string {
  const value = stored.trim();
  if (!NUMERIC_KEY.test(value)) return value;
  const formatted = formatPixOrPhone(value);
  const digits = value.replace(/\D/g, '');
  if (formatted.startsWith('(')) return `+55${digits}`;
  return digits.length === 11 || digits.length === 14 ? digits : value;
}
