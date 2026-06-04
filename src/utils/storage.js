// Thin localStorage data-access layer for BillEase.
// All app data lives in the browser; this module owns the keys, JSON (de)serialization,
// one-time seeding, legacy-key migration, and full export/import for backup.

import { defaultSellers, defaultProducts, defaultCustomers } from '../data/seedData';

export const KEYS = {
  sellers: 'billease_sellers',
  customers: 'billease_customers',
  products: 'billease_products',
  invoices: 'billease_invoices',
  counters: 'billease_counters',
  seeded: 'billease_seeded',
};

const ALL_DATA_KEYS = [
  KEYS.sellers,
  KEYS.customers,
  KEYS.products,
  KEYS.invoices,
  KEYS.counters,
];

export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (e) {
    console.warn(`BillEase: failed to read "${key}" from storage`, e);
    return fallback;
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`BillEase: failed to write "${key}" to storage`, e);
  }
}

// Seed defaults the first time the app runs, and migrate any data left by the
// original prototype (keys: invoice_customers, invoice_products).
export function seedIfEmpty() {
  if (read(KEYS.seeded, false)) return;

  if (read(KEYS.sellers, null) === null) write(KEYS.sellers, defaultSellers);
  if (read(KEYS.products, null) === null) write(KEYS.products, defaultProducts);
  if (read(KEYS.invoices, null) === null) write(KEYS.invoices, []);
  if (read(KEYS.counters, null) === null) write(KEYS.counters, {});

  if (read(KEYS.customers, null) === null) {
    const legacy = read('invoice_customers', null);
    if (Array.isArray(legacy) && legacy.length > 0) {
      // Old shape used address1/address2/state; normalise to the new shape.
      const migrated = legacy.map((c) => ({
        id: c.id,
        name: c.name,
        address: [c.address1, c.address2].filter(Boolean).join(', '),
        stateCode: c.state || c.stateCode || '',
        gstin: c.gstin || '',
      }));
      write(KEYS.customers, migrated);
    } else {
      write(KEYS.customers, defaultCustomers);
    }
  }

  write(KEYS.seeded, true);
}

export function exportAll() {
  const data = { exportedAt: new Date().toISOString(), version: 1 };
  ALL_DATA_KEYS.forEach((key) => {
    data[key] = read(key, null);
  });
  return data;
}

export function importAll(data) {
  if (!data || typeof data !== 'object') throw new Error('Invalid backup file');
  ALL_DATA_KEYS.forEach((key) => {
    if (data[key] !== undefined && data[key] !== null) write(key, data[key]);
  });
  write(KEYS.seeded, true);
}
