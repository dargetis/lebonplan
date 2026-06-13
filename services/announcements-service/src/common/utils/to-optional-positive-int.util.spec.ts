import { toOptionalPositiveInt } from './to-optional-positive-int.util';

describe('toOptionalPositiveInt', () => {
  it('returns undefined for empty values', () => {
    expect(toOptionalPositiveInt(undefined)).toBeUndefined();
    expect(toOptionalPositiveInt(null)).toBeUndefined();
    expect(toOptionalPositiveInt('')).toBeUndefined();
    expect(toOptionalPositiveInt('   ')).toBeUndefined();
  });

  it('returns undefined for zero or negative values', () => {
    expect(toOptionalPositiveInt(0)).toBeUndefined();
    expect(toOptionalPositiveInt('0')).toBeUndefined();
    expect(toOptionalPositiveInt(-5)).toBeUndefined();
  });

  it('parses positive integers from numbers and strings', () => {
    expect(toOptionalPositiveInt(1000)).toBe(1000);
    expect(toOptionalPositiveInt('250')).toBe(250);
    expect(toOptionalPositiveInt(' 42 ')).toBe(42);
  });
});
