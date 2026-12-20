import { formatGHS, fromPesewas, sumPesewas, toPesewas } from '../../src/lib/money';

describe('money', () => {
  it('formats pesewas as GH₵ with 2 decimals', () => {
    expect(formatGHS(1250)).toBe('GH₵ 12.50');
    expect(formatGHS(0)).toBe('GH₵ 0.00');
    expect(formatGHS(5)).toBe('GH₵ 0.05');
    expect(formatGHS(400)).toBe('GH₵ 4.00');
  });

  it('groups thousands', () => {
    expect(formatGHS(125000)).toBe('GH₵ 1,250.00');
    expect(formatGHS(123456789)).toBe('GH₵ 1,234,567.89');
  });

  it('formats negatives', () => {
    expect(formatGHS(-400)).toBe('-GH₵ 4.00');
  });

  it('converts cedis to pesewas without float errors', () => {
    expect(toPesewas(12.5)).toBe(1250);
    expect(toPesewas(1.005)).toBe(101);
    expect(toPesewas(0.1 + 0.2)).toBe(30);
    expect(toPesewas('19.99')).toBe(1999);
    expect(toPesewas('GH₵ 1,250.00')).toBe(125000);
    expect(toPesewas('abc')).toBe(0);
  });

  it('rounds fractional pesewas when formatting and summing', () => {
    expect(formatGHS(1249.6)).toBe('GH₵ 12.50');
    expect(sumPesewas([100.4, 200.6])).toBe(301);
  });

  it('round-trips', () => {
    expect(fromPesewas(1999)).toBe(19.99);
    expect(toPesewas(fromPesewas(1999))).toBe(1999);
  });
});
