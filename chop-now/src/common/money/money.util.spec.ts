import { nairaToKobo, koboToNairaString, isValidNairaString, serializeKobo } from './money.util';

describe('money.util', () => {
  it('converts whole naira', () => {
    expect(nairaToKobo('100')).toBe(10000);
  });
  it('converts fractional naira', () => {
    expect(nairaToKobo('250.50')).toBe(25050);
  });
  it('one kobo', () => {
    expect(nairaToKobo('0.01')).toBe(1);
  });
  it('number input', () => {
    expect(nairaToKobo(100)).toBe(10000);
  });
  it('formats kobo', () => {
    expect(koboToNairaString(25050)).toBe('250.50');
  });
  it('validates strings', () => {
    expect(isValidNairaString('100.5')).toBe(true);
    expect(isValidNairaString('100.555')).toBe(false);
    expect(isValidNairaString('-1')).toBe(false);
  });
  it('rejects invalid', () => {
    expect(() => nairaToKobo('abc')).toThrow();
    expect(() => nairaToKobo(-1)).toThrow();
  });
  it('serializes', () => {
    expect(serializeKobo(10000)).toBe(10000);
  });
});
