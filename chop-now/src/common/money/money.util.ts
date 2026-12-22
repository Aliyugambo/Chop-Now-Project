export type Kobo = number;

const MAX_SAFE_KOBO = Number.MAX_SAFE_INTEGER;

export function isValidNairaString(value: string): boolean {
  return /^\d+(\.\d{1,2})?$/.test(value.trim());
}

export function nairaToKobo(input: string | number): Kobo {
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) throw new Error('Invalid monetary amount');
    input = input.toFixed(2);
  }
  const trimmed = input.trim();
  if (!isValidNairaString(trimmed)) throw new Error('Invalid monetary amount');
  const [whole, frac = ''] = trimmed.split('.');
  const padded = (frac + '00').slice(0, 2);
  const kobo = Number(whole) * 100 + Number(padded);
  if (!Number.isSafeInteger(kobo) || kobo > MAX_SAFE_KOBO) throw new Error('Amount out of safe range');
  return kobo;
}

export function koboToNairaString(kobo: Kobo): string {
  if (!Number.isSafeInteger(kobo) || kobo < 0) throw new Error('Invalid kobo amount');
  const whole = Math.floor(kobo / 100);
  const frac = (kobo % 100).toString().padStart(2, '0');
  return `${whole}.${frac}`;
}

export function serializeKobo(kobo: Kobo): number {
  if (!Number.isSafeInteger(kobo)) throw new Error('Invalid kobo amount');
  return kobo;
}
