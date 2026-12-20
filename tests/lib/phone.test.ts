import { checkMoMoNumber, maskPhone, networkForNumber, normalizePhone, validateGhanaPhone } from '../../src/lib/phone';

describe('phone', () => {
  it('accepts valid Ghana numbers and detects the network', () => {
    expect(validateGhanaPhone('0241234567')).toMatchObject({ valid: true, network: 'MTN' });
    expect(validateGhanaPhone('020 123 4567')).toMatchObject({ valid: true, network: 'Telecel', normalized: '0201234567' });
    expect(validateGhanaPhone('+233 57 123 4567')).toMatchObject({ valid: true, network: 'AirtelTigo', normalized: '0571234567' });
  });

  it('rejects invalid numbers', () => {
    expect(validateGhanaPhone('').valid).toBe(false);
    expect(validateGhanaPhone('024123456').valid).toBe(false); // 9 digits
    expect(validateGhanaPhone('02412345678').valid).toBe(false); // 11 digits
    expect(validateGhanaPhone('1241234567').valid).toBe(false); // no leading 0
    expect(validateGhanaPhone('0211234567').error).toMatch(/prefix/); // unknown prefix
    expect(validateGhanaPhone('02412a4567').valid).toBe(false);
  });

  it('knows every listed prefix', () => {
    for (const p of ['024', '025', '053', '054', '055', '059']) expect(networkForNumber(`${p}1234567`)).toBe('MTN');
    for (const p of ['020', '050']) expect(networkForNumber(`${p}1234567`)).toBe('Telecel');
    for (const p of ['026', '027', '056', '057']) expect(networkForNumber(`${p}1234567`)).toBe('AirtelTigo');
  });

  it('flags a network mismatch without invalidating', () => {
    expect(checkMoMoNumber('0241234567', 'MTN')).toMatchObject({ valid: true, networkMismatch: false });
    expect(checkMoMoNumber('0241234567', 'Telecel')).toMatchObject({ valid: true, networkMismatch: true });
    expect(checkMoMoNumber('02412', 'MTN')).toMatchObject({ valid: false, networkMismatch: false });
  });

  it('normalizes and masks', () => {
    expect(normalizePhone('233241234567')).toBe('0241234567');
    expect(maskPhone('0241234589')).toBe('024•••••89');
  });
});
