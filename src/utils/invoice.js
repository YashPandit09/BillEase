// Pure invoice helpers: tax math, number-to-words, invoice numbering, descriptions.
// Kept free of React/localStorage so they can be unit-tested in isolation.

const MAHARASHTRA = '27';

// --- date helpers -----------------------------------------------------------

export function toDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  if (typeof value === 'string') {
    const s = value.trim();
    let m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/); // dd-mm-yyyy / dd/mm/yy
    if (m) {
      const d = parseInt(m[1], 10);
      const mo = parseInt(m[2], 10);
      const y = m[3].length === 2 ? 2000 + parseInt(m[3], 10) : parseInt(m[3], 10);
      return new Date(y, mo - 1, d);
    }
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); // yyyy-mm-dd
    if (m) return new Date(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10));
    const parsed = new Date(s);
    if (!isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function todayString() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
}

// First letters of up to two words, e.g. "Kulswamini Grinding Works" -> "KG".
export function initials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

// yyyy-mm-dd for <input type="date"> values. Returns '' for blank or
// non-single-date strings (e.g. legacy "11/12/19, 21/12/19").
export function toISODate(value) {
  if (!value) return '';
  const s = String(value).trim();
  if (!/^(\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}-\d{1,2}-\d{1,2})$/.test(s)) return '';
  const d = toDate(s);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// dd-mm-yyyy for display / PDF.
export function toDisplayDate(value) {
  if (!value) return '';
  const d = toDate(value);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
}

// Indian financial year (April–March), e.g. 28-01-2020 -> "19/20".
export function financialYear(date) {
  const d = toDate(date);
  const startYear = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  const yy = (n) => String(n).slice(-2).padStart(2, '0');
  return `${yy(startYear)}/${yy(startYear + 1)}`;
}

// --- invoice numbering ------------------------------------------------------

export function formatInvoiceNumber(seq, fy) {
  return `${seq}-${fy}`;
}

export function parseInvoiceNumber(invoiceNo) {
  const m = String(invoiceNo || '').match(/^(\d+)-(\d{2}\/\d{2})$/);
  return m ? { seq: parseInt(m[1], 10), fy: m[2] } : null;
}

export function nextSequence(counters, sellerId, fy) {
  const last = (counters && counters[sellerId] && counters[sellerId][fy]) || 0;
  return last + 1;
}

// Peek the next number for a seller/date without mutating the counter.
export function nextInvoiceNumber(seller, date, counters) {
  const fy = financialYear(date);
  return formatInvoiceNumber(nextSequence(counters, seller.id, fy), fy);
}

// Return a new counters object advanced to include `seq` for seller/fy.
export function bumpCounter(counters, sellerId, fy, seq) {
  const next = { ...(counters || {}) };
  next[sellerId] = { ...(next[sellerId] || {}) };
  next[sellerId][fy] = Math.max(next[sellerId][fy] || 0, seq);
  return next;
}

// --- line items -------------------------------------------------------------

export function rateForDiameter(product, diameter) {
  if (!product) return 0;
  const dia = String(diameter || '').trim();
  if (dia && product.rates && product.rates[dia] != null) return product.rates[dia];
  return product.defaultRate || 0;
}

export function buildDescription(name, diameter) {
  const base = String(name || '').replace(/^Ø[\d.]+\s+/, '');
  const dia = String(diameter || '').trim();
  return dia ? `Ø${dia} ${base}` : base;
}

// --- tax totals -------------------------------------------------------------
// Interstate sales (customer state != seller state) use IGST 12%; otherwise
// CGST 6% + SGST 6%. Each component is rounded to whole rupees to match the
// legacy bill (6% of 9,605 shown as 576, not 576.30).

export function computeTotals(items, seller, customer) {
  const subTotal = (items || []).reduce((sum, it) => sum + (Number(it.total) || 0), 0);

  const sellerState = String((seller && seller.stateCode) || MAHARASHTRA).trim();
  const customerState = String((customer && customer.stateCode) || '').trim();
  const interstate = !!customerState && customerState !== sellerState;

  const cgstRate = interstate ? 0 : 6;
  const sgstRate = interstate ? 0 : 6;
  const igstRate = interstate ? 12 : 0;

  const cgstAmt = Math.round((subTotal * cgstRate) / 100);
  const sgstAmt = Math.round((subTotal * sgstRate) / 100);
  const igstAmt = Math.round((subTotal * igstRate) / 100);

  const totalTax = cgstAmt + sgstAmt + igstAmt;
  const amountAfterTax = subTotal + totalTax;

  return {
    subTotal,
    interstate,
    cgstRate, cgstAmt,
    sgstRate, sgstAmt,
    igstRate, igstAmt,
    totalTax,
    amountAfterTax,
    amountInWords: amountToWords(amountAfterTax),
  };
}

// --- formatting -------------------------------------------------------------

// Indian-style grouping with two decimals, e.g. 9605 -> "9,605.00".
export function formatAmount(num) {
  return Number(num || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const ONES = [
  '', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

export function numberToWords(num) {
  num = Math.round(Number(num) || 0);
  if (num === 0) return 'zero';

  const helper = (n) => {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
    if (n < 1000) {
      return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + helper(n % 100) : '');
    }
    if (n < 100000) {
      return helper(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + helper(n % 1000) : '');
    }
    if (n < 10000000) {
      return helper(Math.floor(n / 100000)) + ' lakh' + (n % 100000 ? ' ' + helper(n % 100000) : '');
    }
    return helper(Math.floor(n / 10000000)) + ' crore' + (n % 10000000 ? ' ' + helper(n % 10000000) : '');
  };

  return helper(num);
}

// "Ten thousand seven hundred fifty seven only"
export function amountToWords(num) {
  const w = numberToWords(num);
  return w.charAt(0).toUpperCase() + w.slice(1) + ' only';
}
