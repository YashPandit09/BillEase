import {
  computeTotals,
  numberToWords,
  amountToWords,
  financialYear,
  nextInvoiceNumber,
  bumpCounter,
  parseInvoiceNumber,
  rateForDiameter,
  buildDescription,
} from './invoice';

// The exact line items from the legacy bill no 582.
const bill582Items = [
  380, 1190, 130, 60, 550, 100, 90, 185, 725, 1885,
  330, 190, 1050, 130, 60, 60, 165, 370, 1595, 240, 120,
].map((total) => ({ total }));

const kulswamini = { id: 1, stateCode: '27' };

describe('computeTotals', () => {
  test('reproduces bill 582 exactly (intrastate CGST+SGST)', () => {
    const customer = { stateCode: '27' }; // Maharashtra -> intrastate
    const t = computeTotals(bill582Items, kulswamini, customer);

    expect(t.subTotal).toBe(9605);
    expect(t.interstate).toBe(false);
    expect(t.cgstRate).toBe(6);
    expect(t.cgstAmt).toBe(576); // 576.30 rounded to whole rupee, as on the bill
    expect(t.sgstAmt).toBe(576);
    expect(t.igstRate).toBe(0);
    expect(t.igstAmt).toBe(0);
    expect(t.totalTax).toBe(1152);
    expect(t.amountAfterTax).toBe(10757);
    expect(t.amountInWords).toBe('Ten thousand seven hundred fifty seven only');
  });

  test('switches to IGST 12% for an out-of-state customer', () => {
    const customer = { stateCode: '24' }; // Gujarat -> interstate
    const t = computeTotals(bill582Items, kulswamini, customer);

    expect(t.interstate).toBe(true);
    expect(t.cgstAmt).toBe(0);
    expect(t.sgstAmt).toBe(0);
    expect(t.igstRate).toBe(12);
    expect(t.igstAmt).toBe(1153); // 12% of 9605 = 1152.6 -> 1153
    expect(t.totalTax).toBe(1153);
    expect(t.amountAfterTax).toBe(10758);
  });

  test('treats an unknown customer state as intrastate', () => {
    const t = computeTotals(bill582Items, kulswamini, { stateCode: '' });
    expect(t.interstate).toBe(false);
    expect(t.totalTax).toBe(1152);
  });
});

describe('numberToWords / amountToWords', () => {
  test.each([
    [0, 'zero'],
    [7, 'seven'],
    [57, 'fifty seven'],
    [757, 'seven hundred fifty seven'],
    [10757, 'ten thousand seven hundred fifty seven'],
    [100000, 'one lakh'],
    [10000000, 'one crore'],
  ])('numberToWords(%i) = %s', (n, expected) => {
    expect(numberToWords(n)).toBe(expected);
  });

  test('amountToWords capitalises and appends "only"', () => {
    expect(amountToWords(10757)).toBe('Ten thousand seven hundred fifty seven only');
  });
});

describe('financial year', () => {
  test.each([
    ['28-01-2020', '19/20'], // Jan falls in FY 2019-20
    ['2020-04-01', '20/21'], // 1 Apr starts the new FY
    ['2020-03-31', '19/20'], // 31 Mar is still the old FY
  ])('financialYear(%s) = %s', (date, expected) => {
    expect(financialYear(date)).toBe(expected);
  });
});

describe('invoice numbering', () => {
  test('next number starts at 1 for a fresh financial year', () => {
    expect(nextInvoiceNumber({ id: 1 }, '28-01-2020', {})).toBe('1-19/20');
  });

  test('counter advances per seller and financial year', () => {
    let counters = {};
    counters = bumpCounter(counters, 1, '19/20', 1);
    expect(nextInvoiceNumber({ id: 1 }, '28-01-2020', counters)).toBe('2-19/20');
    // A different seller is tracked separately.
    expect(nextInvoiceNumber({ id: 2 }, '28-01-2020', counters)).toBe('1-19/20');
  });

  test('parseInvoiceNumber round-trips the format', () => {
    expect(parseInvoiceNumber('582-19/20')).toEqual({ seq: 582, fy: '19/20' });
    expect(parseInvoiceNumber('not-a-number')).toBeNull();
  });
});

describe('line item helpers', () => {
  const product = { defaultRate: 60, rates: { '10': 70, '8': 65 } };

  test('rateForDiameter prefers the diameter-specific rate', () => {
    expect(rateForDiameter(product, '10')).toBe(70);
    expect(rateForDiameter(product, '8')).toBe(65);
    expect(rateForDiameter(product, '99')).toBe(60); // falls back to default
    expect(rateForDiameter(product, '')).toBe(60);
  });

  test('buildDescription prefixes the diameter', () => {
    expect(buildDescription('Carbide Endmill Cutter Face', '10')).toBe('Ø10 Carbide Endmill Cutter Face');
    expect(buildDescription('Carbide Endmill Cutter Face', '')).toBe('Carbide Endmill Cutter Face');
    // Strips an existing Ø prefix before re-applying.
    expect(buildDescription('Ø8 Carbide Ballnose Cutter', '6')).toBe('Ø6 Carbide Ballnose Cutter');
  });
});
