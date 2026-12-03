export type BarcodeFormat = 'EAN-13' | 'EAN-8' | 'UPC-A' | 'UPC-E' | 'GTIN-14' | 'UNKNOWN';

export interface BarcodeValidationResult {
  valid: boolean;
  raw: string;
  normalized: string;
  format: BarcodeFormat;
  checkDigitValid: boolean;
  error?: string;
}

export function computeGtinCheckDigit(digitsWithoutCheck: string): number {
  const reversed = digitsWithoutCheck.split('').reverse();
  let sum = 0;
  for (let i = 0; i < reversed.length; i += 1) {
    const digit = Number.parseInt(reversed[i], 10);
    sum += i % 2 === 0 ? digit * 3 : digit;
  }
  const mod = sum % 10;
  return mod === 0 ? 0 : 10 - mod;
}

export function isValidGtinCheckDigit(digits: string): boolean {
  if (!/^\d+$/.test(digits) || digits.length < 2) {
    return false;
  }
  const body = digits.slice(0, -1);
  const check = Number.parseInt(digits.slice(-1), 10);
  return computeGtinCheckDigit(body) === check;
}

export function expandUpcEToUpcA(upce: string): string | null {
  if (!/^\d{8}$/.test(upce)) return null;
  const numberSystem = upce[0];
  if (numberSystem !== '0' && numberSystem !== '1') return null;
  const d1 = upce[1];
  const d2 = upce[2];
  const d3 = upce[3];
  const d4 = upce[4];
  const d5 = upce[5];
  const d6 = upce[6];
  const check = upce[7];

  let manufacturer = '';
  let item = '';

  if (d6 === '0' || d6 === '1' || d6 === '2') {
    manufacturer = `${d1}${d2}${d6}00`;
    item = `00${d3}${d4}${d5}`;
  } else if (d6 === '3') {
    manufacturer = `${d1}${d2}${d3}00`;
    item = `000${d4}${d5}`;
  } else if (d6 === '4') {
    manufacturer = `${d1}${d2}${d3}${d4}0`;
    item = `0000${d5}`;
  } else {
    manufacturer = `${d1}${d2}${d3}${d4}${d5}`;
    item = `0000${d6}`;
  }

  return `${numberSystem}${manufacturer}${item}${check}`;
}

export function validateAndNormalizeBarcode(input: string): BarcodeValidationResult {
  const trimmed = input.trim();
  const digitsOnly = trimmed.replace(/\s+/g, '');

  if (!/^\d+$/.test(digitsOnly)) {
    return {
      valid: false,
      raw: input,
      normalized: '',
      format: 'UNKNOWN',
      checkDigitValid: false,
      error: 'Barcode must contain digits only.',
    };
  }

  if (![8, 12, 13, 14].includes(digitsOnly.length)) {
    return {
      valid: false,
      raw: input,
      normalized: digitsOnly,
      format: 'UNKNOWN',
      checkDigitValid: false,
      error: 'Barcode must be 8, 12, 13, or 14 digits (EAN-8, UPC-E, UPC-A, EAN-13, or GTIN-14).',
    };
  }

  if (digitsOnly.length === 8) {
    // Could be EAN-8 or UPC-E; try EAN-8 check digit first, then UPC-E expansion
    if (isValidGtinCheckDigit(digitsOnly)) {
      return {
        valid: true,
        raw: input,
        normalized: digitsOnly,
        format: 'EAN-8',
        checkDigitValid: true,
      };
    }
    const expanded = expandUpcEToUpcA(digitsOnly);
    if (expanded && isValidGtinCheckDigit(expanded)) {
      return {
        valid: true,
        raw: input,
        normalized: `0${expanded}`,
        format: 'UPC-E',
        checkDigitValid: true,
      };
    }
    return {
      valid: false,
      raw: input,
      normalized: digitsOnly,
      format: 'EAN-8',
      checkDigitValid: false,
      error: 'Invalid EAN-8 / UPC-E check digit.',
    };
  }

  const checkValid = isValidGtinCheckDigit(digitsOnly);
  let format: BarcodeFormat = 'UNKNOWN';
  let normalized = digitsOnly;

  if (digitsOnly.length === 12) {
    format = 'UPC-A';
    // Preserve leading zeros; OFF handles 12-digit UPC-A and 13-digit EAN-13 seamlessly
    normalized = digitsOnly;
  } else if (digitsOnly.length === 13) {
    format = 'EAN-13';
  } else if (digitsOnly.length === 14) {
    format = 'GTIN-14';
  }

  return {
    valid: checkValid,
    raw: input,
    normalized,
    format,
    checkDigitValid: checkValid,
    error: checkValid ? undefined : `Invalid ${format} check digit.`,
  };
}
