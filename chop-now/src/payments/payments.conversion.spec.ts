import { nairaToKobo } from '@/common/money/money.util';

describe('payment conversion characterization', () => {
  it('converts 100 naira to 10000 kobo', () => {
    expect(nairaToKobo('100')).toBe(10000);
  });
  it('converts 12.34 naira', () => {
    expect(nairaToKobo('12.34')).toBe(1234);
  });
});
